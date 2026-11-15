@echo off
setlocal
echo ==============================================================================
echo Compiling CampusConnect C++ Algorithmic Core (g++ -O2 -std=c++17)
echo ==============================================================================

cd /d "%~dp0"

if not exist "bin" mkdir bin

g++ -O2 -std=c++17 -I include -I src src\main.cpp -o engine.exe
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Compilation failed with error code %ERRORLEVEL%.
    exit /b %ERRORLEVEL%
)

copy /y engine.exe bin\engine.exe >nul 2>&1

echo [SUCCESS] Built engine.exe successfully!
echo Binary path: %~dp0engine.exe
endlocal

