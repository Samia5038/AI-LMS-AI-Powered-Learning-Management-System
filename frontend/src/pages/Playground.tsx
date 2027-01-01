import { useState } from "react";

const questions = [
  { q: "Which key uniquely identifies a row?", o: ["Foreign key", "Primary key", "Index"], a: 1 },
  { q: "Which structure works first in, first out?", o: ["Queue", "Stack", "Tree"], a: 0 },
  { q: "What is the average lookup time in a hash table?", o: ["O(n)", "O(log n)", "O(1)"], a: 2 },
];

export default function Playground() {
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const item = questions[n];

  function pick(i: number) {
    setPicked(i);
    if (i === item.a) setScore(score + 1);

    setTimeout(() => { setPicked(null); setN((v) => v + 1); }, 1100);
  }

  return (
    <section className="w-section reveal">
      <h2>Play a 3 question challenge</h2>
      <div className="w-play">
        {item ? (
          <>
            <div className="w-progress"><i style={{ width: `${(n / questions.length) * 100}%` }} /></div>
            <h3>{item.q}</h3>
            {item.o.map((o, i) => (
              <button key={o} disabled={picked !== null}
                className={picked !== null && i === item.a ? "good" : picked === i ? "bad" : ""}
                onClick={() => pick(i)}>{o}</button>
            ))}
          </>
        ) : (
          <>
            <div className="w-party">{score === questions.length ? "🎉" : "👏"}</div>
            <h3>You scored {score}/{questions.length}</h3>
            <button onClick={() => { setN(0); setScore(0); }}>Play again</button>
          </>
        )}
      </div>
    </section>
  );
}