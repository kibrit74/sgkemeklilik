import { buildMevzuatContext } from "./mevzuatContext.js";
import { normalizeAnalysisDate } from "./analysisDate.js";

const REQUIRED_JSON_SHAPE = `{
  "summary": "## Ön değerlendirme\\n- başlık ve satır satır anlaşılır değerlendirme",
  "status": "BAŞVURULUR | HENÜZ BAŞVURULAMAZ | ARAŞTIRILMALI",
  "calculationRows": [{"label": "hesap satırı başlığı", "value": "sonuç", "note": "kısa açıklama"}],
  "risks": ["risk veya eksik bilgi"],
  "nextSteps": ["somut sonraki adım"],
  "sources": ["kullanılan mevzuat maddesi"]
}`;

export function buildSgkAnalysisPrompt(profile) {
  const effectiveProfile = enrichProfileFromDocumentSummary(profile);
  const mevzuatContext = effectiveProfile.mevzuatContext || buildMevzuatContext(effectiveProfile);
  const analysisDate = normalizeAnalysisDate(effectiveProfile.analysisDate);

  return `Sen Türk sosyal güvenlik mevzuatı konusunda uzman bir SGK ön değerlendirme asistanısın.

Görev: Kullanıcının verdiği bilgileri ve belge özetini mevzuat bağlamıyla analiz et. Hesaplamayı ve değerlendirmeyi sen yapacaksın; istemci tarafındaki form sadece veri toplar.

Kurallar:
- Analiz tarihi: ${analysisDate.displayDate} (${analysisDate.isoDate}, ${analysisDate.timeZone}). Süre, yaş, sigortalılık yılı, güncel mevzuat ve başvuru tarihi değerlendirmelerinde bu tarihi bugünün tarihi kabul et.
- Eğitim verindeki veya model varsayımındaki 2024/2025 gibi eski tarihleri bugünün tarihi yerine kullanma.
- Sadece verilen bilgilerden hareket et.
- Eksik bilgi varsa kesin sonuç verme.
- Kullanıcıya spekülatif umut verme.
- Her sonucu mevzuat kaynağıyla destekle.
- Cevabı yalnızca geçerli JSON olarak döndür.
- Sonuç bilgi amaçlıdır, hukuki danışmanlık değildir.
- Belge özeti ham metin ön izlemesidir; önce belge uygunluğunu kontrol et, sonra yalnızca SGK/emeklilikle açıkça ilgili olan bilgiyi kullan.
- Sigorta poliçesi, özel sigorta, kasko, trafik/konut poliçesi, fatura, banka evrakı veya alakasız belgelerdeki "prim", "kapsam", "başlangıç tarihi" gibi ifadeleri SGK prim günü, 4A/4B/4C kapsamı veya sigorta başlangıcı olarak doğrudan SGK verisi kabul etme.
- SGK hizmet dökümü, tescil/hizmet kaydı, sağlık kurulu raporu, SGK ret kararı, başvuru/itiraz dilekçesi gibi açık SGK/emeklilik belgesi niteliği yoksa o belgeyi yardımcı/alakasız belge olarak belirt ve doğru belgeyi iste.
- Belge özeti doluysa belgeyi okunamadı veya geçersiz format sayma; yalnızca özet açıkça "okunamadı" veya "metin çıkarımı sınırlı" diyorsa okuma sorunu belirt.
- Normal emeklilik hesaplama seçildiyse ya da kullanıcı sorusu normal emeklilik istiyorsa 4A/4B/4C, başlangıç, prim, yaş, EYT, normal/kısmi emeklilik ve tahmini tarihleri ayrıca değerlendir.
- Askerlik ve doğum borçlanması bilgisi verilmişse prim, sigorta başlangıcı ve eksik gün değerlendirmesinde bu borçlanma bilgisini ayrıca açıkla.
- Summary alanını tek paragraf yazma; "## Ön değerlendirme", "## Hesaplama", "## Eksikler" gibi başlıklar ve "- " satırlarıyla başlık ve satır satır yaz.
- Hesaplanabilen her kritik sonucu calculationRows dizisine ekle. Eksik veri varsa calculationRows içinde hangi veri eksik olduğunu açık satır olarak belirt.
- Kullanıcı dilekçe veya yazışma taslağı istiyorsa summary içinde "## Dilekçe Taslağı" veya "## Yazışma Taslağı" bölümü aç; kurum başlığı, konu, açıklamalar, talep, ekler, tarih ve imza alanlarını üret.
- Dilekçe/yazışma üretirken sahte barkod, QR kod, resmi logo, e-Devlet doğrulama metni veya resmi belge görünümü üretme; resmi form gerekiyorsa sadece hangi SGK formunun esas alınacağını belirt.
- Eksik kimlik, adres, karar sayısı veya tebliğ tarihi için "[...]" yer tutucusu kullan.

Beklenen JSON:
${REQUIRED_JSON_SHAPE}

Belge uygunluk kontrolü:
${buildDocumentSuitabilityGuidance(effectiveProfile.documentSummary)}

Kullanıcı profili:
- Analiz tarihi: ${analysisDate.displayDate} (${analysisDate.isoDate})
- Hizmet türü: ${effectiveProfile.serviceType || "Belirtilmedi"}
- Doğum tarihi: ${effectiveProfile.birthDate || "Belirtilmedi"}
- Cinsiyet: ${effectiveProfile.gender || "Belirtilmedi"}
- Sigorta başlangıcı: ${effectiveProfile.insuranceStartDate || "Belirtilmedi"}
- Sigorta kapsamı: ${effectiveProfile.insuranceType || "Belirtilmedi"}
- Prim gün sayısı: ${effectiveProfile.premiumDays || "Belirtilmedi"}
- Askerlik borçlanması: ${formatBorrowingDays(effectiveProfile.armyDays)}
- Askerlik sigorta başlangıcından önce mi: ${effectiveProfile.priorArmy ? "Evet" : "Hayır"}
- Doğum borçlanması: ${formatBorrowingDays(effectiveProfile.birthDays)}
- Engellilik derecesi / rapor oranı: ${effectiveProfile.disabilityLevel || "Belirtilmedi"}
- Belge özeti: ${effectiveProfile.documentSummary || "Belge özeti girilmedi"}
- Kullanıcı sorusu: ${effectiveProfile.question || "Genel ön değerlendirme istiyorum."}

Mevzuat bağlamı:
${mevzuatContext.text}`;
}

