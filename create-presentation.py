from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor
from pptx.enum.dml import MSO_THEME_COLOR

# Colors
OLIVE = RGBColor(107, 122, 63)
SAGE = RGBColor(169, 180, 136)
KHAKI = RGBColor(230, 224, 200)
KHAKI_LIGHT = RGBColor(247, 245, 237)
CREAM = RGBColor(255, 253, 248)
OLIVE_DARK = RGBColor(58, 66, 36)
ACCENT_RED = RGBColor(225, 29, 88)
BLUE = RGBColor(14, 165, 233)
ORANGE = RGBColor(217, 119, 6)
GREEN = RGBColor(22, 163, 74)
PURPLE = RGBColor(147, 51, 234)


def add_background(slide, color):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()


def add_title_box(slide, text, left, top, width, height, font_size=44, color=OLIVE_DARK, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(font_size)
    p.font.bold = True
    p.font.color.rgb = color
    p.font.name = "Playfair Display"
    p.alignment = align
    return box


def add_body_text(slide, text, left, top, width, height, font_size=18, color=OLIVE_DARK, align=PP_ALIGN.LEFT, bullets=False):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    if not bullets:
        p = tf.paragraphs[0]
        p.text = text
        p.font.size = Pt(font_size)
        p.font.color.rgb = color
        p.font.name = "Inter"
        p.alignment = align
        p.line_spacing = 1.3
    else:
        lines = text.split("\n")
        for i, line in enumerate(lines):
            if i == 0:
                p = tf.paragraphs[0]
            else:
                p = tf.add_paragraph()
            p.text = line
            p.font.size = Pt(font_size)
            p.font.color.rgb = color
            p.font.name = "Inter"
            p.level = 0
            p.line_spacing = 1.4
            p.space_after = Pt(8)
    return box


def add_bullet_slide(slide, title, bullets, accent_color=OLIVE):
    add_background(slide, CREAM)
    # Decorative bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.5), Inches(0.8), Inches(0.15), Inches(6.2))
    bar.fill.solid()
    bar.fill.fore_color.rgb = accent_color
    bar.line.fill.background()
    add_title_box(slide, title, Inches(0.9), Inches(0.6), Inches(11.5), Inches(1), font_size=40, color=OLIVE_DARK)
    add_body_text(slide, bullets, Inches(0.9), Inches(1.8), Inches(11.5), Inches(5.5), font_size=22, bullets=True)


def add_title_slide(slide, title, subtitle, color=CREAM):
    add_background(slide, color)
    # Decorative shapes
    circle1 = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(-1), Inches(-1), Inches(4), Inches(4))
    circle1.fill.solid()
    circle1.fill.fore_color.rgb = SAGE
    circle1.fill.fore_color.brightness = 0.2
    circle1.line.fill.background()

    circle2 = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(10.5), Inches(4.5), Inches(4), Inches(4))
    circle2.fill.solid()
    circle2.fill.fore_color.rgb = KHAKI
    circle2.line.fill.background()

    add_title_box(slide, title, Inches(0.5), Inches(2.3), Inches(12.3), Inches(1.5), font_size=54, color=OLIVE_DARK, align=PP_ALIGN.CENTER)
    add_body_text(slide, subtitle, Inches(0.5), Inches(4), Inches(12.3), Inches(1), font_size=24, color=OLIVE, align=PP_ALIGN.CENTER)


def add_feature_slide(slide, title, desc, bullets, accent_color=OLIVE):
    add_bullet_slide(slide, title, bullets, accent_color)
    add_body_text(slide, desc, Inches(0.9), Inches(1.45), Inches(11.5), Inches(0.6), font_size=18, color=OLIVE)


