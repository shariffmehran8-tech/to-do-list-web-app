import { useState, useMemo, useEffect, useCallback } from "react";
import { Plus, Trash2, Check, Circle, Search, ArrowUpDown, Flag } from "lucide-react";

const PRIORITIES = {
  low: { label: "Low", color: "#6E88A8", dot: "#6E88A8" },
  medium: { label: "Medium", color: "#3FA9A0", dot: "#3FA9A0" },
  high: { label: "High", color: "#D4AF6A", dot: "#D4AF6A" },
};

const CATEGORIES = ["Work", "Personal", "Study", "Errands"];

// Points at the local Express + SQLite server (see server.js)
const API_URL = "http://localhost:3001/api/todos";

export default function TodoApp() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("Work");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("created");

  const loadTodos = useCallback(() => {
    setLoading(true);
    fetch(API_URL)
      .then((res) => res.json())
      .then((data) => {
        setTodos(data);
        setError(null);
      })
      .catch(() => setError("Can't reach the server. Is `npm start` running in todo-backend?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  async function addTodo(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, priority, category, due }),
      });
      const created = await res.json();
      setTodos((prev) => [created, ...prev]);
      setText("");
      setDue("");
    } catch {
      setError("Couldn't add that task — check the server is running.");
    }
  }

  async function toggleDone(id) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    try {
      await fetch(`${API_URL}/${id}/toggle`, { method: "PATCH" });
    } catch {
      setError("Couldn't save that change — check the server is running.");
      loadTodos();
    }
  }

  async function removeTodo(id) {
    const prevTodos = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    } catch {
      setError("Couldn't delete that task — check the server is running.");
      setTodos(prevTodos);
    }
  }

  const filtered = useMemo(() => {
    let list = [...todos];
    if (filter === "active") list = list.filter((t) => !t.done);
    if (filter === "done") list = list.filter((t) => t.done);
    if (catFilter !== "All") list = list.filter((t) => t.category === catFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((t) => t.text.toLowerCase().includes(q));
    }
    const priorityRank = { high: 0, medium: 1, low: 2 };
    if (sortBy === "priority") list.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
    if (sortBy === "due") list.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    return list;
  }, [todos, filter, catFilter, query, sortBy]);

  const remaining = todos.filter((t) => !t.done).length;

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <header style={styles.header}>
          <div>
            <div style={styles.eyebrow}>INDEX / 01</div>
            <h1 style={styles.title}>Task Ledger</h1>
          </div>
          <div style={styles.countBadge}>{loading ? "…" : `${remaining} open`}</div>
        </header>

        {error && <div style={styles.errorBanner}>{error}</div>}

        <form onSubmit={addTodo} style={styles.form}>
          <input
            style={styles.textInput}
            placeholder="Add a task..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div style={styles.formRow}>
            <select style={styles.select} value={priority} onChange={(e) => setPriority(e.target.value)}>
              {Object.entries(PRIORITIES).map(([key, p]) => (
                <option key={key} value={key}>{p.label} priority</option>
              ))}
            </select>
            <select style={styles.select} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="date"
              style={styles.select}
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
            <button type="submit" style={styles.addBtn} aria-label="Add task">
              <Plus size={18} strokeWidth={2.5} />
            </button>
          </div>
        </form>

        <div style={styles.toolbar}>
          <div style={styles.searchWrap}>
            <Search size={15} color="#8A7F72" style={{ flexShrink: 0 }} />
            <input
              style={styles.searchInput}
              placeholder="Search tasks"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div style={styles.tabs}>
            {["all", "active", "done"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{ ...styles.tab, ...(filter === f ? styles.tabActive : {}) }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div style={styles.toolbar2}>
          <select style={styles.filterSelect} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            style={styles.sortBtn}
            onClick={() => setSortBy(sortBy === "created" ? "priority" : sortBy === "priority" ? "due" : "created")}
          >
            <ArrowUpDown size={13} />
            sort: {sortBy}
          </button>
        </div>

        <ul style={styles.list}>
          {filtered.length === 0 && (
            <li style={styles.empty}>Nothing here. Add a task above to get started.</li>
          )}
          {filtered.map((t) => (
            <li key={t.id} style={{ ...styles.item, opacity: t.done ? 0.55 : 1 }}>
              <button onClick={() => toggleDone(t.id)} style={styles.checkBtn} aria-label="Toggle done">
                {t.done ? <Check size={16} color="#3FA9A0" /> : <Circle size={16} color="#4A5A80" />}
              </button>
              <div style={styles.itemBody}>
                <span style={{ ...styles.itemText, textDecoration: t.done ? "line-through" : "none" }}>
                  {t.text}
                </span>
                <div style={styles.metaRow}>
                  <span style={{ ...styles.priorityDot, background: PRIORITIES[t.priority].dot }} />
                  <span style={styles.metaText}>{PRIORITIES[t.priority].label}</span>
                  <span style={styles.metaDivider}>·</span>
                  <span style={styles.metaText}>{t.category}</span>
                  {t.due && (
                    <>
                      <span style={styles.metaDivider}>·</span>
                      <span style={styles.metaText}>{t.due}</span>
                    </>
                  )}
                </div>
              </div>
              <button onClick={() => removeTodo(t.id)} style={styles.deleteBtn} aria-label="Delete task">
                <Trash2 size={15} color="#B8AFA2" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const FONT = "'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif";

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0A0F1E",
    backgroundImage: "radial-gradient(circle at 50% 0%, #131C36 0%, #0A0F1E 60%)",
    display: "flex",
    justifyContent: "center",
    padding: "40px 16px",
    fontFamily: FONT,
  },
  card: {
    width: "100%",
    maxWidth: 560,
    background: "#111A30",
    border: "1px solid #253356",
    boxShadow: "0 1px 0 #253356, 0 20px 50px rgba(0,0,0,0.5)",
    padding: 28,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottom: "2px solid #D4AF6A",
    paddingBottom: 14,
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: "0.16em",
    color: "#3FA9A0",
    fontWeight: 700,
    marginBottom: 4,
  },
  title: {
    fontFamily: FONT,
    fontWeight: 600,
    fontSize: 28,
    margin: 0,
    color: "#F1EDE2",
    letterSpacing: "0.01em",
  },
  countBadge: {
    fontSize: 12,
    color: "#8FA3C7",
    border: "1px solid #253356",
    borderRadius: 20,
    padding: "4px 10px",
  },
  errorBanner: {
    fontSize: 12,
    color: "#D4AF6A",
    background: "#1B2745",
    border: "1px solid #253356",
    padding: "8px 12px",
    marginBottom: 14,
  },
  form: { marginBottom: 18 },
  textInput: {
    width: "100%",
    boxSizing: "border-box",
    fontSize: 15,
    padding: "10px 12px",
    border: "1px solid #253356",
    background: "#0C1428",
    color: "#F1EDE2",
    outline: "none",
    marginBottom: 8,
    fontFamily: "inherit",
  },
  formRow: { display: "flex", gap: 8 },
  select: {
    flex: 1,
    fontSize: 12,
    padding: "8px 6px",
    border: "1px solid #253356",
    background: "#0C1428",
    color: "#B9C6E0",
    fontFamily: "inherit",
  },
  addBtn: {
    background: "#D4AF6A",
    color: "#0A0F1E",
    border: "none",
    width: 38,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    flexShrink: 0,
  },
  toolbar: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    marginBottom: 8,
  },
  searchWrap: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    gap: 6,
    border: "1px solid #253356",
    padding: "6px 10px",
    background: "#0C1428",
  },
  searchInput: {
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: 13,
    width: "100%",
    fontFamily: "inherit",
    color: "#F1EDE2",
  },
  tabs: { display: "flex", gap: 2 },
  tab: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    padding: "7px 10px",
    background: "transparent",
    border: "1px solid transparent",
    color: "#6E88A8",
    cursor: "pointer",
    fontFamily: "inherit",
  },
  tabActive: {
    color: "#F1EDE2",
    borderBottom: "2px solid #3FA9A0",
  },
  toolbar2: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  filterSelect: {
    fontSize: 11,
    padding: "5px 6px",
    border: "1px solid #253356",
    background: "#0C1428",
    color: "#8FA3C7",
    fontFamily: "inherit",
  },
  sortBtn: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    fontSize: 11,
    background: "transparent",
    border: "none",
    color: "#6E88A8",
    cursor: "pointer",
    fontFamily: "inherit",
  },
  list: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 1 },
  empty: {
    padding: "24px 8px",
    textAlign: "center",
    color: "#4A5A80",
    fontSize: 13,
  },
  item: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    padding: "10px 4px",
    borderBottom: "1px solid #1B2745",
  },
  checkBtn: {
    width: 22,
    height: 22,
    borderRadius: "50%",
    border: "1.5px solid #3FA9A0",
    background: "#111A30",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    flexShrink: 0,
    marginTop: 1,
  },
  itemBody: { flex: 1, minWidth: 0 },
  itemText: { fontSize: 14, color: "#F1EDE2", wordBreak: "break-word" },
  metaRow: { display: "flex", alignItems: "center", gap: 5, marginTop: 4 },
  priorityDot: { width: 6, height: 6, borderRadius: "50%" },
  metaText: { fontSize: 10.5, color: "#6E88A8", textTransform: "uppercase", letterSpacing: "0.03em" },
  metaDivider: { color: "#253356", fontSize: 10 },
  deleteBtn: {
    background: "transparent",
    border: "none",
    cursor: "pointer",
    padding: 4,
    flexShrink: 0,
  },
};

