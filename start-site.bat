@echo off
cd /d "%~dp0"
echo SANKHYA SUTRA local preview
echo Keep this window open while viewing the site.
echo Open http://127.0.0.1:8000 in your browser.
echo Press Ctrl+C in this window to stop the local server.
python -m http.server 8000 --bind 127.0.0.1
pause
