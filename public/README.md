# MAKAUT Academic Library

A lightweight, professional-looking academic library for the MAKAUT B.Tech Electrical Engineering syllabus. It organizes subjects by semester, provides curated links to syllabus PDFs, YouTube playlists, notes, and books. It features search, filtering, favorites, and a dark mode toggle. No frameworks or build steps needed.

## Files
- `Acadlib.html` – The main page containing all the syllabus content and structure.
- `Acadlib.css` – All styles for the application, including dark and light themes.
- `Acadlib.js` – Handles all interactivity, including search, filters, favorites, and the theme toggle.

## How to Use
Double-click `Acadlib.html` or open it with any web browser. No server is required.

## Features
- **All 8 Semesters**: Complete syllabus structure for B.Tech Electrical Engineering.
- **Rich Resources**: Direct links to official syllabus PDFs, topic-wise YouTube playlists, open-access notes, and reference books.
- **Search & Filter**: Instantly find subjects or filter content by semester and resource type (video, book, notes, etc.).
- **Interactive UI**: Click a video reference in the syllabus overview to automatically scroll to and expand the detailed subject card.
- **Favorites**: Save individual links or entire subjects for quick access.
- **Dark Mode**: Easy on the eyes for late-night study sessions.
## Features
- Search box filters by subject title, tags, and link text.
- Semester filter (`All Semesters`, `Sem 1`..`Sem 8`).
- Type filter by link type.
- Expand/collapse subject panels.
- Save favorite links and favorite subjects (stored in `localStorage`).
- Favorites modal to review/remove saved items, plus export/import favorites as JSON.
- Dark/Light mode toggle (persists).
- Responsive, accessible UI.

## Tips
- Keep `data-subject` ids unique.
- For accessibility, keep link labels descriptive (e.g., `Book: OSTEP`).
- If you later want to manage content via JSON, we can extend `app.js` to load from a file.

## License
You may use and modify this scaffold for your college project.
