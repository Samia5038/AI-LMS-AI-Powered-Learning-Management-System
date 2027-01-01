import { useEffect, useState } from "react";
import { API_URL } from "../api";

type Item = { id: number; name: string; url: string | null; user: { name: string } };

const request = async (path: string, body?: FormData) => {
  const res = await fetch(`${API_URL}/files${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    body,
  });
  if (!res.ok) throw new Error((await res.json()).error);
  return res;
};

export default function Files({ postId, canAdd }: { postId: number; canAdd: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  const load = async () => setItems(await (await request(`/post/${postId}`)).json());
  useEffect(() => { load().catch((e) => setMessage(e.message)); }, [postId]);

  async function add(form: HTMLDivElement) {
    const body = new FormData();
    if (file) body.append("pdf", file);
    else body.append("url", url);
    setMessage("Uploading...");
    try {
      await request(`/post/${postId}`, body);
      setUrl(""); setFile(null);
      form.querySelector<HTMLInputElement>("input[type=file]")!.value = "";
      await load();
      setMessage("Added");
    } catch (e) { setMessage((e as Error).message); }
  }

  async function download(item: Item) {
    try {
      const blob = await (await request(`/${item.id}/download`)).blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = item.name;
      link.click();
    } catch (e) { setMessage((e as Error).message); }
  }

  return (
    <div>
      {items.map((item) => (
        <p key={item.id}>
          <b>{item.user.name}:</b>{" "}
          {item.url
            ? <a href={item.url} target="_blank" rel="noreferrer">{item.url}</a>
            : <button className="chip" onClick={() => download(item)}>{item.name}</button>}
        </p>
      ))}
      {canAdd && (
        <div>
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <input placeholder="or paste an https link" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button disabled={!file && !url} onClick={(e) => add(e.currentTarget.parentElement as HTMLDivElement)}>Attach</button>
        </div>
      )}
      <p>{message}</p>
    </div>
  );
}