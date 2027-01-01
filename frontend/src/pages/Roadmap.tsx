import { useState } from "react";
import { api } from "../api";

type Week = { week: number; focus: string; steps: string[]; checkpoint: string };

export default function Roadmap() {
  const [goal, setGoal] = useState("");
  const [hours, setHours] = useState("5");
  const [weeks, setWeeks] = useState<Week[]>(() => JSON.parse(localStorage.getItem("roadmap") ?? "[]"));
  const [status, setStatus] = useState("");

  async function create() {
    setStatus("Building your roadmap...");
    try {
      const data = await api("/tutor/roadmap", { goal, hours });
      setWeeks(data); localStorage.setItem("roadmap", JSON.stringify(data)); setStatus("");
    } catch (e) { setStatus((e as Error).message); }
  }

  return (
    <>
      <h1>My learning roadmap</h1>
      <div className="card">
        <input placeholder="Your goal, for example: get better at algorithms" value={goal} onChange={(e) => setGoal(e.target.value)} />
        <input type="number" min="1" placeholder="Hours per week" value={hours} onChange={(e) => setHours(e.target.value)} />
        <button disabled={!goal.trim()} onClick={create}>Create roadmap</button>
        <p>{status}</p>
      </div>
      {weeks.map((w) => (
        <div className="card" key={w.week}>
          <h3>Week {w.week}: {w.focus}</h3>
          <ul>{w.steps.map((s, i) => <li key={i}>{s}</li>)}</ul>
          <b>Checkpoint: {w.checkpoint}</b>
        </div>
      ))}
    </>
  );
}