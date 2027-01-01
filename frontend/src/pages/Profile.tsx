import { useEffect, useState } from "react";
import { API_URL, api } from "../api";

type Info = { name: string; email: string; role: string; photo: string | null; phone: string | null; studentNo: string | null; department: string | null; bio: string | null };

const auth = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

export default function Profile() {
  const [info, setInfo] = useState<Info | null>(null);
  const [photo, setPhoto] = useState("");
  const [message, setMessage] = useState("");

  async function loadPhoto() {
    const res = await fetch(`${API_URL}/profile/photo`, { headers: auth() });
    if (res.ok) setPhoto(URL.createObjectURL(await res.blob()));
  }
  useEffect(() => {
    api("/profile").then((d: Info) => { setInfo(d); if (d.photo) loadPhoto(); }).catch((e) => setMessage(e.message));
  }, []);

  if (!info) return <p>{message || "Loading..."}</p>;
  const set = (key: keyof Info, value: string) => setInfo({ ...info, [key]: value });
  const student = info.role === "STUDENT";

  async function save() {
    try { setInfo(await api("/profile", info!)); setMessage("Profile saved"); }
    catch (e) { setMessage((e as Error).message); }
  }

  async function uploadPhoto(file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append("photo", file);
    const res = await fetch(`${API_URL}/profile/photo`, { method: "POST", headers: auth(), body });
    if (res.ok) { await loadPhoto(); setMessage("Photo updated"); }
    else setMessage("Upload failed. Use a JPG or PNG under 2 MB.");
  }

  return (
    <>
      <h1>My profile</h1>
      <div className="card center">
        {photo
          ? <img src={photo} alt="Profile" width={130} height={130} style={{ borderRadius: "50%", objectFit: "cover" }} />
          : <div className="ring" style={{ background: "var(--mark)" }}><span>{info.name[0]}</span></div>}
        <h3>{info.name}</h3>
        <p>{student ? "Student" : "Teacher"}, {info.email}</p>
        <input type="file" accept="image/png,image/jpeg" onChange={(e) => uploadPhoto(e.target.files?.[0])} />
      </div>

      <div className="card">
        <label>Full name<input value={info.name} onChange={(e) => set("name", e.target.value)} /></label>
        <label>{student ? "Student ID" : "Employee ID"}<input value={info.studentNo ?? ""} onChange={(e) => set("studentNo", e.target.value)} /></label>
        <label>Department<input value={info.department ?? ""} onChange={(e) => set("department", e.target.value)} /></label>
        <label>Phone<input value={info.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></label>
        <label>About me<textarea rows={3} value={info.bio ?? ""} onChange={(e) => set("bio", e.target.value)} /></label>
        <button onClick={save}>Save profile</button>
        <p>{message}</p>
      </div>
    </>
  );
}