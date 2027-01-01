import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const avg = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : 0);

router.get("/", async (req, res) => {
  const { id, role } = res.locals.user;
  const teacher = role === "TEACHER";
  const subs = await prisma.submission.findMany({
    where: teacher ? { post: { class: { teacherId: id } } } : { studentId: id },
    include: { post: true, student: { select: { name: true } } },
    orderBy: { submittedAt: "asc" },
  });
  const graded = subs.filter((s) => s.grade !== null);

  const group = (key: (s: (typeof graded)[number]) => string) => {
    const map = new Map<string, number[]>();
    for (const s of graded) map.set(key(s), [...(map.get(key(s)) ?? []), s.grade!]);
    return [...map].map(([label, g]) => ({ label, value: avg(g) }));
  };

  if (teacher) {
    res.json({
      chart: group((s) => s.post.title),
      needHelp: group((s) => s.student.name).filter((x) => x.value < 50),
    });
    return;
  }

  const grades = graded.map((s) => s.grade!);
  const half = Math.floor(grades.length / 2);
  const improvement = half ? avg(grades.slice(-half)) - avg(grades.slice(0, half)) : null;

  const onTime = subs.map((s) => !s.post.dueDate || s.submittedAt.getTime() < s.post.dueDate.getTime() + 86400000);

  res.json({
    chart: graded.map((s) => ({ label: s.post.title, value: s.grade! })),
    improvement,
    badges: [
      { name: "First Step", hint: "Submit one assignment", earned: subs.length > 0 },
      { name: "On-Time Streak", hint: "Last 3 submitted on time", earned: onTime.length >= 3 && onTime.slice(-3).every(Boolean) },
      { name: "High Scorer", hint: "Score 90 or more", earned: grades.some((g) => g >= 90) },
      { name: "Rising Star", hint: "Improve by 5 points", earned: (improvement ?? 0) >= 5 },
    ],
  });
});

export default router;