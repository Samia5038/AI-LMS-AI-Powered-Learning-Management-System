import { useEffect, useState } from "react";
import { api } from "../api";

type Sub = { id: number; content: string; grade: number | null; feedback: string | null; student: { name: string } };

export default function Submissions({ postId, teacher }: { postId: number; teacher: boolean }) {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [answer, setAnswer] = useState("");
  const [grades, setGrades] = useState<Record<number, { grade: string; feedback: string }>>({});
  const [error, setError] = useState("");

  const load = () => api(`/posts/${postId}/submissions`).then(setSubs).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [postId]);

  async function send(path: string, body: object) {
    setError("");
    try { await api(path, body); load(); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div>
      {!teacher && (
        <>
          <input placeholder="Your answer or link" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <button onClick={() => send(`/posts/${postId}/submissions`, { content: answer })}>Submit</button>
        </>
      )}
      <p>{error}</p>
      {subs.map((s) => {
        const g = grades[s.id] ?? { grade: "", feedback: "" };
        return (
          <div key={s.id}>
            <p><b>{s.student.name}:</b> {s.content}</p>
            {s.grade !== null && <p>Grade: {s.grade}/100. {s.feedback}</p>}
            {teacher && (
              <>
                <input type="number" placeholder="Grade (0-100)" value={g.grade}
                  onChange={(e) => setGrades({ ...grades, [s.id]: { ...g, grade: e.target.value } })} />
                <input placeholder="Feedback" value={g.feedback}
                  onChange={(e) => setGrades({ ...grades, [s.id]: { ...g, feedback: e.target.value } })} />
                <button disabled={!g.grade} onClick={() => send(`/posts/submissions/${s.id}/grade`, g)}>Save grade</button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}