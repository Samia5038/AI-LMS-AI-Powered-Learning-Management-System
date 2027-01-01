import { useEffect, useState } from "react";
import { api } from "../api";
import Submissions from "./Submissions";
import Files from "./Files";

type Post = { id: number; type: string; title: string; content: string; dueDate: string | null };
const empty = { type: "ANNOUNCEMENT", title: "", content: "", dueDate: "" };

export default function ClassPage({ id, teacher }: { id: number; teacher: boolean }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const load = () => api(`/classes/${id}/posts`).then(setPosts).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  async function submit() {
    setError("");
    try {
      await api(`/classes/${id}/posts`, form);
      setForm(empty);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      {teacher && (
        <>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="ANNOUNCEMENT">Announcement</option>
            <option value="ASSIGNMENT">Assignment</option>
          </select>
          <input placeholder="Title" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input placeholder="Details" value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })} />
          {form.type === "ASSIGNMENT" && (
            <input type="date" value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          )}
          <button onClick={submit}>Post</button>
        </>
      )}
      <p>{error}</p>
      {posts.map((p) => (
        <div key={p.id}>
          <h3>{p.type === "ASSIGNMENT" ? "Assignment" : "Announcement"}: {p.title}</h3>
          <p>{p.content}</p>
          {p.dueDate && <small>Due: {new Date(p.dueDate).toLocaleDateString("en-GB")}</small>}
          <Files postId={p.id} canAdd={teacher || p.type === "ASSIGNMENT"} />
          {!teacher && p.type === "ASSIGNMENT" && <Submissions postId={p.id} teacher={teacher} />}
        </div>
      ))}
    </div>
  );
}