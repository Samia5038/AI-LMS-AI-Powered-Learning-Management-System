import { Router } from "express";
import multer from "multer";
import { readFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);
const upload = multer({ dest: "uploads/", limits: { fileSize: 2 * 1024 * 1024 } }); // 2 MB

const fields = { name: true, email: true, role: true, photo: true, phone: true, studentNo: true, department: true, bio: true };
const me = (id: number) => prisma.user.findUniqueOrThrow({ where: { id }, select: fields });

router.get("/", async (req, res) => { res.json(await me(res.locals.user.id)); });

router.post("/", async (req, res) => {
  const { name, phone, studentNo, department, bio } = req.body ?? {};
  const clean = (v: unknown) => String(v ?? "").trim().slice(0, 300);
  if (!clean(name)) { res.status(400).json({ error: "Name is required" }); return; }
  await prisma.user.update({
    where: { id: res.locals.user.id },
    data: { name: clean(name), phone: clean(phone), studentNo: clean(studentNo), department: clean(department), bio: clean(bio) },
  });
  res.json(await me(res.locals.user.id));
});

router.post("/photo", upload.single("photo"), async (req, res) => {
  if (!req.file) { res.status(400).json({ error: "Choose a photo" }); return; }
  const start = (await readFile(req.file.path)).subarray(0, 4).toString("hex");
  const ext = start.startsWith("ffd8ff") ? ".jpg" : start === "89504e47" ? ".png" : null;
  if (!ext) {
    await unlink(req.file.path);
    res.status(400).json({ error: "Only JPG or PNG photos" }); return;
  }
  await rename(req.file.path, req.file.path + ext);
  await prisma.user.update({ where: { id: res.locals.user.id }, data: { photo: req.file.filename + ext } });
  res.json({ ok: true });
});

router.get("/photo", async (req, res) => {
  const { photo } = await me(res.locals.user.id);
  if (!photo) { res.status(404).json({ error: "No photo" }); return; }
  res.sendFile(photo, { root: path.resolve("uploads") });
});

export default router;