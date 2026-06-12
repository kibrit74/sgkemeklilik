import { Router } from "express";
import { verifyWebhookSignature, createPaymentSession } from "../services/payment.js";
import { sessions } from "../lib/state.js";

const router = Router();

router.post("/payment/webhook", (req, res, next) => {
  try {
    const signature = req.get("x-shopier-signature") || req.body.signature;
    const isValid = verifyWebhookSignature({
      body: req.body,
      signature,
      secret: process.env.SHOPIER_SECRET,
    });

    if (!isValid) {
      res.status(401).json({ error: "Ödeme imzası doğrulanamadı." });
      return;
    }

    const session = createPaymentSession({
      orderId: req.body.order_id || `ORD-${Date.now()}`,
      email: req.body.email || "",
      serviceType: req.body.service_type || "ENGELLİ EMEKLİLİK ANALİZİ",
      amount: req.body.total || "500.00",
    });

    sessions.set(session.token, session);
    res.json({ ok: true, uploadToken: session.token });
  } catch (error) {
    next(error);
  }
});

export default router;
