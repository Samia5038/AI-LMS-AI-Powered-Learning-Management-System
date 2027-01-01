import { useEffect, useState } from "react";
import { API_URL, api } from "../api";

type File = { id: number; name: string; url: string | null };
type Sub = {
  id: number; content: string; grade: number | null; feedback: string | null; submittedAt: string;
  student: string; studentNo: string | null; assignment: string; className: string; files: File[];
};

async function download(file: File) {
  const res = await fetch(`${API_URL}/files/${file.id}/download`, {
    headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` },
  });
  if (!res.ok) return alert("Download failed");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await res.blob());
  link.download = file.name;
  link.click();
}

function Card({ s, reload }: { s: Sub; reload: () => void }) {
  const [grade, setGrade] = useState(s.grade?.toString() ?? "");
  const [feedback, setFeedback] = useState(s.feedback ?? "");
  const [message, setMessage] = useState("");

  async function save() {
    try {
      await api(`/posts/submissions/${s.id}/grade`, { grade, feedback });
      setMessage("Saved");
      reload();
    } catch (e) { setMessage((e as Error).message); }
  }

  return (
    <div className="card">
      <div className="row">
        <div><b>{s.student}</b> {s.studentNo}<br /><small>{new Date(s.submittedAt).toLocaleString("en-GB")}</small></div>
        <span className={`badge ${s.grade === null ? "soon" : "done"}`}>{s.grade === null ? "Needs grading" : `Graded ${s.grade}/100`}</span>
      </div>
      <p>{s.content}</p>
      {s.files.map((f) => f.url
        ? <p key={f.id}><a href={f.url} target="_blank" rel="noreferrer">{f.url}</a></p>
        : <button className="chip" key={f.id} onClick={() => download(f)}>{f.name}</button>)}
      <div className="row">
        <input type="number" placeholder="Grade (0-100)" value={grade} onChange={(e) => setGrade(e.target.value)} />
        <input placeholder="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        <button disabled={!grade} onClick={save}>Save grade</button>
      </div>
      <small>{message}</small>
    </div>
  );
}

export default function Inbox() {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [filter, setFilter] = useState("Needs grading");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = () => api("/inbox").then(setSubs).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const shown = subs.filter((s) =>
    (filter === "All" || (filter === "Graded") === (s.grade !== null)) &&
    s.student.toLowerCase().includes(search.toLowerCase()));
  const groups = [...new Set(shown.map((s) => `${s.className} · ${s.assignment}`))];

  return (
    <>
      <h1>Student submissions</h1>
      {["Needs grading", "Graded", "All"].map((f) => (
        <button key={f} className={f === filter ? "" : "chip"} onClick={() => setFilter(f)}>{f}</button>
      ))}
      <input placeholder="Search student name" value={search} onChange={(e) => setSearch(e.target.value)} />
      <p className="error">{error}</p>
      {!shown.length && <p>Nothing here.</p>}
      {groups.map((g) => {
        const items = shown.filter((s) => `${s.className} · ${s.assignment}` === g);
        return (
          <details className="card" key={g} open>
            <summary><b>{g}</b> ({items.length})</summary>
            {items.map((s) => <Card key={s.id} s={s} reload={load} />)}
          </details>
        );
      })}
    </>
  );
}