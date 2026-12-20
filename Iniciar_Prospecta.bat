@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python -m pip install overturemaps
  if errorlevel 1 goto error
  start "" http://127.0.0.1:8765
  python serve.py
) else (
  py -m pip install overturemaps
  if errorlevel 1 goto error
  start "" http://127.0.0.1:8765
  py serve.py
)
goto end
:error
echo Instala Python desde https://python.org/downloads/ y vuelve a intentarlo.
:end
pause
