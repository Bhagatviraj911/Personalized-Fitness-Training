# FitTrack - Personalized Fitness Training

A lightweight, static HTML5, CSS3, and vanilla JavaScript (ES6) web application built for **CSE326 Internet Programming** by team **web miners**.

## How to Run

1. **Recommended (local server or GitHub Pages):**
   - Push the folder to a GitHub repository and enable **GitHub Pages**, or
   - Open the folder in VS Code and click **Go Live** (Live Server) or run `python -m http.server`.
   - Open `index.html` in your browser.
2. **Opening `index.html` directly:**
   - All pages work using relative paths. If `fetch("data/exercises.json")` is blocked by browser `file://` security rules, `common.js` automatically falls back to a built-in exercise array.

## Demo Login Accounts

| Role   | Email                  | Password    | Landing Page     |
| ------ | ---------------------- | ----------- | ---------------- |
| Admin  | `admin@fittrack.com`   | `Admin@123` | `manage.html`    |
| Staff  | `staff@fittrack.com`   | `Staff@123` | `manage.html`    |
| Member | `member@fittrack.com`  | `Member@123`| `dashboard.html` |

*(Note: Passwords are stored in plain text inside `localStorage` only because this is a classroom demo without a backend server.)*

## CSE326 Syllabus Topics Used

| Syllabus Topic | Where It Is Used |
| --- | --- |
| HTML5 Semantic Tags (`header`, `nav`, `main`, `section`, `article`, `footer`) | All `.html` pages |
| Forms, Input Types (`email`, `password`, `number`, `date`, `search`), `<label>` | `auth.html`, `profile.html`, `workouts.html`, `dashboard.html`, `manage.html` |
| Tables & Horizontal Scroll Wrapper | `dashboard.html`, `workouts.html`, `manage.html` |
| Inline SVG Graphics | `index.html` (hero illustration), `js/dashboard.js` (6-week bar chart) |
| CSS Variables, Box Model, Flexbox, CSS Grid | `css/style.css` |
| Pseudo-classes (`:hover`, `:focus`, `:nth-child`), Attribute Selector (`input[type="email"]`), Pseudo-element (`::before`) | `css/style.css` |
| `@keyframes` Animation, `transition`, `@media` Queries (`900px`, `600px`) | `css/style.css` |
| ES6 `let`/`const`, Arrow Functions, Array Methods (`filter`, `map`, `find`, `reduce`, `sort`, `forEach`) | All files in `js/` |
| Regular Expressions (`NAME_REGEX`, `EMAIL_REGEX`, `PASSWORD_REGEX`) | `js/common.js` |
| `Date` Object (greeting, streak, weekly counts, relative dates) | `js/common.js`, `js/dashboard.js`, `js/planner.js` |
| `localStorage`, `sessionStorage`, `try/catch` | `js/common.js` and all page scripts |
| `fetch()` with `.then()` and `.catch()` Fallback | `js/common.js` (`fetchExercises`) called by `workouts.js` & `planner.js` |
