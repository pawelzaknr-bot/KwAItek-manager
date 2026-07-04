# KwAItek Manager

Lokalna aplikacja do zarządzania kwiatami i roślinami w domu oraz ogrodzie, wspierana przez model Gemini od Google.

## Funkcje

- **Konfiguracja klucza API Gemini** – klucz jest przechowywany lokalnie w przeglądarce.
- **Dodawanie zdjęcia rośliny** – AI sugeruje gatunek, ocenia zdrowie, podaje zalecenia pielęgnacyjne i diagnostykę problemów.
- **Mój Ogród** – lista dodanych roślin z podglądem zdjęcia i liczbą podlewań.
- **Profil rośliny** – szczegóły, historia zdjęć/analiz, tracker podlewania i nawożenia z pełną historią zdarzeń.
- **Chat** – rozmowa z asystentem ogrodniczym, który zna Twoje rośliny.
- **Reset aplikacji** – szybkie czyszczenie wszystkich danych i klucza API.

## Uruchomienie

Aplikacja jest napisana w czystym HTML/CSS/JS i nie wymaga budowania. Ze względu na CORS zaleca się uruchomienie jej przez lokalny serwer:

```bash
# Przejdź do katalogu projektu
python -m http.server 8000
```

Następnie otwórz w przeglądarce:

```
http://localhost:8000
```

Alternatywnie możesz użyć rozszerzenia „Live Server” w VS Code (prawy przycisk myszy na `index.html` → Open with Live Server).

## Uwagi

- Wszystkie dane zapisywane są w `localStorage` przeglądarki.
- Klucz API Gemini należy wygenerować na [Google AI Studio](https://aistudio.google.com/app/apikey).
- Aplikacja jest przeznaczona wyłącznie do użytku lokalnego.

## Styl

Boho, nowoczesny interfejs w kolorystyce oliwkowej i khaki z akcentami terakoty.
