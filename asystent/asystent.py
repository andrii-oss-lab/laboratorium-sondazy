#!/usr/bin/env python3
"""
Lokalny asystent AI dla „Laboratorium sondaży”.

Skrypt działa na komputerze prowadzącego. Czyta nowe pytania uczestników z bazy
Firebase, wysyła je do lokalnego modelu w Ollamie (http://127.0.0.1:11434) i zapisuje
odpowiedź z powrotem do bazy, fragment po fragmencie. Uczestnicy widzą ją na żywo.

Komputer robi tylko połączenia wychodzące, więc nie trzeba ani tunelu, ani wspólnej sieci.
Wymagania: Python 3.8+ (bez dodatkowych bibliotek) i działająca Ollama z pobranym modelem.

Użycie:
    python3 asystent/asystent.py --pokoj MR15
    python3 asystent/asystent.py --pokoj MR15 --model qwen2.5:7b   # inny model niż domyślny Bielik
PIN prowadzącego skrypt pobiera ze zmiennej LAB_PIN albo pyta o niego przy starcie.
"""

import argparse
import getpass
import json
import os
import re
import signal
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

KATALOG = Path(__file__).resolve().parent
CONFIG_JS = KATALOG.parent / "js" / "config.js"
KONTEKST = KATALOG / "kontekst.md"

AUTH_URL = os.environ.get("LAB_AUTH_URL", "https://identitytoolkit.googleapis.com/v1")
TOKEN_URL = os.environ.get("LAB_TOKEN_URL", "https://securetoken.googleapis.com/v1")
DOMYSLNY_MODEL = os.environ.get("LAB_MODEL", "SpeakLeash/bielik-11b-v3.0-instruct:Q4_K_M")  # polski model (SpeakLeash, ACK Cyfronet AGH)


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ─────────────────────────── konfiguracja ───────────────────────────
def wczytaj_config():
    """Bierze apiKey i databaseURL z js/config.js, żeby nie trzymać ich w dwóch miejscach."""
    tekst = CONFIG_JS.read_text(encoding="utf-8")
    tekst = re.sub(r"/\*.*?\*/", "", tekst, flags=re.S)          # bez komentarzy blokowych
    tekst = "\n".join(l for l in tekst.splitlines() if not l.strip().startswith("//"))
    m = re.search(r"export\s+const\s+FIREBASE\s*=\s*(null|\{.*?\});", tekst, flags=re.S)
    if not m or m.group(1) == "null":
        sys.exit("Brak konfiguracji Firebase w js/config.js (FIREBASE = null). Wklej firebaseConfig i uruchom ponownie.")
    blok = m.group(1)
    pole = lambda k: (re.search(k + r"\s*:\s*['\"]([^'\"]+)['\"]", blok) or [None, None])[1]
    api_key, db_url = pole("apiKey"), pole("databaseURL")
    if not api_key or not db_url:
        sys.exit("W js/config.js brakuje apiKey albo databaseURL.")
    pokoj = re.search(r"DOMYSLNY_POKOJ\s*=\s*['\"]([A-Z0-9]+)['\"]", tekst)
    return api_key, db_url.rstrip("/"), pokoj.group(1) if pokoj else "MR15"


def wczytaj_kontekst():
    """Dzieli kontekst.md na sekcje [ogolne], [z1] … [powrot]."""
    sekcje, biezaca = {}, None
    for linia in KONTEKST.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^##\s*\[(\w+)\]", linia)
        if m:
            biezaca = m.group(1)
            sekcje[biezaca] = []
        elif biezaca:
            sekcje[biezaca].append(linia)
    return {k: "\n".join(v).strip() for k, v in sekcje.items()}


# ─────────────────────────── HTTP ───────────────────────────
class BladHTTP(Exception):
    def __init__(self, status, tresc):
        super().__init__(f"HTTP {status}: {tresc[:200]}")
        self.status = status


