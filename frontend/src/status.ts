export type Task = {
  id: number; title: string; dueDate: string | null; className: string; students: number;
  submissions: { grade: number | null; submittedAt: string }[];
};

export function deadline(due: string) {
  const d = new Date(due);
  d.setHours(23, 59, 59);
  return d;
}

export function dueLabel(due: string | null) {
  if (!due) return "No due date";
  const days = Math.floor((deadline(due).getTime() - Date.now()) / 86400000);
  if (days < 0) return "Deadline passed";
  return days === 0 ? "Due today" : `Due in ${days} day${days > 1 ? "s" : ""}`;
}

export function statusOf(t: Task): [label: string, style: string] {
  const s = t.submissions[0];
  if (s && s.grade !== null) return [`Graded ${s.grade}/100`, "done"];
  if (s) {
    const late = t.dueDate && new Date(s.submittedAt) > deadline(t.dueDate);
    return late ? ["Submitted late", "late"] : ["Submitted", "done"];
  }
  if (t.dueDate && Date.now() > deadline(t.dueDate).getTime()) return ["Missing", "late"];
  return [dueLabel(t.dueDate), "soon"];
}