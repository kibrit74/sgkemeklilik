import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createConfiguredModelClient } from "../server/services/llmAnalysis.js";

const serverSource = readFileSync("server/index.js", "utf8");
const authSource = readFileSync("server/routes/auth.js", "utf8");
const retirementSource = readFileSync("server/routes/retirement.js", "utf8");


test("analiz endpointi model yokken mocap fallback sonucu döndürmez", () => {
  assert.doesNotMatch(retirementSource, /buildFallbackSgkAnalysis/);
  assert.doesNotMatch(retirementSource, /returning local fallback analysis/);
});

test("Google Cloud proje bilgisi varsa Vertex AI istemcisi flag olmadan seçilir", () => {
  const client = createConfiguredModelClient({
    GOOGLE_CLOUD_PROJECT: "demo-project",
    GOOGLE_ACCESS_TOKEN: "test-token",
  });

  assert.equal(client.provider, "vertex-ai");
});

test("Google OAuth akışı Gemini API için gerekli ek scope'u ister", () => {
  assert.match(authSource, /generative-language\.retriever/);
});

test("analiz endpointi model servis hatasını HTTP kaynak hatası olarak tarayıcıya fırlatmaz", () => {
  assert.doesNotMatch(retirementSource, /router\.post\("\/llm\/analyze"[\s\S]*res\.status\(502\)/);
  assert.doesNotMatch(retirementSource, /router\.post\("\/llm\/analyze"[\s\S]*res\.status\(503\)\.json/);
  assert.match(retirementSource, /sendModelUnavailable\(res\)/);
  assert.match(retirementSource, /status:\s*"model_unavailable"/);
});

test("analiz endpointi model sağlayıcı detaylarını kullanıcıya göstermez", () => {
  assert.match(retirementSource, /formatModelUnavailableMessage/);
  assert.doesNotMatch(retirementSource, /error:\s*error instanceof Error \? error\.message/);
});

test("analiz endpointi beklenen model yetki hatasında stack trace loglamaz", () => {
  assert.doesNotMatch(retirementSource, /console\.error\("Model analizi tamamlanamadı:", error\)/);
  assert.match(retirementSource, /logModelAnalysisFailure\(error\)/);
  assert.match(retirementSource, /summarizeModelAnalysisError/);
});
