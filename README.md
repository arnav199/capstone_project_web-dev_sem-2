# Entertainment Hub

Entertainment Hub is a simple React and JavaScript project made for my B.Tech CSE first-year capstone. It uses the public TVMaze API to show TV shows in a neat dashboard with dark mode, search, filters, sorting, and auto refresh.

## What it does

- Shows live TV show data from TVMaze.
- Lets you search shows by name, summary, genre, status, or platform.
- Gives filter options for genre and status.
- Lets you sort the list by rating, name, or premiere date.
- Supports dark mode and saves the theme choice in the browser.
- Refreshes the data every 60 seconds.

## Tech Stack

- React
- JavaScript
- Vite
- TVMaze public API

## How to run

1. Install packages:

```bash
npm install
```

2. Start the project:

```bash
npm run dev
```

3. Build for production:

```bash
npm run build
```

## Deployment

- Build command: `npm run build`
- Publish folder: `dist`
- This project is ready for Netlify.

## Project files

- `src/App.jsx` has the main dashboard UI and logic.
- `src/api/tvmaze.js` handles the TVMaze API data.
- `src/main.jsx` starts the React app.
- `src/App.css` and `src/index.css` handle the styling.
- `presentation.md` has the presentation outline.

## Presentation

See [presentation.md](presentation.md) for the short presentation outline.
