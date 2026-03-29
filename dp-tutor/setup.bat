@echo off
REM ═══════════════════════════════════════════════════════
REM  DP Tutor — Windows Setup (requires MinGW g++ and Node)
REM ═══════════════════════════════════════════════════════

echo.
echo   DP Tutor -- Backend Setup (Windows)
echo ===========================================================

where g++ >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo   [FAIL] g++ not found. Install MinGW: https://winlibs.com
    pause & exit /b 1
)
echo   [OK] g++ found

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo   [FAIL] Node.js not found: https://nodejs.org
    pause & exit /b 1
)
echo   [OK] node found

echo.
echo   Installing npm dependencies...
call npm install

echo.
echo   Compiling C++ solvers...
if not exist bin mkdir bin

g++ -O2 -std=c++17 -o bin\lcs.exe       cpp\lcs.cpp       && echo   [OK] lcs
g++ -O2 -std=c++17 -o bin\coinchange.exe cpp\coinchange.cpp && echo   [OK] coinchange
g++ -O2 -std=c++17 -o bin\lis.exe        cpp\lis.cpp        && echo   [OK] lis
g++ -O2 -std=c++17 -o bin\wordbreak.exe  cpp\wordbreak.cpp  && echo   [OK] wordbreak

echo.
echo   Setup complete!
echo   Run: node server.js
echo.
pause