function formatBorrowingDays(value) {
  if (value === "" || value === undefined || value === null) return "Belirtilmedi";
  return `${Number(value || 0)} gün`;
}

export async function runSgkAnalysis({ profile, modelClient }) {
  if (!modelClient?.generate) {
    throw new Error("LLM modeli yapılandırılmadı.");
  }

  const effectiveProfile = enrichProfileFromDocumentSummary(profile);
  const mevzuatContext = buildMevzuatContext(effectiveProfile);
  const prompt = buildSgkAnalysisPrompt({ ...effectiveProfile, mevzuatContext });
  const raw = await modelClient.generate(prompt);
  const parsed = parseJsonFromModel(raw);
  const calculationRows = normalizeCalculationRows(Array.isArray(parsed.calculationRows) ? parsed.calculationRows : []);

  return {
    model: modelClient.name || "llm",
    summary: formatStructuredSummary(
      sanitizeDocumentReadabilityClaims(parsed.summary || "Model özet üretmedi.", effectiveProfile),
      calculationRows,
    ),
    status: parsed.status || "ARAŞTIRILMALI",
    calculationRows,
    risks: sanitizeDocumentReadabilityItems(Array.isArray(parsed.risks) ? parsed.risks : [], effectiveProfile),
    nextSteps: sanitizeDocumentReadabilityItems(Array.isArray(parsed.nextSteps) ? parsed.nextSteps : [], effectiveProfile),
    sources: mergeSources(Array.isArray(parsed.sources) ? parsed.sources : [], mevzuatContext.sources),
  };
}

