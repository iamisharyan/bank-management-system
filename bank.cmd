@echo off
title Demo Bank Operating Terminal
cd /d "C:\Users\aryan\Downloads\bankproject\backend"
echo ==========================================================
echo    Starting Demo Bank Backend & Launching Brave Browser
echo ==========================================================
start "" "C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" http://localhost:8080
if exist bankproject.exe (
    bankproject.exe
) else (
    go run main.go
)
