import { Router } from "express";
import {
  createApplicationCaseRecord,
  listApplicationCasesForOwner,
  persistApplicationCase,
  updateApplicationCaseRecord,
} from "../services/applicationStore.js";
import { readSessionFromRequest } from "../services/userSession.js";

const router = Router();

router.get("/applications", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    if (!user) {
      res.status(401).json({ error: "Başvuru takibi için Google ile giriş yapmalısınız." });
      return;
    }

    const applications = await listApplicationCasesForOwner(user.email, { dataApiJwt: user.dataApiJwt });
    res.json({ ok: true, applications: applications.map(toPublicApplicationCase) });
  } catch (error) {
    next(error);
  }
});

router.post("/applications", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    if (!user) {
      res.status(401).json({ error: "Başvuru takip kartı oluşturmak için Google ile giriş yapmalısınız." });
      return;
    }

    const applicationType = String(req.body.applicationType || "").trim();
    if (!applicationType) {
      res.status(400).json({ error: "Başvuru türü seçilmelidir." });
      return;
    }

    const record = createApplicationCaseRecord({
      ownerEmail: user.email,
      applicationType,
      officialReference: req.body.officialReference,
      barcode: req.body.barcode,
      submittedAt: req.body.submittedAt,
      status: req.body.status,
      note: req.body.note,
      documentSummary: req.body.documentSummary,
    });

    await persistApplicationCase(record, { dataApiJwt: user.dataApiJwt });
    res.status(201).json({ ok: true, application: toPublicApplicationCase(record) });
  } catch (error) {
    next(error);
  }
});

router.patch("/applications/:id", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    if (!user) {
      res.status(401).json({ error: "Başvuru takip kartını güncellemek için Google ile giriş yapmalısınız." });
      return;
    }

    const application = await updateApplicationCaseRecord({
      id: req.params.id,
      ownerEmail: user.email,
      dataApiJwt: user.dataApiJwt,
      updates: pickApplicationUpdates(req.body),
    });

    if (!application) {
      res.status(404).json({ error: "Başvuru takip kartı bulunamadı." });
      return;
    }

    res.json({ ok: true, application: toPublicApplicationCase(application) });
  } catch (error) {
    next(error);
  }
});

function toPublicApplicationCase(application) {
  return {
    id: application.id,
    applicationType: application.applicationType,
    officialReference: application.officialReference,
    barcode: application.barcode,
    submittedAt: application.submittedAt,
    status: application.status,
    note: application.note,
    documentSummary: application.documentSummary,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}

export default router;

function pickApplicationUpdates(body) {
  const updates = {};
  for (const key of ["officialReference", "barcode", "submittedAt", "status", "note", "documentSummary"]) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      updates[key] = body[key];
    }
  }
  return updates;
}
