import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const findAssignment = (id: number) =>
  prisma.post.findFirst({
    where: { id, type: "ASSIGNMENT" },
    include: { class: { include: { students: true } } },
  });

router.get("/overview", async (req, res) => {
  const { id, role } = res.locals.user;
  const teacher = role === "TEACHER";
  const posts = await prisma.post.findMany({
    where: {
      type: "ASSIGNMENT",
      class: teacher ? { teacherId: id } : { students: { some: { userId: id } } },
    },
    include: {
      class: { include: { students: true } },
      submissions: teacher ? true : { where: { studentId: id } },
    },
    orderBy: { dueDate: "asc" },
  });
  res.json(posts.map((p) => ({
    id: p.id, title: p.title, dueDate: p.dueDate,
    className: p.class.name, students: p.class.students.length,
    submissions: p.submissions.map((s) => ({ grade: s.grade, submittedAt: s.submittedAt })),
  })));
});

router.get("/:id/submissions", async (req, res) => {
  const userId = res.locals.user.id;
  const post = await findAssignment(Number(req.params.id));
  const teacher = post?.class.teacherId === userId;
  if (!post || (!teacher && !post.class.students.some((s) => s.userId === userId))) {
    res.status(403).json({ error: "Not allowed" }); return;
  }
  res.json(await prisma.submission.findMany({
    where: { postId: post.id, ...(teacher ? {} : { studentId: userId }) },
    include: { student: { select: { name: true } } },
  }));
});

router.post("/:id/submissions", async (req, res) => {
  const studentId = res.locals.user.id;
  const post = await findAssignment(Number(req.params.id));
  if (!post || !post.class.students.some((s) => s.userId === studentId)) {
    res.status(403).json({ error: "Not allowed" }); return;
  }
  const content = req.body?.content;
  if (!content) { res.status(400).json({ error: "Answer is required" }); return; }

  const key = { postId_studentId: { postId: post.id, studentId } };
  const old = await prisma.submission.findUnique({ where: key });
  if (old && old.grade !== null) { res.status(400).json({ error: "Already graded" }); return; }

  res.json(await prisma.submission.upsert({
    where: key,
    update: { content, submittedAt: new Date() },
    create: { content, postId: post.id, studentId },
  }));
});

router.post("/submissions/:id/grade", async (req, res) => {
  const found = await prisma.submission.findUnique({
    where: { id: Number(req.params.id) },
    include: { post: { include: { class: true } } },
  });
  if (!found || found.post.class.teacherId !== res.locals.user.id) {
    res.status(403).json({ error: "Not allowed" }); return;
  }
  const grade = Number(req.body?.grade);
  if (!Number.isInteger(grade) || grade < 0 || grade > 100) {
    res.status(400).json({ error: "Grade must be 0 to 100" }); return;
  }
  res.json(await prisma.submission.update({
    where: { id: found.id }, data: { grade, feedback: req.body.feedback },
  }));
});

export default router;