export function enrichProfileFromDocumentSummary(profile = {}) {
  const documentSummary = String(profile.documentSummary || "");
  const canUseDocumentForProfile = canUseDocumentSummaryForProfileExtraction(documentSummary);
  const inferredDisabilityLevel = canUseDocumentForProfile ? inferDisabilityLevel(documentSummary) : "";

  return {
    ...profile,
    insuranceStartDate: profile.insuranceStartDate || (canUseDocumentForProfile ? inferInsuranceStartDate(documentSummary) : ""),
    insuranceType: profile.insuranceType || (canUseDocumentForProfile ? inferInsuranceType(documentSummary) : ""),
    premiumDays: profile.premiumDays || (canUseDocumentForProfile ? inferPremiumDays(documentSummary) : ""),
    disabilityLevel: inferredDisabilityLevel || profile.disabilityLevel || "",
  };
}

function buildDocumentSuitabilityGuidance(documentSummary) {
  const text = String(documentSummary || "").trim();
  if (!text) {
    return "- Belge yüklenmedi. Form alanları ve kullanıcı sorusu dışına çıkma.";
  }

  if (isClearlyUnrelatedDocumentSummary(text)) {
    return "- Bu belge SGK/emeklilik kanıtı gibi görünmüyor. Sigorta poliçesi veya benzeri özel evraktaki prim/tarih/kapsam ifadelerini SGK prim günü, sigorta başlangıcı veya 4A/4B/4C kapsamı olarak kullanma. Summary içinde belgeyi alakasız veya yardımcı belge diye belirt; kullanıcıdan SGK hizmet dökümü, sağlık kurulu raporu, SGK ret kararı veya başvuru belgesi iste.";
  }

  if (canUseDocumentSummaryForProfileExtraction(text)) {
    return "- Belge SGK/emeklilikle ilgili görünüyor. Yine de sadece metinde açıkça yazan tarih, prim günü, kapsam, rapor oranı ve ret gerekçesini kullan; tahmin yürütme.";
  }

  return "- Belgenin SGK/emeklilikle ilgisi açık değil. Belge adını ve kısa ön izlemeyi bağlam olarak kullan, fakat kritik emeklilik alanlarını bu belgeden doldurma; eksik bilgi olarak işaretle.";
}

function canUseDocumentSummaryForProfileExtraction(documentSummary) {
  const text = normalizeForDocumentCheck(documentSummary);
  if (!text || isClearlyUnrelatedDocumentSummary(text)) return false;

  return /sgk|sosyal güvenlik|hizmet dökümü|hizmet dokumu|tescil|sağlık kurulu|saglik kurulu|engelli raporu|maluliyet|ret kararı|red kararı|itiraz dilekçesi|başvuru belgesi|tahsis talep/.test(text);
}

function isClearlyUnrelatedDocumentSummary(documentSummary) {
  const text = normalizeForDocumentCheck(documentSummary);
  return /sigorta poliçesi|sigorta policesi|özel sigorta|ozel sigorta|konut sigorta|trafik sigorta|kasko|teminat paketi|poliçe primi|police primi|poliçe başlangıç|police baslangic|fatura|banka dekontu/.test(text);
}

function inferInsuranceStartDate(text) {
  const match = String(text).match(/(?:ilk\s+tescil|sigorta\s+başlangıcı)\D{0,20}(\d{2}\.\d{2}\.\d{4})/i);
  if (!match) return "";

  const [day, month, year] = match[1].split(".");
  return `${year}-${month}-${day}`;
}

function inferInsuranceType(text) {
  return String(text).match(/(?:kapsam|sigorta\s+kapsamı)\D{0,12}(4[ABC])\b/i)?.[1] || "";
}

function inferPremiumDays(text) {
  const patterns = [
    /toplam\s+(\d{3,6})\s+prim\s+g[üu]n[üu]/i,
    /(\d{3,6})\s+prim\s+g[üu]n[üu]/i,
    /(\d{3,6})\s+g[üu]n\s+prim/i,
  ];

  for (const pattern of patterns) {
    const match = String(text).match(pattern);
    if (match) return match[1];
  }

  return "";
}

