// ─────────────────────────────────────────────────────────────────────────────
// KONFIGURACJA
//
// 1. Wklej poniżej obiekt firebaseConfig z konsoli Firebase
//    (Project settings → General → Your apps → SDK setup and configuration).
//    Najważniejsze pole to databaseURL.
// 2. Bez konfiguracji (FIREBASE = null) strona działa w trybie demo:
//    karty jednej przeglądarki synchronizują się ze sobą, co wystarcza do próby.
//
// Klucze z firebaseConfig nie są tajne: dostęp chronią reguły bazy
// (plik database.rules.json) i PIN prowadzącego.
// ─────────────────────────────────────────────────────────────────────────────
export const FIREBASE = {
  apiKey: 'AIzaSyD-ts-JUVsylqyu4C5jdmmv4ssPRTA1e9E',
  authDomain: 'sondaze-lab.firebaseapp.com',
  databaseURL: 'https://sondaze-lab-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'sondaze-lab',
  appId: '1:588318552610:web:f048b0c0a2d229f88e507b',
};

// Kod pokoju podpowiadany uczestnikom (można go zmienić w linku: ?pokoj=KOD).
export const DOMYSLNY_POKOJ = 'MR15';

// Wersja Firebase JS SDK ładowanej z gstatic.com.
export const FIREBASE_SDK = '13.4.0';

// Po ilu sekundach bez sygnału od lokalnego asystenta uznajemy go za wyłączonego.
export const ASYSTENT_TIMEOUT_S = 30;
