import { useState } from "react";
import ClassPage from "./ClassPage";
import ClassExtras from "./ClassExtras";
import Community from "./Community";

export const sectionsFor = (teacher: boolean) =>
  ["Stream", "Videos", "Attendance", "Discussion", ...(teacher ? ["Students"] : [])];

export default function ClassView({ id, teacher, start }: { id: number; teacher: boolean; start: string }) {
  const [section, setSection] = useState(start);

  return (
    <>
      <nav>
        {sectionsFor(teacher).map((s) => (
          <button key={s} className={s === section ? "" : "chip"} onClick={() => setSection(s)}>{s}</button>
        ))}
      </nav>
      {section === "Stream" && <ClassPage id={id} teacher={teacher} />}
      {(section === "Videos" || section === "Students") && <ClassExtras id={id} teacher={teacher} show={section} />}
      {(section === "Attendance" || section === "Discussion") && <Community id={id} teacher={teacher} show={section} />}
    </>
  );
}