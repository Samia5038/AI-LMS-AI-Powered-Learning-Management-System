import { useEffect, useState } from "react";
import Inbox from "./pages/Inbox";
import Tutor from "./pages/Tutor";
import Roadmap from "./pages/Roadmap";
import TopBar, { pressEnter } from "./TopBar";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Progress from "./pages/Progress";
import Quiz from "./pages/Quiz";
import Coach from "./pages/Coach";
import Profile from "./pages/Profile";
import Welcome from "./pages/Welcome";
import "./extra.css";
import "./theme.css";

const tabs = ["Classes", "Progress", "AI quiz", "AI tutor"];

export default function App() {
  const [role, setRole] = useState(sessionStorage.getItem("role"));
  const [tab, setTab] = useState(tabs[0]);
  useEffect(() => {
    window.addEventListener("keydown", pressEnter);
    return () => window.removeEventListener("keydown", pressEnter);
  }, []);
  const [started, setStarted] = useState(false);

  if (!role) {
    if (!started) return <Welcome onStart={() => setStarted(true)} />;
    return (
      <div className="auth-page">
        <div className="auth">
          <button className="plain" onClick={() => setStarted(false)}>Back</button>
          <Auth onLogin={setRole} />
        </div>
      </div>
    );
  }

  return (
    <div className={`shell ${role === "TEACHER" ? "teacher" : "student"}`}>
      <aside className="side">
        <h2>AI LMS</h2>
        <div className="role">{role === "TEACHER" ? "👩‍🏫 Teacher panel" : "🎓 Student panel"}</div>
        {(role === "TEACHER" ? [...tabs, "Student submissions"] : [...tabs, "Study coach", "Roadmap"]).map((t) => (
          <button key={t} className={t === tab ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
        <button className="logout" onClick={() => { sessionStorage.clear(); setRole(null); setTab(tabs[0]); }}>Log out</button>
      </aside>
      <main>
        <TopBar tab={tab} onProfile={() => setTab("Profile")} />
        <div className="banner">
          <b>{role === "TEACHER" ? "Teacher account" : "Student account"}</b>
          <span>{role === "TEACHER" ? "Create classes, share materials and grade work." : "Join classes, submit work and track your progress."}</span>
        </div>
        {tab === "Classes" && <Dashboard role={role} />}
        {tab === "Progress" && <Progress />}
        {tab === "AI quiz" && <Quiz teacher={role === "TEACHER"} />}
        {tab === "Study coach" && <Coach />}
        {tab === "Profile" && <Profile />}
        {tab === "AI tutor" && <Tutor teacher={role === "TEACHER"} />}
        {tab === "Roadmap" && <Roadmap />}
        {tab === "Student submissions" && <Inbox />}
      </main>
    </div>
  );
}