@echo off
echo Starting all SecuriKin apps...

:: SecuriKin
start "SecuriKin Backend" cmd /k "cd securikin\backend && npm run dev"
start "SecuriKin Frontend" cmd /k "cd securikin\frontend && npm run dev"

:: DroneView
start "DroneView Backend" cmd /k "cd droneview\backend && npm run dev"
start "DroneView Frontend" cmd /k "cd droneview\frontend && npm run dev"

:: MiniSecuriKin
start "MiniSecuriKin Backend" cmd /k "cd minisecurikin\backend && npm run dev"
start "MiniSecuriKin Frontend" cmd /k "cd minisecurikin\frontend && npm run dev"

echo All apps started in separate windows.
pause