function inferDisabilityLevel(text) {
  const value = String(text || "");
  const matches = [...value.matchAll(/% ?(\d{1,3})/g)]
    .map((match) => ({
      index: match.index ?? 0,
      numericValue: Number(match[1]),
      text: `%${match[1]}`,
    }))
    .filter((match) => match.numericValue >= 1 && match.numericValue <= 100);

  if (!matches.length) return "";

  const scoredMatches = matches.map((match) => {
    const context = normalizeRateContext(
      value.slice(Math.max(0, match.index - 140), Math.min(value.length, match.index + 140)),
    );
    let score = 0;

    if (/\b(guncel|yeni|son|en guncel)\b/.test(context)) score += 5;
    if (/eriskin engelli saglik kurulu|engelli saglik kurulu|saglik kurulu raporu/.test(context)) score += 5;
    if (/rapor orani|engellilik orani|calisma gucu kaybi orani|engel orani/.test(context)) score += 4;
    if (/surekli|sureli/.test(context)) score += 1;
    if (/ret karari|dilekce|itiraz/.test(context)) score -= 2;
    if (/%\s*\d{1,3}\s*(?:-|ila)\s*%\s*\d{1,3}/.test(context)) score -= 5;

    return { ...match, score };
  });

  scoredMatches.sort((left, right) => right.score - left.score || right.index - left.index);
  return scoredMatches[0].text;
}

function normalizeRateContext(value) {
  return String(value || "")
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeDocumentReadabilityItems(items, profile) {
  return items
    .map((item) => sanitizeDocumentReadabilityClaims(item, profile))
    .filter(Boolean);
}

function sanitizeDocumentReadabilityClaims(value, profile) {
  const text = String(value || "").trim();
  if (!text || !hasReadableDocumentSummary(profile.documentSummary) || !hasUnsupportedUnreadableClaim(text)) {
    return text;
  }

  const fragments = text
    .split(/(?<=[.!?;])\s+/)
    .map((fragment) => fragment.trim())
    .filter((fragment) => fragment && !hasUnsupportedUnreadableClaim(fragment));
  const cleaned = fragments.join(" ").trim();
  const prefix = "Yüklenen belge özetleri okunmuştur; değerlendirme bu özetlerdeki bilgilerle sınırlıdır.";

  return cleaned ? `${prefix} ${cleaned}` : prefix;
}

function hasReadableDocumentSummary(documentSummary) {
  const text = normalizeForDocumentCheck(documentSummary);
  if (!text) return false;

  const hasDocumentEvidence = /yüklenen belgeler|test belgesi|sgk|dilekçe|ret kararı|rapor|hizmet/.test(text);
  const hasExtractorFailure = /metin çıkarımı sınırlı|okunamadı|okunamamış|geçersiz format|okunamaz|bozuk/.test(text);
  return hasDocumentEvidence && !hasExtractorFailure;
}

function hasUnsupportedUnreadableClaim(value) {
  const text = normalizeForDocumentCheck(value);
  return /belge|pdf|format/.test(text) && /okunamadı|okunamamış|geçersiz format|okunamaz|bozuk/.test(text);
}

function normalizeForDocumentCheck(value) {
  return String(value || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCalculationRows(modelRows) {
  const rows = [];
  const seen = new Set();

  for (const row of modelRows) {
    const normalizedRow = normalizeCalculationRow(row);
    if (!normalizedRow) continue;

    const key = normalizedRow.label.toLocaleLowerCase("tr-TR");
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(normalizedRow);
  }

  return rows;
}

function normalizeCalculationRow(row) {
  if (!row || typeof row !== "object") return null;
  const label = String(row.label || "").trim();
  const value = String(row.value || "").trim();
  const note = String(row.note || "").trim();

  if (!label || !value) return null;
  return { label, value, note };
}

function formatStructuredSummary(summary, calculationRows) {
  const clean = String(summary || "").trim();
  const hasHeading = /^##\s+/m.test(clean);
  const base = hasHeading ? clean : `## Ön değerlendirme\n- ${clean}`;

  if (!Array.isArray(calculationRows) || calculationRows.length === 0) return base;

  const rows = calculationRows.map((row) => `- ${row.label}: ${row.value}${row.note ? ` (${row.note})` : ""}`).join("\n");
  return `${base}\n\n## Hesaplama\n${rows}`;
}

export function createConfiguredModelClient(env = process.env, options = {}) {
  const allowGoogleAiOAuthFallback =
    String(env.GOOGLE_AI_OAUTH_FALLBACK).toLowerCase() !== "false";
  const clients = [
    createVertexAiClient(env, options),
    createGeminiApiKeyClient(env, options),
    allowGoogleAiOAuthFallback ? createGoogleAiOAuthClient(env, options) : null,
    createOpenAiClient(env),
  ].filter(Boolean);

  if (!clients.length) return null;
  if (clients.length === 1) return clients[0];

  return {
    name: clients[0].name,
    provider: clients[0].provider,
    async generate(prompt) {
      const errors = [];

      for (const client of clients) {
        try {
          return await client.generate(prompt);
        } catch (error) {
          errors.push(`${client.provider}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      throw new Error(errors.join(" | "));
    },
  };
}

export function buildVertexGenerateContentUrl({ project, location, model }) {
  const host = location === "global" ? "aiplatform.googleapis.com" : `${location}-aiplatform.googleapis.com`;
  const modelPath = `projects/${project}/locations/${location}/publishers/google/models/${model}`;
  return `https://${host}/v1/${modelPath}:generateContent`;
}

function createVertexAiClient(env, options = {}) {
  if (!isVertexAiEnabled(env)) return null;

  const project = env.GOOGLE_CLOUD_PROJECT || env.GOOGLE_PROJECT_ID;
  const location = env.GOOGLE_CLOUD_LOCATION || env.GOOGLE_LOCATION || "global";
  const model = getGeminiModel(env, options);

  if (!project) return null;

  return {
    name: model,
    provider: "vertex-ai",
    async generate(prompt) {
      const accessToken = await getGoogleAccessToken(env);
      const response = await fetch(buildVertexGenerateContentUrl({ project, location, model }), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      });

      if (!response.ok) {
        const details = await readModelErrorDetails(response, "Vertex AI");
        throw new Error(`Vertex AI Gemini istegi basarisiz: ${details}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data);
    },
  };
}

function createGeminiApiKeyClient(env, options = {}) {
  const apiKey = env.GOOGLE_API_KEY || env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = getGeminiModel(env, options);

  return {
    name: model,
    provider: "gemini-api",
    async generate(prompt) {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      });

      if (!response.ok) {
        const details = await readModelErrorDetails(response, "Gemini");
        throw new Error(`Gemini model istegi basarisiz: ${details}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data);
    },
  };
}

function createGoogleAiOAuthClient(env, options = {}) {
  if (!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN)) return null;

  const project = env.GOOGLE_CLOUD_PROJECT || env.GOOGLE_PROJECT_ID;
  const model = getGeminiModel(env, options);
  const models = getGeminiModelCandidates(env, options);

  if (!project) return null;

  return {
    name: model,
    provider: "google-ai-oauth",
    async generate(prompt) {
      const accessToken = await getGoogleAccessToken(env);
      const errors = [];
      for (const candidateModel of models) {
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        };

        if (shouldSendGoogleAiUserProjectHeader(env)) {
          headers["x-goog-user-project"] = env.GOOGLE_AI_OAUTH_QUOTA_PROJECT || project;
        }

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2 },
          }),
        });

        if (!response.ok) {
          const details = await readModelErrorDetails(response, "Gemini OAuth");
          errors.push(`${candidateModel}: ${details}`);
          continue;
        }

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data);
      }

      throw new Error(`Gemini OAuth model istegi basarisiz: ${errors.join(" | ")}`);
    },
  };
}

