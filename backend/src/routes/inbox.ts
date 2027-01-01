import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { id, role } = res.locals.user;
  if (role !== "TEACHER") { res.status(403).json({ error: "Teachers only" }); return; }
  const subs = await prisma.submission.findMany({
    where: { post: { class: { teacherId: id } } },
    include: {
      student: { select: { name: true, studentNo: true } },
      post: { include: { class: true, attachments: true } },
    },
    orderBy: { submittedAt: "desc" },
  });
  res.json(subs.map((s) => ({
    id: s.id, content: s.content, grade: s.grade, feedback: s.feedback, submittedAt: s.submittedAt,
    student: s.student.name, studentNo: s.student.studentNo,
    assignment: s.post.title, className: s.post.class.name,
    files: s.post.attachments.filter((a) => a.userId === s.studentId).map((a) => ({ id: a.id, name: a.name, url: a.url })),
  })));
});

export default router;