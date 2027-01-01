import { useEffect, useState } from "react";
import "./welcome.css";
import Playground from "./Playground";

const roles = {
  Student: [
    ["To-do list", "See deadlines and what is still missing."],
    ["AI tutor", "Ask about your course and get answers with sources."],
    ["Study coach", "Get a plan for today and focus with a timer."],
    ["Roadmap", "Follow a 4 week path built around your goal."],
  ],
  Teacher: [
    ["AI quiz", "Turn lecture notes into a quiz and publish it."],
    ["Submissions", "Grade all student work from one page."],
    ["Attendance", "Mark who is present with one click."],
    ["Materials", "Share videos, PDFs and announcements."],
  ],
};
const words = ["learn smarter", "teach easier", "track progress"];

export default function Welcome({ onStart }: { onStart: () => void }) {
  const [role, setRole] = useState<keyof typeof roles>("Student");
  const [word, setWord] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setWord((w) => (w + 1) % words.length), 2500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const watcher = new IntersectionObserver((list) =>
      list.forEach((e) => e.isIntersecting && e.target.classList.add("seen")), { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach((el) => watcher.observe(el));
    return () => watcher.disconnect();
  }, []);

  function move(e: React.MouseEvent<HTMLElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", String((e.clientX - box.left) / box.width - 0.5));
    e.currentTarget.style.setProperty("--y", String((e.clientY - box.top) / box.height - 0.5));
  }

  return (
    <div className="w">
      <header className="w-nav">
        <b>AI LMS</b>
        <button onClick={onStart}>Log in</button>
      </header>

      <section className="w-hero" onMouseMove={move}>
        <div className="w-glow" />
        <div className="w-blob one" /><div className="w-blob two" />
        <div className="w-copy">
          <h1>The classroom that helps you<span key={word}>{words[word]}</span></h1>
          <p>Classes, assignments, grading and AI tools in one calm workspace.</p>
          <button className="w-cta" onClick={onStart}>Get started</button>
        </div>
        <div className="w-stage" aria-hidden="true">
          <div className="w-float a"><small>Assignment</small><b>Sorting and hashing</b><i style={{ width: "70%" }} /></div>
          <div className="w-float b"><small>AI tutor</small><b>What is a hash collision?</b></div>
          <div className="w-float c"><small>Badge earned</small><b>★ On-Time Streak</b></div>
        </div>
      </section>

      <div className="w-marquee" aria-hidden="true">
        <div>{"✦ AI quizzes ✦ Course chatbot ✦ Study coach ✦ Learning roadmap ✦ Badges ✦ Attendance ✦ Progress graphs ".repeat(2)}</div>
      </div>

      <section className="w-section reveal">
        <h2>Made for both sides of the class</h2>
        <div className="w-switch">
          {(Object.keys(roles) as (keyof typeof roles)[]).map((r) => (
            <button key={r} className={r === role ? "on" : ""} onClick={() => setRole(r)}>{r}</button>
          ))}
        </div>
        <div className="w-grid" key={role}>
          {roles[role].map(([title, text], i) => (
            <div className="w-tile" key={title} style={{ animationDelay: `${i * 90}ms` }}>
              <h3>{title}</h3><p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <Playground />

      <section className="w-end reveal">
        <h2>Start your first class today</h2>
        <button className="w-cta" onClick={onStart}>Create account</button>
      </section>
    </div>
  );
}