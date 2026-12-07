@echo off
cd /d "%~dp0"
echo ============================================
echo   Christmas Ultimate - local server
echo   URL: http://localhost:8888/
echo   Press Ctrl+C to stop the server.
echo ============================================
start "" http://localhost:8888/
python -m http.server 8888 --bind 127.0.0.1
echo.
echo Server stopped. Press any key to exit.
pause >nul
