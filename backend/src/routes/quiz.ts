import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

type Question = { question: string; options: string[]; answer: number; explanation: string };

router.get("/", async (req, res) => {
  const { id, role } = res.locals.user;
  const teacher = role === "TEACHER";
  const quizzes = await prisma.quiz.findMany({
    where: { class: teacher ? { teacherId: id } : { students: { some: { userId: id } } } },
    include: {
      class: true,
      attempts: { where: teacher ? {} : { studentId: id }, include: { student: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json(quizzes.map((q) => {
    const questions = q.questions as unknown as Question[];
    const showAnswers = teacher || q.attempts.length > 0;
    return {
      id: q.id, title: q.title, className: q.class.name,
      questions: showAnswers ? questions : questions.map(({ question, options }) => ({ question, options })),
      attempts: q.attempts.map((a) => ({ name: a.student.name, score: a.score })),
    };
  }));
});

router.post("/", async (req, res) => {
  const { classId, title, questions } = req.body ?? {};
  const found = await prisma.class.findFirst({ where: { id: Number(classId), teacherId: res.locals.user.id } });
  if (!found) { res.status(403).json({ error: "Teachers only: choose your class" }); return; }
  if (!title || !Array.isArray(questions) || !questions.length) {
    res.status(400).json({ error: "Title and questions are required" }); return;
  }
  res.json(await prisma.quiz.create({ data: { title, questions, classId: found.id } }));
});

router.post("/:id/attempt", async (req, res) => {
  const studentId = res.locals.user.id;
  const quiz = await prisma.quiz.findFirst({
    where: { id: Number(req.params.id), class: { students: { some: { userId: studentId } } } },
  });
  if (!quiz) { res.status(403).json({ error: "Not allowed" }); return; }

  const key = { quizId_studentId: { quizId: quiz.id, studentId } };
  if (await prisma.attempt.findUnique({ where: key })) {
    res.status(400).json({ error: "You already attempted this quiz" }); return;
  }
  const answers: number[] = req.body?.answers ?? [];
  const questions = quiz.questions as unknown as Question[];
  const score = questions.filter((q, i) => answers[i] === q.answer).length; // checked on the server
  res.json(await prisma.attempt.create({ data: { quizId: quiz.id, studentId, score } }));
});

export default router;