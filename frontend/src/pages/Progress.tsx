import { useEffect, useState } from "react";
import { api } from "../api";

type Point = { label: string; value: number };
type Data = {
  chart: Point[]; needHelp?: Point[]; improvement?: number | null;
  badges?: { name: string; hint: string; earned: boolean }[];
};

const colors = ["#1f6f8b", "#2a9d8f", "#4a7fb5", "#5fa8a0", "#35617a"];

export default function Progress() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/insights").then(setData).catch((e) => setError(e.message)); }, []);
  if (!data) return <p>{error || "Loading..."}</p>;

  const { chart, badges, improvement, needHelp } = data;
  const average = chart.length ? Math.round(chart.reduce((a, p) => a + p.value, 0) / chart.length) : 0;
  const x = (i: number) => (chart.length === 1 ? 300 : 30 + (i * 540) / (chart.length - 1));
  const y = (v: number) => 190 - v * 1.6;
  const line = chart.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");

  return (
    <>
      <h1>{badges ? "Your progress" : "Class performance"}</h1>
      {!chart.length && <p>Graphs appear after the first grade.</p>}

      {chart.length > 0 && (
        <div className="charts">
          <div className="card center">
            <h3>{badges ? "Average grade" : "Class average"}</h3>
            <div className="ring" style={{ background: `conic-gradient(#1f6f8b ${average}%, #dcebee 0)` }}>
              <span>{average}%</span>
            </div>
            {improvement != null && (
              <p>{improvement >= 0 ? "Up" : "Down"} {Math.abs(improvement)} points from your earlier grades</p>
            )}
          </div>

          <div className="card">
            <h3>{badges ? "Grade trend" : "Average by assignment"}</h3>
            <svg viewBox="0 0 600 220" width="100%" role="img" aria-label="Grade graph">
              {[0, 50, 100].map((v) => (
                <g key={v}>
                  <line x1="30" x2="570" y1={y(v)} y2={y(v)} stroke="#dcebee" />
                  <text x="0" y={y(v) + 4} fontSize="12" fill="#587078">{v}</text>
                </g>
              ))}
              {badges && chart.length > 1 && (
                <>
                  <polygon points={`${x(0)},190 ${line} ${x(chart.length - 1)},190`} fill="#1f6f8b" opacity=".12" />
                  <polyline points={line} fill="none" stroke="#1f6f8b" strokeWidth="4" strokeLinejoin="round" />
                </>
              )}
              {chart.map((p, i) => (
                <g key={i}>
                  {!badges && <rect x={x(i) - 16} y={y(p.value)} width="32" height={p.value * 1.6} rx="6" fill={colors[i % 5]} />}
                  {badges && <circle cx={x(i)} cy={y(p.value)} r="7" fill={colors[i % 5]} />}
                  <text x={x(i)} y={y(p.value) - 12} fontSize="13" textAnchor="middle" fill="#12343f">{p.value}</text>
                  <title>{p.label}: {p.value}</title>
                </g>
              ))}
            </svg>
          </div>
        </div>
      )}

      {chart.length > 0 && (
        <div className="card">
          {chart.map((p, i) => (
            <div key={i}>
              <div className="row"><span>{p.label}</span><b>{p.value}</b></div>
              <div className="bar"><div style={{ width: `${p.value}%`, background: colors[i % 5] }} /></div>
            </div>
          ))}
        </div>
      )}

      {badges && (
        <>
          <h2>Badges</h2>
          <div className="grid">
            {badges.map((b) => (
              <div key={b.name} className={b.earned ? "medal earned" : "medal"}>
                <h3>{b.name}</h3>{b.earned ? "Earned" : b.hint}
              </div>
            ))}
          </div>
        </>
      )}

      {needHelp && (
        <>
          <h2>Students who may need help</h2>
          {!needHelp.length && <p>No student has an average below 50.</p>}
          {needHelp.map((s) => <div className="card row" key={s.label}>{s.label}<b>{s.value}</b></div>)}
        </>
      )}
    </>
  );
}