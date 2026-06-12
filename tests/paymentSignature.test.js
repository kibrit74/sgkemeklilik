import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import { verifyWebhookSignature } from "../server/services/payment.js";

test("Shopier webhook imzasını HMAC ile doğrular", () => {
  const body = { order_id: "ORD-42", status: "success", total: "500.00" };
  const secret = "test-secret";
  const signature = createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex");

  assert.equal(verifyWebhookSignature({ body, signature, secret }), true);
  assert.equal(verifyWebhookSignature({ body, signature: "bad-signature", secret }), false);
});
