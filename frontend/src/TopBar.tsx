import { useEffect, useState } from "react";
import { API_URL, api } from "./api";

export function pressEnter(e: KeyboardEvent) {
  const input = e.target;
  if (e.key !== "Enter" || !(input instanceof HTMLInputElement) || input.placeholder.startsWith("Search")) return;
  const box = input.closest(".auth, .card, .row, main");
  const next = [...(box?.querySelectorAll<HTMLButtonElement>("button:not(.plain):not(.chip)") ?? [])]
    .find((b) => input.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  next?.click();
}

export default function TopBar({ tab, onProfile }: { tab: string; onProfile: () => void }) {
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");

  useEffect(() => {
    api("/profile").then(async (me) => {
      setName(me.name);
      if (!me.photo) return;
      const res = await fetch(`${API_URL}/profile/photo`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) setPhoto(URL.createObjectURL(await res.blob()));
    }).catch(() => {});
  }, [tab]);

  return (
    <div style={{ display: "flex", justifyContent: "flex-end" }}>
      <button className="chip" onClick={onProfile} style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {photo
          ? <img src={photo} alt="" width={36} height={36} style={{ borderRadius: "50%", objectFit: "cover" }} />
          : <b>{name[0]}</b>}
        {name}
      </button>
    </div>
  );
}