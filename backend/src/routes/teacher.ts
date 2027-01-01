import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const findClass = (classId: number, userId: number) =>
  prisma.class.findFirst({
    where: { id: classId, OR: [{ teacherId: userId }, { students: { some: { userId } } }] },
  });

router.get("/:classId/videos", async (req, res) => {
  const found = await findClass(Number(req.params.classId), res.locals.user.id);
  if (!found) { res.status(403).json({ error: "Not allowed" }); return; }
  res.json(await prisma.video.findMany({ where: { classId: found.id }, orderBy: { createdAt: "desc" } }));
});

router.post("/:classId/videos", async (req, res) => {
  const found = await findClass(Number(req.params.classId), res.locals.user.id);
  if (found?.teacherId !== res.locals.user.id) { res.status(403).json({ error: "Teachers only" }); return; }
  const title = String(req.body?.title ?? "").trim();
  const url = String(req.body?.url ?? "").trim();
  if (!title || !url.startsWith("https://")) { res.status(400).json({ error: "Title and an https link are required" }); return; }
  res.json(await prisma.video.create({ data: { title, url, classId: found!.id } }));
});

router.get("/:classId/students", async (req, res) => {
  const classId = Number(req.params.classId);
  const found = await findClass(classId, res.locals.user.id);
  if (found?.teacherId !== res.locals.user.id) { res.status(403).json({ error: "Teachers only" }); return; }
  const rows = await prisma.enrollment.findMany({
    where: { classId },
    include: { user: { include: { submissions: { where: { post: { classId } } } } } },
  });
  res.json(rows.map(({ user }) => {
    const g = user.submissions.flatMap((s) => (s.grade === null ? [] : [s.grade]));
    return {
      id: user.id, name: user.name, email: user.email, submitted: user.submissions.length,
      average: g.length ? Math.round(g.reduce((a, b) => a + b, 0) / g.length) : null,
    };
  }));
});

router.post("/:classId/students/:userId/remove", async (req, res) => {
  const classId = Number(req.params.classId);
  const found = await findClass(classId, res.locals.user.id);
  if (found?.teacherId !== res.locals.user.id) { res.status(403).json({ error: "Teachers only" }); return; }
  await prisma.enrollment.deleteMany({ where: { classId, userId: Number(req.params.userId) } });
  res.json({ ok: true });
});

export default router;