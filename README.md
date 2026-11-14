# ProjectPulse — Project Delivery Management System

ProjectPulse is a project delivery management system for tracking customers, consultants, projects, sprints, tasks and time logs, with role-based access and report exports.

The backend is a single Express server (`server.js`) serving a JSON API and the single-page frontend in `public/`. Data is stored through Prisma.

## Features

- Customers, consultants, projects, sprints, tasks and time logs
- Role-based users (roles are assigned per user)
- JWT authentication with bcrypt-hashed passwords
- Project and sprint reporting, including CSV report downloads and PDF export from the frontend
- Notifications and task history

## Tech stack

- Node.js, Express 5
- Prisma (SQLite database file `prisma/dev.db` in development)
- React 18 frontend served from `public/` (Tailwind CSS via CDN, Lucide icons)
- JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`

## Getting started

Prerequisites: Node.js and npm.

```bash
git clone https://github.com/AnujDubeyy/projectpulse.git
cd projectpulse
npm install
npx prisma generate
npx prisma db push
```

Set the environment variables used by `server.js`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Port the server listens on |
| `JWT_SECRET` | — | Secret used to sign JWTs. Always set this; do not rely on a default in shared environments. |

Then start the server:

```bash
node server.js
```

Open http://localhost:4000 in your browser.

> There is no `npm start` script in this repo. The entry point is `server.js`.

Optional seed data lives in `prisma/seed.js`. Helper and check scripts at the repo root (`insert_add_task.js`, `query-cc.js`, `verify-prisma.js`, `cleanup_custom_sprints.js`, `test_*.js`) are one-off utilities, not part of the server startup.

## Project structure

```
projectpulse/
├── server.js            # Express API + static frontend hosting (entry point)
├── package.json
├── prisma/
│   ├── schema.prisma    # User, Role, Consultant, Customer, Project, Sprint, Task, TimeLog, Notification
│   └── seed.js
└── public/
    ├── index.html       # SPA shell
    ├── app.js           # Frontend application
    └── style.css
```
