# Ximena Alvarez · Portfolio

My portfolio as a design engineer: a scroll-driven story drawn with particles, with a case study for each project.

**Built with:** React 18, Vite 5, a canvas 2D particle engine, and plain CSS. Hosted on Cloudflare.

## Run it

```bash
npm install
npm run dev
```

Open the address that Vite prints (usually http://localhost:5173).

## Build and deploy

```bash
npm run build      # makes the dist/ folder
npm run deploy     # builds and uploads to Cloudflare (needs a Cloudflare login)
```

## Where things are

- `src/data.js`: the projects, skills and text on the cards
- `src/caseStudies.js`: the content of each case study page
- `src/App.jsx`, `src/steps.js`, `src/particles.js`: the page, the scroll steps and the particle scenes
- `public/work/`: project images
