const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");

const app = express();
app.use(cors());
app.use(express.json());

// --- Database setup ---
const db = new Database("todos.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    priority TEXT NOT NULL DEFAULT 'medium',
    category TEXT NOT NULL DEFAULT 'Personal',
    due TEXT DEFAULT ''
  )
`);

// Seed the table once, if empty
const count = db.prepare("SELECT COUNT(*) AS n FROM todos").get().n;
if (count === 0) {
  const insert = db.prepare(
    "INSERT INTO todos (text, done, priority, category, due) VALUES (?, ?, ?, ?, ?)"
  );
  insert.run("Finish React component review", 0, "high", "Work", "2026-07-23");
  insert.run("Buy groceries", 0, "low", "Errands", "2026-07-22");
  insert.run("Read chapter 4 — Data Structures", 1, "medium", "Study", "2026-07-20");
  insert.run("Call the dentist", 0, "medium", "Personal", "");
}

// --- Routes ---

// Get all todos
app.get("/api/todos", (req, res) => {
  const rows = db.prepare("SELECT * FROM todos ORDER BY id DESC").all();
  res.json(rows.map((r) => ({ ...r, done: !!r.done })));
});

// Create a todo
app.post("/api/todos", (req, res) => {
  const { text, priority = "medium", category = "Personal", due = "" } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "text is required" });
  }
  const result = db
    .prepare("INSERT INTO todos (text, done, priority, category, due) VALUES (?, 0, ?, ?, ?)")
    .run(text.trim(), priority, category, due);
  const created = db.prepare("SELECT * FROM todos WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ ...created, done: !!created.done });
});

// Toggle done state
app.patch("/api/todos/:id/toggle", (req, res) => {
  const { id } = req.params;
  const todo = db.prepare("SELECT * FROM todos WHERE id = ?").get(id);
  if (!todo) return res.status(404).json({ error: "not found" });
  db.prepare("UPDATE todos SET done = ? WHERE id = ?").run(todo.done ? 0 : 1, id);
  const updated = db.prepare("SELECT * FROM todos WHERE id = ?").get(id);
  res.json({ ...updated, done: !!updated.done });
});

// Update a todo (edit text/priority/category/due)
app.put("/api/todos/:id", (req, res) => {
  const { id } = req.params;
  const todo = db.prepare("SELECT * FROM todos WHERE id = ?").get(id);
  if (!todo) return res.status(404).json({ error: "not found" });
  const {
    text = todo.text,
    priority = todo.priority,
    category = todo.category,
    due = todo.due,
  } = req.body;
  db.prepare(
    "UPDATE todos SET text = ?, priority = ?, category = ?, due = ? WHERE id = ?"
  ).run(text, priority, category, due, id);
  const updated = db.prepare("SELECT * FROM todos WHERE id = ?").get(id);
  res.json({ ...updated, done: !!updated.done });
});

// Delete a todo
app.delete("/api/todos/:id", (req, res) => {
  const { id } = req.params;
  const result = db.prepare("DELETE FROM todos WHERE id = ?").run(id);
  if (result.changes === 0) return res.status(404).json({ error: "not found" });
  res.status(204).end();
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Todo API running on http://localhost:${PORT}`);
});
