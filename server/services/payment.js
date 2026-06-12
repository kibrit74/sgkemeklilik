import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyWebhookSignature({ body, signature, secret }) {
  if (!secret) {
    console.warn("WARNING: SHOPIER_SECRET is not defined. Webhook signature validation disabled/failing by default for security.");
    return false;
  }

  if (!signature) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const signatureBuffer = Buffer.from(signature, "hex");

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, signatureBuffer);
}

export function createPaymentSession({ orderId, email, serviceType, amount }) {
  return {
    orderId,
    email,
    serviceType,
    amount,
    status: "paid",
    token: `session_${orderId}_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
}
