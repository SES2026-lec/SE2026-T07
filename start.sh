#!/bin/bash
set -e
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then python3 -m venv .venv; fi
.venv/bin/python -m pip install -r hachi_chat/requirements.txt
echo 'ブラウザで http://127.0.0.1:5050/home を開いてください。終了は Control+C'
exec .venv/bin/python -m flask --app app run --port 5050
