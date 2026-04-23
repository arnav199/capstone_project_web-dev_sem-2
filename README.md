# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  # Spotlight Hub

  Spotlight Hub is a single-page entertainment dashboard built for the entertainment domain. It uses the public TVMaze API to display a live catalog of TV titles with the requested advanced features:

  - Dark mode with a persisted user preference.
  - Search, genre filter, status filter, and sort controls.
  - Automatic data refresh every 60 seconds to keep the catalog current.
  - Responsive, polished card-based UI with loading, empty, and error states.

  ## Tech Stack

  - React 19
  - TypeScript
  - Vite
  - TVMaze public API
  - Netlify-ready static deployment

  ## Local Development

  1. Install dependencies.

  ```bash
  npm install
  ```

  2. Start the development server.

  ```bash
  npm run dev
  ```

  3. Open the local URL printed by Vite.

  ## Build

  ```bash
  npm run build
  ```

  ## Deployment on Netlify

  1. Connect the GitHub repository to Netlify.
  2. Set the build command to `npm run build`.
  3. Set the publish directory to `dist`.
  4. Deploy the site and copy the final URL into your submission.

  ## Project Structure

  - `src/App.tsx` contains the main dashboard logic, data fetching, filters, and theme toggle.
  - `src/api/tvmaze.ts` loads and normalizes the entertainment data.
  - `src/types.ts` stores the shared TypeScript types.
  - `src/App.css` and `src/index.css` define the visual system and responsive layout.
  - `presentation.md` contains the slide outline for the project demo.

  ## Presentation

  See [presentation.md](presentation.md) for the slide-by-slide presentation outline.

  ## Notes

  - The app uses polling instead of a websocket backend so it remains simple to host on Netlify.
  - The project currently uses a public API with no secret keys, which makes review and deployment easier.
