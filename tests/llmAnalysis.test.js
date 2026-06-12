import test from "node:test";
import assert from "node:assert/strict";

import {
  buildSgkAnalysisPrompt,
  buildVertexGenerateContentUrl,
  createConfiguredModelClient,
  enrichProfileFromDocumentSummary,
  runSgkAnalysis,
} from "../server/services/llmAnalysis.js";
import { renderAnalysisMarkdown } from "../server/services/reportStore.js";

test("SGK analiz promptu profil, belge özeti ve kesin uyarı içerir", () => {
  const prompt = buildSgkAnalysisPrompt({
    analysisDate: "2026-05-31",
    serviceType: "Engelli emeklilik analizi",
    insuranceStartDate: "2010-01-15",
    insuranceType: "4A",
    premiumDays: 3900,
    disabilityLevel: "%50 - %59",
    documentSummary: "Sağlık kurulu raporunda KOAH yazıyor.",
    question: "Başvurabilir miyim?",
  });

  assert.match(prompt, /Engelli emeklilik analizi/);
  assert.match(prompt, /2010-01-15/);
  assert.match(prompt, /3900/);
  assert.match(prompt, /KOAH/);
  assert.match(prompt, /Analiz tarihi: 31\.05\.2026 \(2026-05-31, Europe\/Istanbul\)/);
  assert.match(prompt, /eski tarihleri bugünün tarihi yerine kullanma/i);
  assert.match(prompt, /hukuki danışmanlık değildir/);
});

test("model istemcisi kategori ve cevap aşamaları için model override destekler", () => {
  const client = createConfiguredModelClient(
    {
      GOOGLE_API_KEY: "google-api-key",
      GEMINI_MODEL: "gemini-pro",
    },
    { modelName: "gemini-flash" },
  );

  assert.equal(client.provider, "gemini-api");
  assert.equal(client.name, "gemini-flash");
});

test("SGK analiz promptu servis türüne göre üretilen mevzuat bağlamını kullanır", () => {
  const prompt = buildSgkAnalysisPrompt({
    serviceType: "Eksik prim tamamlama planı",
    documentSummary: "Hizmet dökümünde 3200 prim günü var.",
    question: "Eksik primi nasıl tamamlarım?",
  });

  assert.match(prompt, /Eksik prim tamamlama planı/);
  assert.match(prompt, /5510.*md\. 41/s);
  assert.match(prompt, /Askerlik Borçlanması/);
  assert.match(prompt, /Doğum Borçlanması/);
});

test("SGK analiz promptu belge ozetinden prim ve rapor oranini profil alanlarina tasir", () => {
  const prompt = buildSgkAnalysisPrompt({
    serviceType: "SGK red itiraz ön analizi",
    documentSummary:
      "Yüklenen belgeler:\nTest belgesi: SGK ret kararına itiraz dilekçesi. Ekte %52 sürekli rapor ve 3900 prim günüyle yeniden değerlendirme talep edilmiştir.",
  });

  assert.match(prompt, /Prim gün sayısı: 3900/);
  assert.match(prompt, /Engellilik derecesi \/ rapor oranı: %52/);
  assert.match(prompt, /Belge özeti doluysa belgeyi okunamadı veya geçersiz format sayma/i);
});

test("SGK analiz promptu alakasiz belgeyi emeklilik verisi gibi kabul etmez", () => {
  const prompt = buildSgkAnalysisPrompt({
    serviceType: "Normal emeklilik hesaplama",
    documentSummary:
      "Yüklenen belge: sigorta-policesi.pdf (application/pdf, 320 KB). Çıkarılan metin özeti: Özel konut sigorta poliçesi. Poliçe başlangıç tarihi 15.01.2010, poliçe primi 3900 TL, kapsam 4A teminat paketi.",
    analysisDate: "2026-05-31",
  });

  assert.match(prompt, /Belge uygunluk kontrolü/i);
  assert.match(prompt, /sigorta poliçesi/i);
  assert.match(prompt, /doğrudan SGK verisi kabul etme/i);
  assert.match(prompt, /Sigorta başlangıcı: Belirtilmedi/);
  assert.match(prompt, /Prim gün sayısı: Belirtilmedi/);
  assert.match(prompt, /Sigorta kapsamı: Belirtilmedi/);
});

