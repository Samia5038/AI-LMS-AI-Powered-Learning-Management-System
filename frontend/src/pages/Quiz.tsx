import { useEffect, useState } from "react";
import { api } from "../api";

type Question = { question: string; options: string[]; answer?: number; explanation?: string };
type Saved = { id: number; title: string; className: string; questions: Question[]; attempts: { name: string; score: number }[] };

export default function Quiz({ teacher }: { teacher: boolean }) {
  const [list, setList] = useState<Saved[]>([]);
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [classId, setClassId] = useState("");
  const [title, setTitle] = useState("");
  const [material, setMaterial] = useState("");
  const [draft, setDraft] = useState<Question[]>([]);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      setList(await api("/quizzes"));
      if (teacher) setClasses(await api("/classes"));
    } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { load(); }, []);

  async function run(work: () => Promise<void>) {
    setBusy(true); setError("");
    try { await work(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const generate = () => run(async () => setDraft(await api("/ai/quiz", { material })));
  const publish = () => run(async () => {
    await api("/quizzes", { classId, title, questions: draft });
    setDraft([]); setTitle(""); setMaterial("");
    await load();
  });
  const attempt = (q: Saved) => run(async () => {
    await api(`/quizzes/${q.id}/attempt`, { answers: q.questions.map((_, i) => picked[`${q.id}-${i}`]) });
    await load();
  });

  return (
    <>
      <h1>Quizzes</h1>
      <p className="error">{error}</p>

      {teacher && (
        <div className="card">
          <h3>Create a quiz with AI</h3>
          <select value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Choose a class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input placeholder="Quiz title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea rows={6} placeholder="Paste lecture notes" value={material} onChange={(e) => setMaterial(e.target.value)} />
          <button disabled={busy} onClick={generate}>{busy ? "Please wait..." : "Generate questions"}</button>

          {draft.map((q, i) => (
            <div key={i}>
              <h3>{i + 1}. {q.question}</h3>
              {q.options.map((o, j) => <div key={j}>{j === q.answer ? <b>{o} (correct)</b> : o}</div>)}
              <button onClick={() => setDraft(draft.filter((_, n) => n !== i))}>Remove question</button>
            </div>
          ))}
          {draft.length > 0 && <button disabled={busy || !classId || !title} onClick={publish}>Publish to class</button>}
        </div>
      )}

      {!list.length && <p>No quizzes yet.</p>}
      {list.map((q) => {
        const done = !teacher && q.attempts.length > 0;
        const ready = q.questions.every((_, i) => picked[`${q.id}-${i}`] !== undefined);
        return (
          <div className="card" key={q.id}>
            <h3>{q.title} ({q.className})</h3>

            {teacher ? (
              <>
                <p>{q.attempts.length} students attempted</p>
                {q.attempts.map((a, i) => <div className="row" key={i}>{a.name}<b>{a.score}/{q.questions.length}</b></div>)}
              </>
            ) : (
              <>
                {done && <p><b>Your score: {q.attempts[0].score}/{q.questions.length}</b></p>}
                {q.questions.map((item, i) => (
                  <div key={i}>
                    <p>{i + 1}. {item.question}</p>
                    {item.options.map((o, j) => {
                      const key = `${q.id}-${i}`;
                      const style = done ? (j === item.answer ? "option right" : "option") : picked[key] === j ? "" : "option";
                      return <button key={j} className={style} disabled={done}
                        onClick={() => setPicked({ ...picked, [key]: j })}>{o}</button>;
                    })}
                    {done && <p>{item.explanation}</p>}
                  </div>
                ))}
                {!done && <button disabled={busy || !ready} onClick={() => attempt(q)}>Submit quiz</button>}
              </>
            )}
          </div>
        );
      })}
    </>
  );
}