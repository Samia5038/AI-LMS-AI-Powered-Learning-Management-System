import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  try {
    res.locals.user = jwt.verify(token!, process.env.JWT_SECRET!);
    next(); // thik ache, porer kaje jao
  } catch {
    res.status(401).json({ error: "Please log in first" });
  }
}