def add_two_column_slide(slide, title, left_title, left_text, right_title, right_text, accent_color=OLIVE):
    add_background(slide, CREAM)
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.5), Inches(0.8), Inches(0.15), Inches(6.2))
    bar.fill.solid()
    bar.fill.fore_color.rgb = accent_color
    bar.line.fill.background()
    add_title_box(slide, title, Inches(0.9), Inches(0.6), Inches(11.5), Inches(1), font_size=40, color=OLIVE_DARK)
    add_title_box(slide, left_title, Inches(0.9), Inches(1.8), Inches(5.5), Inches(0.6), font_size=26, color=OLIVE_DARK)
    add_body_text(slide, left_text, Inches(0.9), Inches(2.5), Inches(5.5), Inches(4.5), font_size=20, bullets=True)
    add_title_box(slide, right_title, Inches(6.8), Inches(1.8), Inches(5.5), Inches(0.6), font_size=26, color=OLIVE_DARK)
    add_body_text(slide, right_text, Inches(6.8), Inches(2.5), Inches(5.5), Inches(4.5), font_size=20, bullets=True)


prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

# 1. Title slide
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_title_slide(
    slide,
    "KwAItek Manager",
    "Aplikacja do zarządzania roślinami z asystentem AI\nLokalna, boho-styl, oparta na Gemini API",
    CREAM,
)

# 2. Idea
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bullet_slide(
    slide,
    "Zamysł projektu",
    "Lokalny menedżer roślin domowych i ogrodowych\nAI pomaga rozpoznawać gatunki i diagnozować problemy\nŚledzenie podlewań, nawożeń i historii każdej rośliny\nPlaner pielęgnacji generowany przez sztuczną inteligencję\nChat-bot ogrodniczy z dostępem do danych użytkownika\nWizualny styl: boho, oliwkowy, khaki, szałwiowy",
    OLIVE,
)

# 3. Tech stack
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_two_column_slide(
    slide,
    "Architektura i technologie",
    "Frontend",
    "HTML5\nCSS3 (custom design)\nVanilla JavaScript\nResponsive layout",
    "Backend / AI",
    "Google Gemini API (REST)\nModel: gemini-2.5-flash + fallback\nlocalStorage jako baza danych\nPython tylko do buildów (opcjonalnie)",
    SAGE,
)

# 4. Features overview
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bullet_slide(
    slide,
    "Funkcjonalności — przegląd",
    "Weryfikacja klucza API Gemini przed startem\nDodawanie roślin: zdjęcie + analiza AI\nProfil rośliny: zdrowie, pielęgnacja, diagnoza\nTracker: podlewanie, nawożenie, nowe zdjęcia\nKwAItkowy Asystent z pamięcią historii\nPlaner 3-miesięczny z kalendarzem i planem AI\nReset aplikacji z localStorage",
    OLIVE,
)

# 5. API verification
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Weryfikacja klucza API",
    "Użytkownik musi podać działający klucz Gemini, zanim zobaczy aplikację.",
    "Testowy ping do modelu gemini-2.5-flash\nFallback na gemini-2.0-flash i gemini-1.5-flash\nRetry przy błędach 429 i 503\nCzytelne komunikaty błędów\nKlucz zapisywany w localStorage i weryfikowany przy starcie",
    BLUE,
)

# 6. Add plant / AI analysis
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Dodaj roślinę + analiza AI",
    "Upload zdjęcia lub drag & drop. AI rozpoznaje gatunek i opisuje stan rośliny.",
    "Rozpoznawanie gatunku i nazwy polskiej\nOcena stanu zdrowia\nZalecenia: stanowisko, podlewanie, światło\nDiagnostyka chorób i problemów\nWynik w formacie JSON, wypełnia formularz automatycznie",
    GREEN,
)

# 7. Garden & profile
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Mój Ogród i profil rośliny",
    "Przegląd wszystkich roślin w formie kart. Kliknięcie otwiera szczegółowy profil.",
    "Karty roślin ze zdjęciem i licznikiem podlewań\nProfil: zdrowie, pielęgnacja, diagnoza\nHistoria analiz i zdjęć\nHistoria zdarzeń (dodanie, podlewanie, analiza)\nPrzycisk „Usuń roślinę”",
    SAGE,
)