def http(metoda, url, dane=None, formularz=False, timeout=30):
    naglowki = {}
    body = None
    if dane is not None:
        if formularz:
            body = urllib.parse.urlencode(dane).encode()
            naglowki["Content-Type"] = "application/x-www-form-urlencoded"
        else:
            body = json.dumps(dane).encode()
            naglowki["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, method=metoda, headers=naglowki)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            tekst = r.read().decode("utf-8")
            return json.loads(tekst) if tekst else None
    except urllib.error.HTTPError as e:
        raise BladHTTP(e.code, e.read().decode("utf-8", "replace")) from None


# ─────────────────────────── Firebase (REST) ───────────────────────────
class Firebase:
    def __init__(self, api_key, db_url):
        self.api_key, self.db_url = api_key, db_url
        self.id_token = self.refresh_token = self.uid = None
        self.wygasa = 0
        self.lock = threading.Lock()

    def zaloguj(self):
        r = http("POST", f"{AUTH_URL}/accounts:signUp?key={self.api_key}", {"returnSecureToken": True})
        self.id_token, self.refresh_token, self.uid = r["idToken"], r["refreshToken"], r["localId"]
        self.wygasa = time.time() + int(r.get("expiresIn", 3600))

    def token(self):
        with self.lock:
            if time.time() > self.wygasa - 300:
                r = http("POST", f"{TOKEN_URL}/token?key={self.api_key}",
                         {"grant_type": "refresh_token", "refresh_token": self.refresh_token}, formularz=True)
                self.id_token, self.refresh_token = r["id_token"], r["refresh_token"]
                self.wygasa = time.time() + int(r.get("expires_in", 3600))
            return self.id_token

    def url(self, sciezka, query=None):
        q = {"auth": self.token()}
        q.update(query or {})
        return f"{self.db_url}/{sciezka}.json?{urllib.parse.urlencode(q)}"

    def get(self, sciezka, query=None):
        return http("GET", self.url(sciezka, query))

    def put(self, sciezka, dane):
        return http("PUT", self.url(sciezka), dane)

    def patch(self, sciezka, dane):
        return http("PATCH", self.url(sciezka), dane)


# ─────────────────────────── Ollama ───────────────────────────
def modele_ollama(base):
    r = http("GET", f"{base}/api/tags", timeout=5)
    return [m["name"] for m in (r or {}).get("models", [])]


def wybierz_model(base, chciany):
    try:
        dostepne = modele_ollama(base)
    except Exception:
        sys.exit(f"Nie widzę Ollamy pod {base}. Uruchom aplikację Ollama albo `ollama serve` i spróbuj ponownie.")
    if not dostepne:
        sys.exit(f"Ollama nie ma żadnego modelu. Pobierz np.:  ollama pull {DOMYSLNY_MODEL}")
    c = chciany.lower()  # Ollama może zapisać nazwę małymi literami (np. speakleash/…)
    for nazwa in dostepne:
        n = nazwa.lower()
        if n == c or n == f"{c}:latest" or n.split(":")[0] == c:
            return nazwa
    log(f"Modelu {chciany} nie ma w Ollamie, używam {dostepne[0]}. Dostępne: {', '.join(dostepne)}")
    return dostepne[0]


# Te same opcje przy rozgrzewaniu i odpowiedziach: inna wartość num_ctx przeładowałaby model.
# keep_alive trzyma model w pamięci przez całe zajęcia (domyślnie Ollama zwalnia go po 5 minutach).
OPCJE = {"temperature": 0.2, "num_predict": 450, "num_ctx": 8192}
KEEP_ALIVE = os.environ.get("LAB_KEEP_ALIVE", "3h")


def rozgrzej(base, model, system):
    """Wczytuje instrukcję do pamięci modelu, żeby pierwsza odpowiedź na zajęciach nie czekała."""
    body = json.dumps({
        "model": model, "stream": False, "keep_alive": KEEP_ALIVE,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": "Gotowy?"}],
        "options": {**OPCJE, "num_predict": 1},
    }).encode()
    req = urllib.request.Request(f"{base}/api/chat", data=body, method="POST", headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        r.read()


def czat_strumien(base, model, wiadomosci, na_fragment):
    """Wysyła rozmowę do Ollamy i oddaje kolejne fragmenty odpowiedzi."""
    body = json.dumps({
        "model": model, "messages": wiadomosci, "stream": True, "keep_alive": KEEP_ALIVE,
        "options": OPCJE,
    }).encode()
    req = urllib.request.Request(f"{base}/api/chat", data=body, method="POST", headers={"Content-Type": "application/json"})
    calosc = ""
    with urllib.request.urlopen(req, timeout=180) as r:
        for linia in r:
            if not linia.strip():
                continue
            kawalek = json.loads(linia)
            if kawalek.get("error"):
                raise RuntimeError(kawalek["error"])
            calosc += kawalek.get("message", {}).get("content", "")
            na_fragment(oczysc(calosc))
            if kawalek.get("done"):
                break
    return oczysc(calosc)


def oczysc(tekst):
    # modele „myślące” (np. qwen3, deepseek-r1) dopisują rozumowanie w <think>…</think>
    tekst = re.sub(r"<think>.*?(</think>|$)", "", tekst, flags=re.S)
    return tekst.strip()


# ─────────────────────────── główna pętla ───────────────────────────
class Asystent:
    def __init__(self, fb, pokoj, model, ollama, kontekst):
        self.fb, self.pokoj, self.model, self.ollama, self.kontekst = fb, pokoj, model, ollama, kontekst
        self.dziala = True
        self.p = lambda s: f"pokoje/{pokoj}/{s}"

    def instrukcja(self, etap, pytanie=""):
        """Zasady i wiedza, potem bieżące zadanie, a na końcu krótkie przypomnienie zasad."""
        system = self.kontekst.get("ogolne", "")
        if etap != "ogolne" and self.kontekst.get(etap):
            system += f"\n\nBIEŻĄCY ETAP ZAJĘĆ:\n{self.kontekst[etap]}"
        # pytanie o Excel zadane na innym etapie (np. z przycisku „Podpowiedź” w trybie samodzielnym)
        if etap != "excel" and self.kontekst.get("excel") and re.search(r"excel|arkusz", pytanie, re.I):
            system += f"\n\nZADANIE 4B W EXCELU (uczestnik pyta o nie):\n{self.kontekst['excel']}"
        if self.kontekst.get("przypomnienie"):
            system += f"\n\n{self.kontekst['przypomnienie']}"
        return system

    def zostan_prowadzacym(self, pin):
        sciezka = f"prowadzacy/{self.pokoj}/{self.fb.uid}"
        try:
            self.fb.put(sciezka, pin)
            return True
        except BladHTTP:
            pass
        try:  # pokój bez PIN-u: ustawiamy go (tak samo jak panel prowadzącego)
            self.fb.put(f"klucze/{self.pokoj}", pin)
            self.fb.put(sciezka, pin)
            log(f"Ustawiono PIN dla nowego pokoju {self.pokoj}.")
            return True
        except BladHTTP:
            return False

    def puls(self):
        while self.dziala:
            try:
                self.fb.put(self.p("asystent_status"), {"online": True, "model": self.model, "t": {".sv": "timestamp"}})
            except Exception as e:  # sieć bywa kapryśna – próbujemy dalej
                log("Nie udało się wysłać sygnału życia:", e)
            for _ in range(10):
                if not self.dziala:
                    break
                time.sleep(1)

    def nowe_pytania(self):
        try:
            dane = self.fb.get(self.p("asystent"), {"orderBy": '"status"', "equalTo": '"nowe"'})
        except BladHTTP as e:
            if e.status != 400:
                raise
            dane = {k: v for k, v in (self.fb.get(self.p("asystent")) or {}).items() if (v or {}).get("status") == "nowe"}
        return sorted((dane or {}).items(), key=lambda kv: (kv[1] or {}).get("t", 0))

    def historia(self, uid, bez_id):
        """Ostatnia wymiana tego uczestnika (przycięta), żeby model rozumiał „a co dalej?”, a instrukcja zmieściła się w num_ctx."""
        try:
            wszystko = self.fb.get(self.p("asystent"), {"orderBy": '"uid"', "equalTo": json.dumps(uid)}) or {}
        except BladHTTP:
            return []
        stare = sorted(((k, v) for k, v in wszystko.items() if k != bez_id and v.get("status") == "gotowe" and v.get("odpowiedz")),
                       key=lambda kv: kv[1].get("t", 0))[-1:]
        wynik = []
        for _, v in stare:
            wynik += [{"role": "user", "content": v.get("tekst", "")[:300]}, {"role": "assistant", "content": v.get("odpowiedz", "")[:800]}]
        return wynik

    def odpowiedz(self, id_, pyt):
        etap = pyt.get("etap") or "ogolne"
        system = self.instrukcja(etap, str(pyt.get("tekst", "")))
        wiadomosci = [{"role": "system", "content": system}] + self.historia(pyt.get("uid"), id_) + \
                     [{"role": "user", "content": str(pyt.get("tekst", ""))[:500]}]
        sciezka = self.p(f"asystent/{id_}")
        self.fb.patch(sciezka, {"status": "mysli", "model": self.model})
        log(f"[{pyt.get('nick', '?')} · {etap}] {pyt.get('tekst', '')[:80]}")
        ostatni = [0.0]

        def na_fragment(tekst):
            if time.time() - ostatni[0] > 0.8 and tekst:
                ostatni[0] = time.time()
                try:
                    self.fb.patch(sciezka, {"odpowiedz": tekst[:4000]})
                except Exception:
                    pass

        start = time.time()
        try:
            tekst = czat_strumien(self.ollama, self.model, wiadomosci, na_fragment)
        except Exception as e:
            log("Błąd modelu:", e)
            tekst = "Przepraszam, lokalny model chwilowo nie odpowiada. Spróbuj zapytać jeszcze raz albo zapytaj prowadzących."
        self.fb.patch(sciezka, {"odpowiedz": (tekst or "…")[:4000], "status": "gotowe", "model": self.model})
        log(f"  odpowiedź w {time.time() - start:.1f} s ({len(tekst)} znaków)")

    def petla(self, odstep):
        while self.dziala:
            try:
                for id_, pyt in self.nowe_pytania():
                    if not self.dziala:
                        break
                    self.odpowiedz(id_, pyt or {})
            except Exception as e:
                log("Błąd połączenia z bazą:", e)
                time.sleep(3)
            time.sleep(odstep)

    def zatrzymaj(self):
        self.dziala = False
        try:
            self.fb.put(self.p("asystent_status"), {"online": False, "model": self.model, "t": {".sv": "timestamp"}})
        except Exception:
            pass


def main():
    api_key, db_url, pokoj_domyslny = wczytaj_config()
    ap = argparse.ArgumentParser(description="Lokalny asystent AI dla Laboratorium sondaży (Firebase + Ollama).")
    ap.add_argument("--pokoj", default=pokoj_domyslny, help=f"kod pokoju (domyślnie {pokoj_domyslny})")
    ap.add_argument("--model", default=DOMYSLNY_MODEL, help=f"model w Ollamie (domyślnie {DOMYSLNY_MODEL})")
    ap.add_argument("--ollama", default=os.environ.get("OLLAMA_HOST_URL", "http://127.0.0.1:11434"), help="adres Ollamy")
    ap.add_argument("--odstep", type=float, default=1.5, help="co ile sekund sprawdzać nowe pytania")
    a = ap.parse_args()
    pokoj = a.pokoj.upper()
    if not re.fullmatch(r"[A-Z0-9]{3,12}", pokoj):
        sys.exit("Kod pokoju to 3–12 liter lub cyfr.")

    model = wybierz_model(a.ollama, a.model)
    pin = os.environ.get("LAB_PIN") or getpass.getpass(f"PIN prowadzącego dla pokoju {pokoj}: ")

    fb = Firebase(api_key, db_url)
    try:
        fb.zaloguj()
    except BladHTTP as e:
        sys.exit(f"Logowanie anonimowe nie powiodło się ({e}). Włącz Authentication → Sign-in method → Anonymous.")
    asystent = Asystent(fb, pokoj, model, a.ollama, wczytaj_kontekst())
    if not asystent.zostan_prowadzacym(pin):
        sys.exit("Błędny PIN dla tego pokoju.")

    def stop(*_):
        log("Zatrzymuję asystenta…")
        asystent.zatrzymaj()
        sys.exit(0)
    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)

    log("Wczytuję instrukcję do modelu (kilkanaście sekund)…")
    try:
        rozgrzej(a.ollama, model, asystent.instrukcja("ogolne"))
    except Exception as e:
        log("Nie udało się rozgrzać modelu, pierwsza odpowiedź potrwa dłużej:", e)
    threading.Thread(target=asystent.puls, daemon=True).start()
    log(f"Asystent działa: pokój {pokoj}, model {model}. Zatrzymanie: Ctrl+C.")
    asystent.petla(a.odstep)


if __name__ == "__main__":
    main()