test("SGK analiz promptu guncel saglik kurulu rapor oranini eski form degerine tercih eder", () => {
  const prompt = buildSgkAnalysisPrompt({
    serviceType: "Engelli emeklilik analizi",
    disabilityLevel: "%52",
    documentSummary:
      "Yuklenen belgeler:\n" +
      "Test belgesi: SGK ret kararina itiraz dilekcesi. Eski basvuruda %52 surekli rapor sunulmustur.\n" +
      "Test belgesi: Eriskin Engelli Saglik Kurulu Raporu. Guncel rapor orani %69, surekli.",
  });

  assert.match(prompt, /Engellilik derecesi \/ rapor oranı: %69/);
  assert.doesNotMatch(prompt, /Engellilik derecesi \/ rapor oranı: %52/);
});

test("SGK analiz promptu dilekce ve yazisma taslagi uretim kurallarini tasir", () => {
  const prompt = buildSgkAnalysisPrompt({
    serviceType: "SGK red itiraz ön analizi",
    question: "Ret kararına göre itiraz dilekçesi hazırla.",
  });

  assert.match(prompt, /## Dilekçe Taslağı/);
  assert.match(prompt, /sahte barkod, QR kod, resmi logo/i);
  assert.match(prompt, /\[\.\.\.\]/);
});

test("kayitli rapor kullanilan bilgiler alaninda guncel belge oranini gosterir", () => {
  const profile = enrichProfileFromDocumentSummary({
    serviceType: "Engelli emeklilik analizi",
    disabilityLevel: "%52",
    documentSummary:
      "Yuklenen belgeler:\n" +
      "Test belgesi: SGK ret kararina itiraz dilekcesi. Eski basvuruda %52 surekli rapor sunulmustur.\n" +
      "Test belgesi: Eriskin Engelli Saglik Kurulu Raporu. Guncel rapor orani %69, surekli.",
  });
  const report = renderAnalysisMarkdown({
    profile,
    result: {
      summary: "## On degerlendirme\n- Guncel rapor orani dikkate alindi.",
      status: "ARAŞTIRILMALI",
      calculationRows: [],
      risks: [],
      nextSteps: [],
      sources: [],
    },
  });

  assert.match(report, /Rapor oranı \/ derece: %69/);
  assert.doesNotMatch(report, /Rapor oranı \/ derece: %52/);
});

test("normal emeklilik analiz promptu hesaplama satirlari ister", () => {
  const prompt = buildSgkAnalysisPrompt({
    analysisDate: "2026-05-31",
    serviceType: "Normal emeklilik hesaplama",
    gender: "Erkek",
    birthDate: "1980-01-01",
    insuranceStartDate: "1998-01-01",
    insuranceType: "4A",
    premiumDays: 5900,
    armyDays: 540,
    priorArmy: true,
    birthDays: 0,
  });

  assert.match(prompt, /Normal emeklilik hesaplama/);
  assert.match(prompt, /Cinsiyet: Erkek/);
  assert.match(prompt, /Doğum tarihi: 1980-01-01/);
  assert.match(prompt, /Askerlik borçlanması: 540 gün/);
  assert.match(prompt, /Askerlik sigorta başlangıcından önce mi: Evet/);
  assert.match(prompt, /Doğum borçlanması: 0 gün/);
  assert.match(prompt, /borçlanma/i);
  assert.match(prompt, /calculationRows/);
  assert.match(prompt, /başlık ve satır satır/i);
});

test("normal emeklilik analiz sonucu sadece modelin hesaplama satirlarini kullanir", async () => {
  const fakeClient = {
    name: "test-llm",
    async generate(prompt) {
      assert.match(prompt, /Normal emeklilik hesaplama/);
      return JSON.stringify({
        summary: "Normal emeklilik için şartlar model tarafından hesaplandı.",
        status: "BAŞVURULUR",
        calculationRows: [
          {
            label: "Model hesap sonucu",
            value: "Başvurulabilir",
            note: "Model, verilen başlangıç ve prim bilgilerine göre üretti.",
          },
        ],
        risks: [],
        nextSteps: [],
        sources: ["5510 md. 28"],
      });
    },
  };

  const result = await runSgkAnalysis({
    profile: {
      analysisDate: "2026-05-31",
      serviceType: "Normal emeklilik hesaplama",
      gender: "Erkek",
      birthDate: "1980-01-01",
      insuranceStartDate: "1998-01-01",
      insuranceType: "4A",
      premiumDays: 5900,
    },
    modelClient: fakeClient,
  });

  assert.deepEqual(result.calculationRows, [
    {
      label: "Model hesap sonucu",
      value: "Başvurulabilir",
      note: "Model, verilen başlangıç ve prim bilgilerine göre üretti.",
    },
  ]);
  assert.ok(!result.calculationRows.some((row) => row.label === "Normal emeklilik prim şartı"));
  assert.match(result.summary, /## Ön değerlendirme/);
});

test("SGK analizi okunmus belge ozetini gecersiz format diye raporlamaz", async () => {
  const fakeClient = {
    name: "test-llm",
    async generate() {
      return JSON.stringify({
        summary:
          "Yüklediğiniz belgeler (dilekçe ve ret kararı) okunamamış/geçersiz formatta olup; sigorta başlangıç tarihiniz eksiktir.",
        status: "ARAŞTIRILMALI",
        risks: ["Yüklenen belgelerin PDF metinleri bozuk/okunamaz durumda."],
        nextSteps: ["Belgeleri tekrar yükleyin."],
        sources: ["5510 md. 28"],
      });
    },
  };

  const result = await runSgkAnalysis({
    profile: {
      serviceType: "SGK red itiraz ön analizi",
      documentSummary:
        "Yüklenen belgeler:\nTest belgesi: SGK ret kararına itiraz dilekçesi. Ekte %52 sürekli rapor ve 3900 prim günüyle yeniden değerlendirme talep edilmiştir.\nTest belgesi: SGK engelli emekliliği red kararı. Ret gerekçesi prim ödeme gün sayısının eksik olması.",
    },
    modelClient: fakeClient,
  });

  assert.match(result.summary, /belge özetleri okunmuştur/i);
  assert.doesNotMatch(result.summary, /okunamamış|geçersiz format/i);
  assert.ok(result.risks.every((risk) => !/bozuk|okunamaz/i.test(risk)));
});

test("SGK analizini LLM istemcisi üzerinden üretir ve JSON sonucu ayrıştırır", async () => {
  const fakeClient = {
    name: "test-llm",
    async generate(prompt) {
      assert.match(prompt, /Başvurabilir miyim/);
      assert.match(prompt, /Analiz tarihi: 31\.05\.2026/);
      return JSON.stringify({
        summary: "Ön değerlendirmeye göre başvuru araştırılmalı.",
        status: "ARAŞTIRILMALI",
        risks: ["Rapor tarihi kontrol edilmeli."],
        nextSteps: ["SGK hizmet dökümünü güncelleyin."],
        sources: ["5510 md. 28"],
      });
    },
  };

  const result = await runSgkAnalysis({
    profile: {
      analysisDate: "2026-05-31",
      serviceType: "Engelli emeklilik analizi",
      question: "Başvurabilir miyim?",
    },
    modelClient: fakeClient,
  });

  assert.equal(result.model, "test-llm");
  assert.equal(result.status, "ARAŞTIRILMALI");
  assert.equal(result.sources[0], "5510 md. 28");
  assert.ok(result.sources.some((source) => source.includes("2025/4")));
});

test("Vertex AI Gemini istemcisi global generateContent endpointini kullanır", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [{ text: "{\"summary\":\"ok\"}" }],
              },
            },
          ],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_GENAI_USE_VERTEXAI: "true",
      GOOGLE_PROJECT_ID: "project-c08e386b-c884-4d10-bc9",
      GOOGLE_LOCATION: "global",
      GEMINI_MODEL_NAME: "gemini-3-pro-preview",
      GOOGLE_ACCESS_TOKEN: "test-token",
    });

    assert.equal(client.provider, "vertex-ai");
    assert.equal(client.name, "gemini-3-pro-preview");

    const raw = await client.generate("Merhaba");
    assert.equal(raw, "{\"summary\":\"ok\"}");
    assert.equal(
      calls[0].url,
      "https://aiplatform.googleapis.com/v1/projects/project-c08e386b-c884-4d10-bc9/locations/global/publishers/google/models/gemini-3-pro-preview:generateContent",
    );
    assert.equal(calls[0].options.headers.Authorization, "Bearer test-token");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Vertex AI bölgesel generateContent endpointini oluşturur", () => {
  assert.equal(
    buildVertexGenerateContentUrl({
      project: "demo-project",
      location: "us-central1",
      model: "gemini-test",
    }),
    "https://us-central1-aiplatform.googleapis.com/v1/projects/demo-project/locations/us-central1/publishers/google/models/gemini-test:generateContent",
  );
});

