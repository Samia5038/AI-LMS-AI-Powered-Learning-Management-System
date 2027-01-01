import { useEffect, useState } from "react";
import { api } from "../api";
import { statusOf } from "../status";
import type { Task } from "../status";
import ClassView, { sectionsFor } from "./ClassView";

type Class = { id: number; name: string; code: string };

export default function Dashboard({ role }: { role: string }) {
  const [classes, setClasses] = useState<Class[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [open, setOpen] = useState<Class | null>(null);
  const [section, setSection] = useState("Stream");
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(0);
  const [error, setError] = useState("");
  const teacher = role === "TEACHER";

  async function load() {
    try {
      setClasses(await api("/classes"));
      setTasks(await api("/posts/overview"));
    } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { load(); }, [open]);

  async function submit() {
    setError("");
    try {
      if (teacher) await api("/classes", { name: text });
      else await api("/classes/join", { code: text });
      setText("");
      load();
    } catch (e) { setError((e as Error).message); }
  }

  if (open) return (
    <>
      <button className="plain" onClick={() => setOpen(null)}>Back to classes</button>
      <h1>{open.name}</h1>
      <ClassView key={open.id} id={open.id} teacher={teacher} start={section} />
    </>
  );

  const all = tasks.flatMap((t) => t.submissions);
  const grades = all.flatMap((s) => (s.grade === null ? [] : [s.grade]));
  const average = grades.length ? Math.round(grades.reduce((a, b) => a + b, 0) / grades.length) : "–";
  const pending = teacher
    ? all.filter((s) => s.grade === null).length
    : tasks.filter((t) => !t.submissions.length).length;

  return (
    <>
      <h1>{teacher ? "Your teaching desk" : "Your study desk"}</h1>
      <div className="stats">
        <div><b>{classes.length}</b>Classes</div>
        <div><b>{pending}</b>{teacher ? "Waiting for grade" : "Not submitted"}</div>
        <div><b>{average}</b>Average grade</div>
      </div>

      <h2>{teacher ? "Assignments" : "To-do list"}</h2>
      {!tasks.length && <p>No assignments yet.</p>}
      {tasks.map((t) => {
        const [label, style] = teacher
          ? [`${t.submissions.length}/${t.students} submitted`, ""]
          : statusOf(t);
        return (
          <div className="card row" key={t.id}>
            <div><b>{t.title}</b><br />{t.className}</div>
            <span className={`badge ${style}`}>{label}</span>
          </div>
        );
      })}

      <h2>Classes</h2>
      <div className="row">
        <input value={text} placeholder={teacher ? "New class name" : "Enter class code"}
          onChange={(e) => setText(e.target.value)} />
        <button disabled={!text.trim()} onClick={submit}>{teacher ? "Create class" : "Join class"}</button>
      </div>
      <p className="error">{error}</p>
      <input placeholder="Search classes" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="grid">
        {classes.filter((c) => c.name.toLowerCase().includes(search.toLowerCase())).map((c) => (
          <div className="card" key={c.id}>
            <h3>{c.name}</h3>
            {teacher && <p>Class code: <b>{c.code}</b></p>}
            <div>
              {sectionsFor(teacher).map((s) => (
                <button key={s} className="chip" onClick={() => { setSection(s); setOpen(c); }}>{s}</button>
              ))}
            </div>
            {teacher && (
              <button className="plain"
                onClick={() => navigator.clipboard.writeText(c.code).then(() => setCopied(c.id))}>
                {copied === c.id ? "Copied" : "Copy code"}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}