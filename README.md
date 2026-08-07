# Task Ledger — SQLite backend

## Setup

```bash
cd todo-backend
npm install
npm start
```

This starts the API at `http://localhost:3001` and creates a `todos.db`
SQLite file in this folder on first run (pre-seeded with 4 sample tasks).

## Endpoints

| Method | Route                  | Purpose            |
|--------|-------------------------|---------------------|
| GET    | /api/todos              | list all tasks      |
| POST   | /api/todos               | create a task       |
| PATCH  | /api/todos/:id/toggle    | flip done/not done  |
| PUT    | /api/todos/:id           | edit a task         |
| DELETE | /api/todos/:id           | delete a task        |

## Connecting the frontend

The React app (`todo-app.jsx`) is already wired to call
`http://localhost:3001/api/todos`. Just make sure this server is running
before you load the app — it fetches on mount and will show a banner if
it can't reach the server.

Note: the artifact preview inside Claude can't reach `localhost:3001`
(different sandbox), so to see it working end-to-end, run both pieces
on your own machine — this backend with `npm start`, and the React app
in your own React project (e.g. via Vite or Create React App).
