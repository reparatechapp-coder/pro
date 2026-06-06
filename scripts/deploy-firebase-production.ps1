# ReparaTech PRO — despliegue reglas Firestore + hosting (proyecto reparatech-806ff)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host "==> Proyecto Firebase ( .firebaserc )" -ForegroundColor Cyan
Get-Content .firebaserc

Write-Host "`n==> Verificando .env" -ForegroundColor Cyan
node scripts/check-firebase-env.mjs --strict

Write-Host "`n==> Reautenticar Firebase CLI (si hace falta)" -ForegroundColor Cyan
firebase login --reauth

Write-Host "`n==> Desplegando reglas Firestore" -ForegroundColor Cyan
npm run deploy:rules

Write-Host "`n==> Build + hosting" -ForegroundColor Cyan
npm run deploy:hosting

Write-Host "`nListo. Abre https://reparatech-806ff.web.app y recarga con Ctrl+F5." -ForegroundColor Green
