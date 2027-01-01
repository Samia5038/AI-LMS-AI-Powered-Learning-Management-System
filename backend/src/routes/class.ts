import { Router } from "express";
import { randomBytes } from "node:crypto";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth); // nicher shob kaje login lagbe

router.post("/", async (req, res) => {
  const { id, role } = res.locals.user;
  const name = req.body?.name;
  if (role !== "TEACHER") { res.status(403).json({ error: "Teachers only" }); return; }
  if (!name) { res.status(400).json({ error: "Class name is required" }); return; }

  const code = randomBytes(4).toString("hex");
  res.status(201).json(await prisma.class.create({ data: { name, code, teacherId: id } }));
});

router.post("/join", async (req, res) => {
  const { id, role } = res.locals.user;
  if (role !== "STUDENT") { res.status(403).json({ error: "Students only" }); return; }

  const found = await prisma.class.findUnique({ where: { code: String(req.body?.code) } });
  if (!found) { res.status(404).json({ error: "Invalid class code" }); return; }

  await prisma.enrollment.upsert({
    where: { userId_classId: { userId: id, classId: found.id } },
    update: {},
    create: { userId: id, classId: found.id },
  });
  res.json({ joined: found.name });
});

router.get("/", async (req, res) => {
  const { id } = res.locals.user;
  res.json(await prisma.class.findMany({
    where: { OR: [{ teacherId: id }, { students: { some: { userId: id } } }] },
  }));
});

const findMyClass = (classId: number, userId: number) =>
  prisma.class.findFirst({
    where: { id: classId, OR: [{ teacherId: userId }, { students: { some: { userId } } }] },
  });

router.get("/:id/posts", async (req, res) => {
  const found = await findMyClass(Number(req.params.id), res.locals.user.id);
  if (!found) { res.status(403).json({ error: "You are not in this class" }); return; }
  res.json(await prisma.post.findMany({ where: { classId: found.id }, orderBy: { createdAt: "desc" } }));
});

router.post("/:id/posts", async (req, res) => {
  const found = await findMyClass(Number(req.params.id), res.locals.user.id);
  if (!found || found.teacherId !== res.locals.user.id) {
    res.status(403).json({ error: "Only the class teacher can post" }); return;
  }
  const { type, title, content, dueDate } = req.body ?? {};
  if (!title || !content) { res.status(400).json({ error: "Title and details are required" }); return; }

  res.status(201).json(await prisma.post.create({
    data: {
      type: type === "ASSIGNMENT" ? "ASSIGNMENT" : "ANNOUNCEMENT",
      title, content, classId: found.id,
      dueDate: type === "ASSIGNMENT" && dueDate ? new Date(dueDate) : null,
    },
  }));
});

export default router;