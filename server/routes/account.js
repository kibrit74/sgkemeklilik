import { Router } from "express";
import { readSessionFromRequest } from "../services/userSession.js";

const router = Router();

router.get("/me", (req, res) => {
  const user = readSessionFromRequest(req);
  res.json({ user });
});

export default router;