test("Gemini API istemcisi GOOGLE_API_KEY ve x-goog-api-key headerını destekler", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      async json() {
        return {
          candidates: [{ content: { parts: [{ text: "{\"summary\":\"gemini\"}" }] } }],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_API_KEY: "google-api-key",
      GEMINI_API_KEY: "gemini-api-key",
      GEMINI_MODEL: "gemini-3.5-flash",
    });

    assert.equal(client.provider, "gemini-api");
    assert.equal(client.name, "gemini-3.5-flash");

    const raw = await client.generate("Merhaba");
    assert.equal(raw, "{\"summary\":\"gemini\"}");
    assert.equal(calls[0].url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent");
    assert.equal(calls[0].options.headers["x-goog-api-key"], "google-api-key");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini OAuth istemcisi varsayılan olarak user project headerı göndermeden Google AI endpointini kullanır", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (String(url).includes("oauth2.googleapis.com/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "oauth-access-token" };
        },
      };
    }

    return {
      ok: true,
      async json() {
        return {
          candidates: [{ content: { parts: [{ text: "{\"summary\":\"oauth\"}" }] } }],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_GENAI_USE_VERTEXAI: "false",
      GOOGLE_CLOUD_PROJECT: "demo-project",
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
      GOOGLE_REFRESH_TOKEN: "refresh-token",
      GEMINI_MODEL: "gemini-3.5-flash",
    });

    assert.equal(client.provider, "google-ai-oauth");

    const raw = await client.generate("Merhaba");
    assert.equal(raw, "{\"summary\":\"oauth\"}");
    assert.equal(calls[1].url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent");
    assert.equal(calls[1].options.headers.Authorization, "Bearer oauth-access-token");
    assert.equal(calls[1].options.headers["x-goog-user-project"], undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini OAuth user project headerı sadece açık flag ile gönderilir", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (String(url).includes("oauth2.googleapis.com/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "oauth-access-token" };
        },
      };
    }

    return {
      ok: true,
      async json() {
        return {
          candidates: [{ content: { parts: [{ text: "{\"summary\":\"oauth\"}" }] } }],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_GENAI_USE_VERTEXAI: "false",
      GOOGLE_CLOUD_PROJECT: "demo-project",
      GOOGLE_AI_OAUTH_USER_PROJECT_HEADER: "true",
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
      GOOGLE_REFRESH_TOKEN: "refresh-token",
      GEMINI_MODEL: "gemini-3.5-flash",
    });

    const raw = await client.generate("Merhaba");
    assert.equal(raw, "{\"summary\":\"oauth\"}");
    assert.equal(calls[1].options.headers["x-goog-user-project"], "demo-project");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini OAuth birincil model kota hatasında yedek modele iner", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (String(url).includes("oauth2.googleapis.com/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "oauth-access-token" };
        },
      };
    }

    if (String(url).includes("gemini-3.1-pro-preview")) {
      return {
        ok: false,
        status: 429,
        async text() {
          return JSON.stringify({ error: { message: "quota exceeded" } });
        },
      };
    }

    return {
      ok: true,
      async json() {
        return {
          candidates: [{ content: { parts: [{ text: "{\"summary\":\"fallback model\"}" }] } }],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_GENAI_USE_VERTEXAI: "false",
      GOOGLE_CLOUD_PROJECT: "demo-project",
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
      GOOGLE_REFRESH_TOKEN: "refresh-token",
      GEMINI_MODEL: "gemini-3.1-pro-preview",
    });

    const raw = await client.generate("Merhaba");

    assert.equal(raw, "{\"summary\":\"fallback model\"}");
    assert.ok(calls.some((call) => String(call.url).includes("models/gemini-3.1-pro-preview:generateContent")));
    assert.ok(calls.some((call) => String(call.url).includes("models/gemini-2.5-flash:generateContent")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Vertex AI yetki hatasinda Gemini OAuth fallback varsayilan olarak denenir", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });

    if (String(url).includes("aiplatform.googleapis.com")) {
      return {
        ok: false,
        status: 403,
        async text() {
          return JSON.stringify({ error: { status: "PERMISSION_DENIED", message: "missing aiplatform.endpoints.predict" } });
        },
      };
    }

    if (String(url).includes("oauth2.googleapis.com/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "oauth-access-token" };
        },
      };
    }

    return {
      ok: true,
      async json() {
        return {
          candidates: [{ content: { parts: [{ text: "{\"summary\":\"oauth fallback\"}" }] } }],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_GENAI_USE_VERTEXAI: "true",
      GOOGLE_CLOUD_PROJECT: "demo-project",
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
      GOOGLE_REFRESH_TOKEN: "refresh-token",
      GEMINI_MODEL: "gemini-3.5-flash",
    });

    const raw = await client.generate("Merhaba");

    assert.equal(raw, "{\"summary\":\"oauth fallback\"}");
    assert.ok(calls.some((call) => String(call.url).includes("aiplatform.googleapis.com")));
    assert.ok(calls.some((call) => String(call.url).includes("generativelanguage.googleapis.com")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Vertex AI OAuth fallback false flag ile kapatilabilir", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });

    if (String(url).includes("aiplatform.googleapis.com")) {
      return {
        ok: false,
        status: 403,
        async text() {
          return JSON.stringify({ error: { status: "PERMISSION_DENIED", message: "missing aiplatform.endpoints.predict" } });
        },
      };
    }

    if (String(url).includes("oauth2.googleapis.com/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "oauth-access-token" };
        },
      };
    }

    return {
      ok: true,
      async json() {
        return {
          candidates: [{ content: { parts: [{ text: "{\"summary\":\"oauth fallback\"}" }] } }],
        };
      },
    };
  };

  try {
    const client = createConfiguredModelClient({
      GOOGLE_GENAI_USE_VERTEXAI: "true",
      GOOGLE_AI_OAUTH_FALLBACK: "false",
      GOOGLE_CLOUD_PROJECT: "demo-project",
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
      GOOGLE_REFRESH_TOKEN: "refresh-token",
      GEMINI_MODEL: "gemini-3.5-flash",
    });

    await assert.rejects(
      () => client.generate("Merhaba"),
      /Vertex AI Gemini istegi basarisiz/,
    );

    assert.ok(calls.some((call) => String(call.url).includes("aiplatform.googleapis.com")));
    assert.ok(!calls.some((call) => String(call.url).includes("generativelanguage.googleapis.com")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
