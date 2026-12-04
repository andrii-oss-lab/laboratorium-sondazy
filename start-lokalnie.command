#!/bin/bash
# Uruchamia stronę lokalnie na Macu: dwuklik w Finderze albo ./start-lokalnie.command
cd "$(dirname "$0")" || exit 1
PORT=8000
echo "Laboratorium sondaży: http://localhost:$PORT  (zatrzymanie: Ctrl+C)"
( sleep 1; open "http://localhost:$PORT/prowadzacy.html"; open "http://localhost:$PORT/ekran.html"; open "http://localhost:$PORT/" ) &
python3 -m http.server "$PORT"
