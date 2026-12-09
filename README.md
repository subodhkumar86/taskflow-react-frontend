# Task & Project Management Frontend (React)

React (Vite) frontend for the Task & Project Management System.

## Screens
- `/login` — Sign in & register
- `/projects` — Projects list with progress indicators and Admin CRUD
- `/projects/:projectId` — Project details, status/priority filters, and task list
- `/tasks/new` & `/projects/:projectId/tasks/new` — Create & assign task form (Admin)
- `/tasks` — All tasks monitor (Admin)
- `/my-tasks` — Assigned tasks view (User)

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

Update `.env` with your deployed backend URLs before building:

```env
VITE_LARAVEL_API_URL=https://your-laravel-api.example.com/api
VITE_DJANGO_API_URL=https://your-django-service.example.com/api
```

## Production Build

```bash
npm run build
```
