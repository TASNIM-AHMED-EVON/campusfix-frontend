# CampusFix Frontend

[![Frontend CI](https://github.com/TASNIM-AHMED-EVON/campusfix-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/TASNIM-AHMED-EVON/campusfix-frontend/actions/workflows/ci.yml)

React single-page app for **CampusFix**, the Smart Campus Maintenance and Service Management System. Students and staff report campus problems,
administrators assign them to technicians, technicians repair them, and the requester confirms and rates the work.
The app talks to the Spring Boot REST API in the [`campusfix-backend`](https://github.com/TASNIM-AHMED-EVON/campusfix-backend) repository and is deployed on Netlify.

| | |
|---|---|
| Live site (Netlify) | _replace with your Netlify URL, for example `https://campusfix.netlify.app`_ |
| Backend API (Render) | _replace with your Render URL_ |
| Backend documentation | [README](https://github.com/TASNIM-AHMED-EVON/campusfix-backend#readme), [architecture and ER diagram](https://github.com/TASNIM-AHMED-EVON/campusfix-backend/blob/main/docs/architecture.md), [deployment guide](https://github.com/TASNIM-AHMED-EVON/campusfix-backend/blob/main/docs/deployment.md) |

## Features

| Role | What they can do |
|---|---|
| **Requester** | Register and log in, submit a request (category, location, severity, people affected), edit or withdraw it until it is assigned, see its status on the dashboard, read notifications, confirm or reopen a resolved request, rate a closed request with 1 to 5 stars |
| **Maintenance technician** | See assigned requests, start work, record repair notes, reject an assignment with a reason |
| **Administrator** | See all requests sorted by priority, assign them (technicians skilled in the category are listed first), manage categories, locations, users and technician specialties, and open the analytics screen |

The interface follows the user's role: menu items, buttons and pages that a role cannot use are not shown, and the backend enforces the same rules.

## Tech stack

React 19, React Router 7, Axios, Vite, plain CSS. Tests: Vitest, React Testing Library, jsdom. No UI or chart library: the charts on the analytics page are drawn with CSS.

## Run locally

You need Node.js 20 or newer and a running backend (see the backend README: `docker compose up -d --build` starts it on port 8081).

```bash
git clone https://github.com/TASNIM-AHMED-EVON/campusfix-frontend.git
cd campusfix-frontend
cp .env.example .env     # set VITE_API_URL to your backend, for example http://localhost:8081
npm install
npm run dev              # http://localhost:5173
```

The backend allows `http://localhost:5173` by default, so no extra setup is needed.

## Configuration

| Variable | Required | Purpose |
|---|:-:|---|
| `VITE_API_URL` | yes | Base URL of the backend API, without a trailing slash. Vite reads it when the app is **built**, so change it, then rebuild or redeploy |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Run the unit tests once (Vitest + React Testing Library, more than 100 tests) |
| `npm run test:watch` | Run the tests while you edit |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Pages

| Route | Page | Who |
|---|---|---|
| `/login`, `/register` | Sign in and create an account | everyone |
| `/dashboard` | Counts by status and the request list for the current role | logged in |
| `/requests/new` | Submit a request | logged in |
| `/requests/:id` | Details and resolution notes, role actions (assign, start, resolve, confirm...), edit or withdraw, feedback | logged in, only for requests they may see |
| `/requests/:id/edit` | Edit a request while it is still submitted | the requester |
| `/notifications` | Notifications, with an unread counter in the menu | logged in |
| `/analytics` | Totals, charts and technician results | admin |
| `/manage` | Categories, locations, users and technician specialties | admin |

`ProtectedRoute` sends visitors without a login to `/login` (and back afterwards) and sends users with the wrong role to the dashboard.

## How it works

```mermaid
flowchart LR
  page[Pages and components] -->|axios client| api[Spring Boot API]
  page --> ctx[AuthContext<br/>current user and role]
  ctx --> store[(localStorage<br/>token and user)]
  store -->|token| client[Axios request interceptor<br/>adds Authorization header]
  client --> api
  api -->|401 on an expired token| out[Response interceptor<br/>clears the login and returns to /login]
```

- `src/api/client.js` is the only place that talks to the backend. It adds the JWT to every call and logs the user out when the token is no longer valid.
- `src/api/errors.js` turns an API error into a readable message, so the backend's validation and conflict messages reach the user.
- `src/context/AuthContext.jsx` keeps the logged-in user and role, and `src/hooks/useList.js` loads a list and reloads it after a change.

## Project structure

```text
campusfix-frontend/
├── src/
│   ├── api/          axios client, error messages, token storage
│   ├── components/   Navbar, ProtectedRoute, RequestActions, FeedbackPanel, StarRating...
│   ├── context/      AuthContext
│   ├── hooks/        useList, useUnreadCount
│   ├── pages/        one file per route; pages/manage/ holds the admin tabs
│   ├── App.jsx       routes
│   └── index.css     styles
├── netlify.toml      build settings and the single-page-app redirect
├── .env.example      template for local settings
└── .github/workflows/ci.yml   install, test, build
```

Every component and page has a test file next to it (`*.test.jsx`).

## CI and deployment

- **Frontend CI** (GitHub Actions) runs on every push and pull request to `main` and `develop`: `npm ci`, `npm test`, `npm run build`. A pull request needs green checks and an approval from a teammate before it can be merged.
- **Netlify** builds and publishes every merge to `main`.

### Deploy on Netlify

1. Netlify -> **Add new site** -> **Import from Git** -> choose this repository.
2. Production branch: `main`. The build command (`npm run build`), publish directory (`dist`) and Node version (22) come from `netlify.toml`. The same file sends every path to `index.html` so a page reload on `/requests/12` works.
3. Site configuration -> Environment variables: add `VITE_API_URL` = the public URL of the backend, then **Deploy**.
4. On the backend (Render), set `CORS_ALLOWED_ORIGIN` to exactly the Netlify site URL, without a trailing slash.

The full setup of both repositories, the pipeline, rollback and troubleshooting are in the [backend deployment guide](https://github.com/TASNIM-AHMED-EVON/campusfix-backend/blob/main/docs/deployment.md).

### Troubleshooting

| Symptom | Cause and fix |
|---|---|
| The browser console shows a CORS error | `CORS_ALLOWED_ORIGIN` on the backend does not exactly match this site's URL |
| The deployed site calls `localhost` | `VITE_API_URL` was not set when Netlify built the site. Set it and trigger a new deploy |
| Page not found after reloading a page | `netlify.toml` (with the redirect) is missing from the deployed branch |
| Everything is slow the first time | The free Render backend was asleep; wait about a minute |
