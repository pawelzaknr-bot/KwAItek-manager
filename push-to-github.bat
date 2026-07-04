@echo off
chcp 65001 >nul
cd /d "C:\Users\pawel\CascadeProjects\KwaitekManager"

echo Tworzenie repozytorium Git i push na GitHub...

REM Ustawienie tozsamosci Git (wymagane do commit)
git config user.email "kwaitek.manager@example.com"
git config user.name "KwAItek Manager"

git init -b main
if %errorlevel% neq 0 (
  echo BLAD: git init nie powiodl sie
  pause
  exit /b 1
)

git add .
if %errorlevel% neq 0 (
  echo BLAD: git add nie powiodl sie
  pause
  exit /b 1
)

git commit -m "Initial commit: KwAItek Manager with AI plant analysis, garden tracker, planner and chat assistant"
if %errorlevel% neq 0 (
  echo BLAD: git commit nie powiodl sie. Sprawdz czy sa pliki do commit i czy Git jest poprawnie zainstalowany.
  pause
  exit /b 1
)

git remote add origin https://github.com/pawelzaknr-bot/KwAItek-manager.git 2>nul
git branch -M main

set /p TOKEN="Wklej token GitHub (ghp_...): "

git remote set-url origin https://pawelzaknr-bot:%TOKEN%@github.com/pawelzaknr-bot/KwAItek-manager.git
git push -f -u origin main
if %errorlevel% neq 0 (
  echo BLAD: git push nie powiodl sie. Sprawdz token i czy repozytorium istnieje.
  pause
  exit /b 1
)

git remote set-url origin https://github.com/pawelzaknr-bot/KwAItek-manager.git

echo.
echo Gotowe! Sprawdz: https://github.com/pawelzaknr-bot/KwAItek-manager
pause
