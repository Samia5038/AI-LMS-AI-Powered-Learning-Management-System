import { useEffect, useState } from "react";
import { api } from "../api";

export default function Tutor({ teacher }: { teacher: boolean }) {
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [classId, setClassId] = useState("");
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState<{ q: string; a: string }[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => { api("/classes").then(setClasses).catch((e) => setStatus(e.message)); }, []);

  async function ask() {
    setStatus("Thinking...");
    try {
      const r = await api(`/tutor/${classId}/ask`, { question });
      setChat([...chat, { q: question, a: `${r.answer}\n\nSources: ${r.sources.join(", ")}` }]);
      setQuestion(""); setStatus("");
    } catch (e) { setStatus((e as Error).message); }
  }
  async function sync() {
    setStatus("Reading course material...");
    try { setStatus(`Ready: ${(await api(`/tutor/${classId}/index`, {})).count} parts indexed`); }
    catch (e) { setStatus((e as Error).message); }
  }

  return (
    <>
      <h1>AI course tutor</h1>
      <select value={classId} onChange={(e) => { setClassId(e.target.value); setChat([]); }}>
        <option value="">Choose a class</option>
        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {teacher && <button disabled={!classId} onClick={sync}>Sync course material</button>}
      {chat.map((m, i) => (
        <div className="card" key={i}><b>{m.q}</b><p style={{ whiteSpace: "pre-wrap" }}>{m.a}</p></div>
      ))}
      <div className="card">
        <input placeholder="Ask about this course" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button disabled={!classId || !question.trim()} onClick={ask}>Ask</button>
        <p>{status}</p>
      </div>
    </>
  );
}