function createOpenAiClient(env) {
  if (!env.OPENAI_API_KEY) return null;

  return {
    name: env.OPENAI_MODEL || "gpt-4o-mini",
    provider: "openai",
    async generate(prompt) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
        }),
      });

      if (!response.ok) {
        const details = await readModelErrorDetails(response, "OpenAI");
        throw new Error(`OpenAI model istegi basarisiz: ${details}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || JSON.stringify(data);
    },
  };
}

function getGeminiModel(env, options = {}) {
  return options.modelName || env.GEMINI_MODEL_NAME || env.GEMINI_MODEL || "gemini-3.1-pro-preview";
}

function getGeminiModelCandidates(env, options = {}) {
  return uniqueTruthy([
    getGeminiModel(env, options),
    options.fallbackModelName,
    env.GEMINI_FALLBACK_MODEL,
    env.GEMINI_FLASH_MODEL,
    "gemini-2.5-flash",
  ]);
}

function uniqueTruthy(values) {
  return [...new Set(values.filter(Boolean).map(String))];
}

function shouldSendGoogleAiUserProjectHeader(env) {
  return (
    String(env.GOOGLE_AI_OAUTH_USER_PROJECT_HEADER).toLowerCase() === "true" ||
    Boolean(env.GOOGLE_AI_OAUTH_QUOTA_PROJECT)
  );
}

async function readModelErrorDetails(response, provider) {
  const text = await response.text();

  try {
    const parsed = JSON.parse(text);
    const message = parsed?.error?.message || parsed?.message;
    const status = parsed?.error?.status || parsed?.status;

    if (response.status === 401 || response.status === 403) {
      if (provider === "Vertex AI") {
        return "Google Cloud yetkisi eksik. Vertex AI icin aiplatform.endpoints.predict izni ve model erisimi gerekir.";
      }

      return `${provider} kimlik dogrulama veya yetki hatasi (${response.status}).`;
    }

    if (message) return `${response.status} ${message}`;
    if (status) return `${response.status} ${status}`;
  } catch {
    // Ignore non-JSON provider errors and fall back to a short text snippet.
  }

  const shortText = text.replace(/\s+/g, " ").trim().slice(0, 240);
  return shortText ? `${response.status} ${shortText}` : `${response.status}`;
}

function isVertexAiEnabled(env) {
  if (String(env.GOOGLE_GENAI_USE_VERTEXAI).toLowerCase() === "true") {
    return true;
  }

  if (String(env.GOOGLE_GENAI_USE_VERTEXAI).toLowerCase() === "false") {
    return false;
  }

  const project = env.GOOGLE_CLOUD_PROJECT || env.GOOGLE_PROJECT_ID;
  const hasGoogleCredential =
    env.GOOGLE_ACCESS_TOKEN ||
    env.GOOGLE_OAUTH_ACCESS_TOKEN ||
    env.GOOGLE_REFRESH_TOKEN ||
    env.GOOGLE_APPLICATION_CREDENTIALS;

  return Boolean(project && hasGoogleCredential);
}

async function getGoogleAccessToken(env) {
  const directToken = env.GOOGLE_ACCESS_TOKEN || env.GOOGLE_OAUTH_ACCESS_TOKEN;
  if (directToken) return directToken;

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN) {
    try {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          refresh_token: env.GOOGLE_REFRESH_TOKEN,
          grant_type: "refresh_token",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.access_token) return data.access_token;
      }
    } catch (e) {
      console.warn("OAuth refresh token failed, trying fallback...");
    }
  }

  try {
    const { execSync } = await import('child_process');
    const token = execSync('gcloud auth print-access-token', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (token) return token;
  } catch (e) {
    // Ignore gcloud fallback error
  }

  const metadataToken = await getMetadataServerAccessToken();
  if (metadataToken) return metadataToken;

  throw new Error("Vertex AI için GOOGLE_ACCESS_TOKEN, GOOGLE_OAUTH_ACCESS_TOKEN, GOOGLE_REFRESH_TOKEN veya Google Cloud servis hesabı gerekir.");
}

async function getMetadataServerAccessToken() {
  try {
    const response = await fetch(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      {
        headers: { "Metadata-Flavor": "Google" },
        signal: AbortSignal.timeout(1500),
      },
    );

    if (!response.ok) return null;

    const data = await response.json();
    return data.access_token || null;
  } catch {
    return null;
  }
}

function parseJsonFromModel(raw) {
  const cleaned = String(raw)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    console.error("JSON parsing failed, trying regex extraction:", error.message);
    try {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) {
        return JSON.parse(match[0]);
      }
    } catch (innerError) {
      console.error("Regex JSON extraction also failed:", innerError.message);
    }
    
    return {
      ok: false,
      error: "Model yanıtı geçerli bir JSON yapısında değil veya ayrıştırılamadı.",
      rawResponse: raw
    };
  }
}

function mergeSources(modelSources, contextSources) {
  const seen = new Set();
  const merged = [];

  for (const source of [...modelSources, ...contextSources]) {
    const clean = String(source || "").trim();
    const key = clean.toLocaleLowerCase("tr-TR");
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    merged.push(clean);
    if (merged.length >= 10) break;
  }

  return merged;
}
