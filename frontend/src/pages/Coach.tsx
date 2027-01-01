import { useEffect, useState } from "react";
import { api } from "../api";

type Task = { task: string; minutes: number; why: string };

export default function Coach() {
  const [plan, setPlan] = useState<Task[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [question, setQuestion] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (active === null) return;
    if (left === 0) { setDone((d) => [...d, active]); setActive(null); return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [active, left]);

  async function run(work: () => Promise<void>) {
    setBusy(true); setError("");
    try { await work(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const makePlan = () => run(async () => { setPlan(await api("/coach/plan", {})); setDone([]); setActive(null); });
  const getHint = () => run(async () => setHint((await api("/coach/hint", { question })).hint));

  return (
    <>
      <h1>Study coach</h1>
      <p className="error">{error}</p>
      <button disabled={busy} onClick={makePlan}>{busy ? "Thinking..." : "Plan my day"}</button>

      {plan.length > 0 && (
        <div className="bar"><div style={{ width: `${(done.length * 100) / plan.length}%` }} /></div>
      )}
      {plan.map((p, i) => (
        <div className="card row" key={i}>
          <div><b>{p.task}</b><br />{p.why}</div>
          {done.includes(i) ? <b>Done</b> : active === i ? (
            <span>
              <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</b>{" "}
              <button onClick={() => { setDone([...done, i]); setActive(null); }}>Finish</button>
            </span>
          ) : (
            <button onClick={() => { setActive(i); setLeft(p.minutes * 60); }}>Focus {p.minutes} min</button>
          )}
        </div>
      ))}

      <h2>Stuck on something?</h2>
      <div className="card">
        <textarea rows={3} placeholder="Ask your question" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button disabled={busy || !question.trim()} onClick={getHint}>Give me a hint</button>
     <p className="error">{error}</p>
    <p style={{ whiteSpace: "pre-wrap" }}>{busy ? "Thinking..." : hint}</p>
      </div>
    </>
  );
}