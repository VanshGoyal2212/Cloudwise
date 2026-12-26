# CloudWise: service-model and cost advisor

Name / Roll no / Section: ______

## Features
Recommends IaaS/PaaS/SaaS and a deployment model, compares monthly cost, simulates 24-hour auto-scaling, saves past assessments, token login, /health.

## Architecture
```mermaid
flowchart LR
  U[Browser] --> F[Vercel: static frontend]
  F -->|REST + token| A[Render: Node/Express API]
  A --> D[(MongoDB Atlas)]
```
| Layer | Service | Model |
|---|---|---|
| Frontend | Vercel | PaaS |
| API | Render | PaaS |
| Database | MongoDB Atlas | DBaaS |
| Code | GitHub | SaaS |

Concepts: stateless API (signed tokens), managed services, elasticity (simulated), measured cost.

## Run locally
    cd backend && npm install && npm test
    APP_USER=evaluator APP_PASS=choose-one TOKEN_SECRET=long-random-text npm start
    cd ../frontend && python3 -m http.server 5500   # open http://localhost:5500

## Deploy (free plans only, no card)
1. Push to a public GitHub repo.
2. Atlas: create a free M0 cluster and database user, allow network access for Render (0.0.0.0/0 for a demo), copy the URI.
3. Render: New Web Service, root `backend`, build `npm install`, start `npm start`. Set APP_USER, APP_PASS, TOKEN_SECRET, MONGODB_URI.
4. Put the Render URL in `frontend/config.js`, commit, then import into Vercel with root `frontend`.
5. Set CORS_ORIGIN on Render to the Vercel URL (no trailing slash).

## Assumptions to replace
Rate card, variant values and traffic curve in `backend/logic.js` are placeholders.

## Declarations
AI tools used: Claude (generated the initial code). My changes: ______
