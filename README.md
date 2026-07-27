# KRAG Frontend

Multi-tenant RAG SaaS frontend built with React, Vite, React Router and Tailwind CSS.

## Requirements

- Node.js 20+
- KRAG backend running at `http://127.0.0.1:8000` with CORS allowing `http://localhost:3000`

## Getting started

```bash
npm install
npm start        # dev server on http://localhost:3000
npm run build    # production build to dist/
npm run preview  # serve the production build on port 3000
```

Override the backend URL if needed:

```bash
echo "VITE_API_BASE_URL=http://127.0.0.1:8000" > .env.local
```

## Pages

| Route | Access | Description |
| --- | --- | --- |
| `/` | public | Landing page with hero and features |
| `/register` | public | Register a company plus its first admin |
| `/login` | public | Sign in |
| `/dashboard` | authenticated | Document/user counts and recent documents |
| `/documents` | authenticated | Document list and PDF upload |
| `/users` | authenticated | User table, invite and deactivate |
| `/chat` | authenticated | RAG chat with sources and cache badge |
| `/settings` | authenticated | Account details and sign out |

## Auth

The JWT is stored in `localStorage` under `krag_token` and sent as
`Authorization: Bearer <token>` on every protected request. Any `401` response clears the
token and redirects to `/login`. Protected routes redirect unauthenticated users to
`/login`; visiting `/login` or `/register` with a valid token redirects to `/dashboard`.
