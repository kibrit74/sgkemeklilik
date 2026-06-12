import { Router } from "express";
import { listFixtureCatalog } from "../services/fixtureCatalog.js";

const router = Router();

router.get("/fixtures", (req, res, next) => {
  try {
    res.json({ fixtures: listFixtureCatalog() });
  } catch (error) {
    next(error);
  }
});

export default router;
