import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const findClass = (classId: number, userId: number) =>
  prisma.class.findFirst({
    where: { id: classId, OR: [{ teacherId: userId }, { students: { some: { userId } } }] },
    include: { students: { include: { user: { select: { id: true, name: true } } } } },
  });

router.get("/:classId/messages", async (req, res) => {
  const found = await findClass(Number(req.params.classId), res.locals.user.id);
  if (!found) { res.status(403).json({ error: "Not allowed" }); return; }
  res.json(await prisma.message.findMany({
    where: { classId: found.id },
    include: { user: { select: { name: true, role: true } } },
    orderBy: { createdAt: "asc" },
  }));
});

router.post("/:classId/messages", async (req, res) => {
  const userId = res.locals.user.id;
  const found = await findClass(Number(req.params.classId), userId);
  const text = String(req.body?.text ?? "").trim().slice(0, 1000);
  if (!found || !text) { res.status(400).json({ error: "Write a message first" }); return; }
  res.json(await prisma.message.create({ data: { text, classId: found.id, userId } }));
});

router.get("/:classId/attendance", async (req, res) => {
  const userId = res.locals.user.id;
  const found = await findClass(Number(req.params.classId), userId);
  if (!found) { res.status(403).json({ error: "Not allowed" }); return; }
  const teacher = found.teacherId === userId;
  const records = await prisma.attendance.findMany({
    where: { classId: found.id, ...(teacher ? {} : { studentId: userId }) },
  });
  const people = teacher ? found.students : found.students.filter((s) => s.userId === userId);
  res.json(people.map(({ user }) => {
    const mine = records.filter((r) => r.studentId === user.id);
    return {
      id: user.id, name: user.name,
      percent: mine.length ? Math.round((mine.filter((r) => r.present).length * 100) / mine.length) : null,
      today: mine.find((r) => r.date === req.query.date)?.present ?? null,
    };
  }));
});

router.post("/:classId/attendance", async (req, res) => {
  const found = await findClass(Number(req.params.classId), res.locals.user.id);
  const { studentId, date, present } = req.body ?? {};
  if (found?.teacherId !== res.locals.user.id || !found!.students.some((s) => s.userId === studentId)) {
    res.status(403).json({ error: "Not allowed" }); return;
  }
  const key = { classId_studentId_date: { classId: found!.id, studentId, date: String(date) } };
  res.json(await prisma.attendance.upsert({
    where: key,
    update: { present: Boolean(present) },
    create: { classId: found!.id, studentId, date: String(date), present: Boolean(present) },
  }));
});

export default router;