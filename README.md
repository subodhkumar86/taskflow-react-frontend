# TaskFlow — React.js Frontend

Single-page React (Vite) frontend for the **Task & Project Management System**, integrated with the **Laravel 11 Backend API** and **Django Overdue Task Handling Service**.

## Implemented Screens

1. **Login & Register Page** (`/login`) — Sign in or register as Admin/User, with one-click demo credential autofill buttons.
2. **Projects List Page** (`/projects`) — View projects with task/done/overdue counters; Admins can create, edit, and delete projects.
3. **Project Details with Task List** (`/projects/:projectId`) — KPI breakdown, status/priority filters, inline status updates, Admin-only overdue closure, and on-demand Django overdue sync.
4. **Create Task Form** (`/tasks/new` & `/projects/:projectId/tasks/new`) — Admin form to create & assign tasks with title, description, project, assignee, priority, status, and due date.
5. **All Tasks Monitor (`/tasks`) & My Assigned Tasks (`/my-tasks`)** — Dedicated views tailored for Admin monitoring and User daily task updates.

## Role & Overdue Business Rules in UI

- **Admin**: Full project CRUD, task creation/assignment, cross-project task monitoring, trigger overdue sync, and **Close Overdue** action.
- **User**: View assigned projects & tasks, update status of assigned tasks.
- **Overdue Guard**: `OVERDUE` tasks disable the `IN_PROGRESS` option in the status dropdown and surface backend validation errors cleanly.

## Local Setup

```bash
cp .env.example .env
npm install
npm run dev
```

App runs at `http://localhost:5173`.

## Production Build & Deployment (Vercel / Netlify / Docker)

Set environment variables:
- `VITE_LARAVEL_API_URL=https://your-laravel-api.example.com/api`
- `VITE_DJANGO_API_URL=https://your-django-service.example.com/api`

```bash
npm run build
```

Includes `vercel.json` for SPA client-side routing on Vercel and `Dockerfile` + `nginx.conf` for containerized hosting.
