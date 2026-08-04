# Start all 3 SecuriKin apps (Frontend & Backend)

$apps = @(
    @{ name = "SecuriKin Backend"; path = "securikin\backend" },
    @{ name = "SecuriKin Frontend"; path = "securikin\frontend" },
    @{ name = "DroneView Backend"; path = "droneview\backend" },
    @{ name = "DroneView Frontend"; path = "droneview\frontend" },
    @{ name = "MiniSecuriKin Backend"; path = "minisecurikin\backend" },
    @{ name = "MiniSecuriKin Frontend"; path = "minisecurikin\frontend" }
)

Write-Host "Starting all apps..." -ForegroundColor Cyan

foreach ($app in $apps) {
    Write-Host "Starting $($app.name)..."
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd $($app.path); npm run dev"
}

Write-Host "All processes started in separate windows." -ForegroundColor Green
