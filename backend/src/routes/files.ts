import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { open, unlink } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);
const upload = multer({ dest: "uploads/", limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB

const findPost = (postId: number, userId: number) =>
  prisma.post.findFirst({
    where: { id: postId, class: { OR: [{ teacherId: userId }, { students: { some: { userId } } }] } },
    include: { class: true },
  });

async function isPdf(file: string) {
  const handle = await open(file);
  const { buffer } = await handle.read(Buffer.alloc(4), 0, 4, 0);
  await handle.close();
  return buffer.toString() === "%PDF";
}

router.get("/post/:postId", async (req, res) => {
  const userId = res.locals.user.id;
  const post = await findPost(Number(req.params.postId), userId);
  if (!post) { res.status(403).json({ error: "Not allowed" }); return; }
  const teacherId = post.class.teacherId;
  res.json(await prisma.attachment.findMany({
    where: { postId: post.id, userId: { in: [teacherId, userId] } },
    select: { id: true, name: true, url: true, userId: true, user: { select: { name: true } } },
  }));
});

router.post("/post/:postId", upload.single("pdf"), async (req, res) => {
  const userId = res.locals.user.id;
  const file = req.file;
  const url = String(req.body?.url ?? "").trim();
  const fail = async (status: number, error: string) => {
    if (file) await unlink(file.path);
    res.status(status).json({ error });
  };

  const post = await findPost(Number(req.params.postId), userId);
  if (!post) return fail(403, "Not allowed");
  if (file && !(await isPdf(file.path))) return fail(400, "Only PDF files are allowed");
  if (!file && !url.startsWith("https://")) return fail(400, "Choose a PDF or paste an https link");

  if (userId !== post.class.teacherId) {
    if (post.type !== "ASSIGNMENT") return fail(403, "Students can upload to assignments only");
    const key = { postId_studentId: { postId: post.id, studentId: userId } };
    const old = await prisma.submission.findUnique({ where: key });
    if (old && old.grade !== null) return fail(400, "Already graded");
    await prisma.submission.upsert({
      where: key,
      update: { submittedAt: new Date() },
      create: { postId: post.id, studentId: userId, content: "See attachment" },
    });
  }

  await prisma.attachment.create({
    data: {
      postId: post.id, userId,
      name: file ? Buffer.from(file.originalname, "latin1").toString("utf8") : url,
      file: file?.filename ?? null,
      url: file ? null : url,
    },
  });
  res.json({ ok: true });
});

router.get("/:id/download", async (req, res) => {
  const userId = res.locals.user.id;
  const item = await prisma.attachment.findUnique({ where: { id: Number(req.params.id) } });
  const post = item && (await findPost(item.postId, userId));
  const allowed = post && (userId === post.class.teacherId || [userId, post.class.teacherId].includes(item!.userId));
  if (!allowed || !item?.file) { res.status(403).json({ error: "Not allowed" }); return; }
  res.download(item.file, item.name, { root: path.resolve("uploads") });
});

router.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(400).json({ error: err.message });
});

export default router;