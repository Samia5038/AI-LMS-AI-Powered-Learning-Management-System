import { useEffect, useState } from "react";
import { api } from "../api";

type Message = { id: number; text: string; user: { name: string; role: string } };
type Row = { id: number; name: string; percent: number | null; today: boolean | null };

export default function Community({ id, teacher, show }: { id: number; teacher: boolean; show: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const date = new Date().toLocaleDateString("en-CA"); // today, like 2027-01-05

  async function load() {
    try {
      setMessages(await api(`/community/${id}/messages`));
      setRows(await api(`/community/${id}/attendance?date=${date}`));
    } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { load(); }, [id]);

  async function send(path: string, body: object) {
    setError("");
    try { await api(`/community/${id}/${path}`, body); if (path === "messages") setText(""); await load(); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <>
      <p className="error">{error}</p>
      {show === "Attendance" && (<>
      <h2>Attendance</h2>
      {!rows.length && <p>No students yet.</p>}
      {rows.map((r) => (
        <div className="card row" key={r.id}>
          <b>{teacher ? r.name : "Your attendance"}</b>
          <span>{r.percent === null ? "Not marked yet" : `${r.percent}% present`}</span>
          {teacher && (
            <span>
              <button disabled={r.today === true} onClick={() => send("attendance", { studentId: r.id, date, present: true })}>Present</button>
              <button disabled={r.today === false} onClick={() => send("attendance", { studentId: r.id, date, present: false })}>Absent</button>
            </span>
          )}
        </div>
      ))}

      </>)}

      {show === "Discussion" && (<>
      <h2>Discussion</h2>
      <div className="card">
        {!messages.length && <p>No messages yet. Ask the first question.</p>}
        {messages.map((m) => (
          <p key={m.id}><b>{m.user.name}{m.user.role === "TEACHER" ? " (Teacher)" : ""}:</b> {m.text}</p>
        ))}
        <input placeholder="Write a question or reply" value={text} onChange={(e) => setText(e.target.value)} />
        <button disabled={!text.trim()} onClick={() => send("messages", { text })}>Send</button>
        <button onClick={load}>Refresh</button>
      </div>
      </>)}
    </>
  );
}