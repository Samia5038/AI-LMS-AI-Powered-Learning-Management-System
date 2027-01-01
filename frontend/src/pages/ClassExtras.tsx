import { useEffect, useState } from "react";
import { api } from "../api";

type Video = { id: number; title: string; url: string };
type Student = { id: number; name: string; email: string; submitted: number; average: number | null };

const youtubeId = (url: string) => url.match(/(?:youtu\.be\/|v=)([\w-]{11})/)?.[1];

export default function ClassExtras({ id, teacher, show }: { id: number; teacher: boolean; show: string }) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      setVideos(await api(`/teacher/${id}/videos`));
      if (teacher) setStudents(await api(`/teacher/${id}/students`));
    } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { load(); }, [id]);

  async function send(path: string, body: object) {
    setError("");
    try { await api(path, body); setTitle(""); setUrl(""); load(); }
    catch (e) { setError((e as Error).message); }
  }

  function download() {
    const safe = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [["Name", "Email", "Submitted", "Average"],
      ...students.map((s) => [s.name, s.email, s.submitted, s.average ?? ""])];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\n")], { type: "text/csv" }));
    link.download = "gradebook.csv";
    link.click();
  }

  return (
    <>
      {show === "Videos" && (<>
      <h2>Class videos</h2>
      {teacher && (
        <div className="card">
          <input placeholder="Video title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input placeholder="YouTube or Drive link" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button onClick={() => send(`/teacher/${id}/videos`, { title, url })}>Add video</button>
        </div>
      )}
      <p className="error">{error}</p>
      {!videos.length && <p>No videos yet.</p>}
      <div className="grid">
        {videos.map((v) => (
          <div className="card" key={v.id}>
            <h3>{v.title}</h3>
            {youtubeId(v.url)
              ? <iframe src={`https://www.youtube.com/embed/${youtubeId(v.url)}`} title={v.title} allowFullScreen />
              : <a href={v.url} target="_blank" rel="noreferrer">Watch video</a>}
          </div>
        ))}
      </div>

      </>)}

      {teacher && show === "Students" && (
        <>
          <h2>Students ({students.length})</h2>
          <button disabled={!students.length} onClick={download}>Download gradebook</button>
          {students.map((s) => (
            <div className="card row" key={s.id}>
              <div><b>{s.name}</b><br />{s.email}</div>
              <span>{s.submitted} submitted, average {s.average ?? "not graded"}</span>
              <button onClick={() => confirm(`Remove ${s.name}?`) && send(`/teacher/${id}/students/${s.id}/remove`, {})}>Remove</button>
            </div>
          ))}
        </>
      )}
    </>
  );
}