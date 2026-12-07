@echo off
setlocal
cd /d "%~dp0"

set PORT=8888
set PAGE=hub.html
set URL=http://localhost:%PORT%/%PAGE%

echo ============================================
echo   Christmas Tree - local server
echo   URL: %URL%
echo ============================================

rem ---- 1) Our page is already served? Then only open the browser.
rem        No second server is started, nothing is stopped or overwritten.
rem        The check talks raw HTTP to 127.0.0.1 (no DNS, no Invoke-WebRequest overhead).
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=New-Object System.Net.Sockets.TcpClient; try{ $ia=$c.BeginConnect('127.0.0.1',%PORT%,$null,$null); if(-not $ia.AsyncWaitHandle.WaitOne(2000)){ $c.Close(); exit 1 }; $c.EndConnect($ia); $s=$c.GetStream(); $s.ReadTimeout=2000; $w=New-Object System.IO.StreamWriter($s); $CR=[char]13; $LF=[char]10; $w.Write('GET /%PAGE% HTTP/1.0'+$CR+$LF+'Host: 127.0.0.1'+$CR+$LF+'Connection: close'+$CR+$LF+$CR+$LF); $w.Flush(); $r=New-Object System.IO.StreamReader($s); $line=$r.ReadLine(); $c.Close(); if($line -match ' 200 '){exit 0}else{exit 1} }catch{ exit 1 }"
if not errorlevel 1 (
  echo [OK] A local server is already serving %PAGE%. Opening the page only.
  start "" "%URL%"
  exit /b 0
)

rem ---- 2) Port taken by something else? Leave it alone and report.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=New-Object System.Net.Sockets.TcpClient; try{ $ia=$c.BeginConnect('127.0.0.1',%PORT%,$null,$null); if(-not $ia.AsyncWaitHandle.WaitOne(2000)){ $c.Close(); exit 1 }; $c.EndConnect($ia); $c.Close(); exit 0 }catch{ exit 1 }"
if not errorlevel 1 (
  echo [STOP] Port %PORT% is already used by another program.
  echo        Nothing was closed and no config was changed.
  echo        Free the port, or run:  python -m http.server 8899 --bind 127.0.0.1
  echo        then open:             http://localhost:8899/%PAGE%
  exit /b 1
)

rem ---- 3) Find python
set PY=
where python >nul 2>&1
if not errorlevel 1 set PY=python
if "%PY%"=="" (
  where py >nul 2>&1
  if not errorlevel 1 set PY=py -3
)
if "%PY%"=="" (
  echo [FAIL] Python was not found. Install Python 3, or serve this folder with any static server.
  exit /b 1
)

rem ---- 4) Start the server in its own window, then wait until the page answers.
echo Starting local server on port %PORT% ...
start "ChristmasTreeServer" %PY% -m http.server %PORT% --bind 127.0.0.1

set /a tries=0
:wait
ping -n 2 127.0.0.1 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=New-Object System.Net.Sockets.TcpClient; try{ $ia=$c.BeginConnect('127.0.0.1',%PORT%,$null,$null); if(-not $ia.AsyncWaitHandle.WaitOne(2000)){ $c.Close(); exit 1 }; $c.EndConnect($ia); $s=$c.GetStream(); $s.ReadTimeout=2000; $w=New-Object System.IO.StreamWriter($s); $CR=[char]13; $LF=[char]10; $w.Write('GET /%PAGE% HTTP/1.0'+$CR+$LF+'Host: 127.0.0.1'+$CR+$LF+'Connection: close'+$CR+$LF+$CR+$LF); $w.Flush(); $r=New-Object System.IO.StreamReader($s); $line=$r.ReadLine(); $c.Close(); if($line -match ' 200 '){exit 0}else{exit 1} }catch{ exit 1 }"
if not errorlevel 1 goto open
set /a tries+=1
if %tries% GEQ 20 goto failed
goto wait

:open
echo [OK] Server is ready. Opening %URL%
start "" "%URL%"
exit /b 0

:failed
echo [FAIL] The server did not answer within about 20 seconds.
echo        Try manually:  python -m http.server %PORT% --bind 127.0.0.1
echo        then open:     %URL%
exit /b 1