# 8. Tracker
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Tracker pielęgnacji",
    "Szybkie rejestrowanie czynności pielęgnacyjnych w profilu rośliny.",
    "Podlej roślinę – zapis daty do historii\nNawieź roślinę – osobny ślad dat\nNowe zdjęcie / ponowna analiza AI\nWidok ostatniego podlania i nawożenia\nDane używane przez asystenta i planer",
    ORANGE,
)

# 9. Chat assistant
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "KwAItkowy Asystent",
    "Chat-bot ma dostęp do pełnej historii roślin i odpowiada na pytania użytkownika.",
    "Kontekst: nazwa, zdrowie, pielęgnacja, diagnoza\nHistoria: ostatnie podlanie, ostatnie nawożenie, ostatnie 10 zdarzeń\nPrzykładowe pytania: „Kiedy ostatnio podlałem?”\nOdpowiedzi po polsku, krótko i konkretnie\nHistoria czatu zapisywana w localStorage",
    PURPLE,
)

# 10. Planner
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Planer 3-miesięczny",
    "Widok kalendarza na bieżący miesiąc + 2 kolejne. Wydarzenia kodowane kolorami.",
    "Widok kalendarza z miesiącami\nKolorowe kropki wydarzeń (water, fertilize, ai, custom...)\nTooltip po najechaniu: tytuł, opis, roślina\nDzisiejszy dzień podświetlony\nWłasne wydarzenia dodawane ręcznie",
    ACCENT_RED,
)

# 11. AI planning
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Planowanie z AI",
    "Przycisk generuje harmonogram pielęgnacji na najbliższe 3 miesiące.",
    "AI analizuje gatunek, stan zdrowia, porę roku i historię\nSugeruje daty podlewania, nawożenia, przesadzania, przycinania\nWydarzenia AI oznaczone na kalendarzu czerwoną kropką\nMożliwość odznaczenia „Zrobione” w tooltip\nPlan można wyczyścić jednym przyciskiem",
    ACCENT_RED,
)

# 12. UI style
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_two_column_slide(
    slide,
    "Styl UI / UX",
    "Kolory",
    "Oliwkowy (#6B7A3F)\nSzałwiowy (#A9B488)\nKhaki (#E6E0C8)\nKremowy (#FFFDF8)",
    "Detale",
    "Fonty: Playfair Display + Inter\nZaokrąglone rogi i subtelne cienie\nResponsywny układ (mobile + desktop)\nBoho-klimat: naturalne, ciepłe barwy",
    SAGE,
)

# 13. Data persistence
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_feature_slide(
    slide,
    "Trwałość danych i bezpieczeństwo",
    "Wszystkie dane przechowywane lokalnie w przeglądarce użytkownika.",
    "localStorage: rośliny, historia, wydarzenia, plan AI, czat\nKlucz API zapisywany w localStorage (uwaga: lokalnie)\nBrak backendu – dane nie wychodzą poza urządzenie\nReset aplikacji usuwa wszystkie dane i klucz\nWymaga lokalnego serwera (python -m http.server)",
    BLUE,
)

# 14. Roadmap
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bullet_slide(
    slide,
    "Plany rozwoju",
    "Synchronizacja z chmurą (opcjonalnie)\nPowiadomienia / przypomnienia o podlewaniu\nEksport danych do CSV / PDF\nWersja mobilna (PWA)\nRozpoznawanie szkodników na zdjęciu\nIntegracja z kalendarzem systemowym",
    OLIVE,
)

# 15. Summary
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_title_slide(
    slide,
    "Dziękuję",
    "KwAItek Manager – Twój osobisty ogrodnik AI\nhttps://github.com/pawelzaknr-bot/KwAItek-manager",
    KHAKI_LIGHT,
)

output_path = r"C:\Users\pawel\CascadeProjects\KwaitekManager\KwAItek-Manager-prezentacja.pptx"
prs.save(output_path)
print(f"Prezentacja zapisana: {output_path}")
