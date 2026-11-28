# CampusFix Frontend

React single-page app for CampusFix (Smart Campus Maintenance and Service Management System).
It talks to the Spring Boot backend over REST and is deployed on Netlify.

## Run locally

```bash
cp .env.example .env     # set VITE_API_URL to your backend
npm install
npm run dev              # http://localhost:5173
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Run the unit tests (Vitest + React Testing Library) |
| `npm run build` | Production build into `dist/` |

## Deploy on Netlify

1. Netlify -> Add new site -> Import from Git -> choose this repository.
2. Production branch: `main`. Build command and publish directory come from `netlify.toml`.
3. Site configuration -> Environment variables: add `VITE_API_URL` = the public URL of the backend.
4. On the backend, set `CORS_ALLOWED_ORIGIN` to the Netlify site URL.

Every merge to `main` is deployed automatically.
