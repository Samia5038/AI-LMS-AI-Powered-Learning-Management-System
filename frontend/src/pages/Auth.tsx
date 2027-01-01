import { useState } from "react";
import { api } from "../api";

export default function Auth({ onLogin }: { onLogin: (role: string) => void }) {
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "STUDENT" });
  const [error, setError] = useState("");
  const set = (key: string, value: string) => setForm({ ...form, [key]: value });

  async function submit() {
    setError("");
    try {
      if (isNew) await api("/auth/register", form);
      const data = await api("/auth/login", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      onLogin(data.role);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <h1>{isNew ? "Register" : "Login"}</h1>
      {isNew && <input placeholder="Name" onChange={(e) => set("name", e.target.value)} />}
      <input placeholder="Email" onChange={(e) => set("email", e.target.value)} />
      <input type="password" placeholder="Password" onChange={(e) => set("password", e.target.value)} />
      {isNew && (
        <select onChange={(e) => set("role", e.target.value)}>
          <option value="STUDENT">Student</option>
          <option value="TEACHER">Teacher</option>
        </select>
      )}
      <button onClick={submit}>{isNew ? "Register" : "Login"}</button>
      <button onClick={() => setIsNew(!isNew)}>{isNew ? "Back to Login" : "New account"}</button>
      <p>{error}</p>
    </div>
  );
}