export const REQUIRED_FIELDS = [
  ["insuranceType", "sigorta türünüz 4A işçi, 4B Bağ-Kur veya 4C memur mu"],
  ["insuranceStartDate", "sigorta başlangıç tarihiniz nedir"],
  ["premiumDays", "toplam prim gün sayınız kaç"],
  ["gender", "cinsiyetiniz nedir"],
];

const REQUIRED_FIELDS_BY_CATEGORY = {
  normal_emeklilik: [
    ["insuranceType", "sigorta türünüz 4A işçi, 4B Bağ-Kur veya 4C memur mu"],
    ["insuranceStartDate", "sigorta başlangıç tarihiniz nedir"],
  ],
  engelli_emeklilik: [
    ["insuranceType", "sigorta türünüz 4A işçi, 4B Bağ-Kur veya 4C memur mu"],
    ["insuranceStartDate", "sigorta başlangıç tarihiniz nedir"],
  ],
  maluliyet: [],
  prim_borc: [],
  itiraz_dilekcesi: [],
  genel: [],
};

export function normalizeMessages({ message = "", messages = [] } = {}) {
  const normalizedMessages = Array.isArray(messages)
    ? messages
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          role: item.role === "assistant" ? "assistant" : "user",
          content: String(item.content ?? item.text ?? "").trim(),
        }))
        .filter((item) => item.content)
    : [];

  if (normalizedMessages.length > 0) {
    return normalizedMessages.slice(-15);
  }

  const clean = String(message || "").trim();
  return clean ? [{ role: "user", content: clean }] : [];
}

export function getLatestUserMessage(messages) {
  return [...messages].reverse().find((item) => item.role === "user")?.content || "";
}

export function inferProfileFromMessages(messages, context = {}) {
  const userText = messages
    .filter((item) => item.role === "user")
    .map((item) => item.content)
    .join("\n");
  const profile = inferProfileFromText(userText);

  return {
    ...profile,
    ...cleanContext(context),
  };
}

export function findMissingField(profile, category) {
  const requiredFields = REQUIRED_FIELDS_BY_CATEGORY[category] ?? REQUIRED_FIELDS;

  for (const [field, question] of requiredFields) {
    if (!profile[field]) {
      return { field, question };
    }
  }

  if ((category === "engelli_emeklilik" || category === "maluliyet") && !profile.healthStatus) {
    return {
      field: "healthStatus",
      question: "sağlık durumunuz veya rapor oranınız nedir",
    };
  }

  return null;
}

export function summarizeTopic(message, category) {
  if (category === "engelli_emeklilik") return "Engelli emeklilik için temel bilgileri netleştirebilirim";
  if (category === "maluliyet") return "Maluliyet değerlendirmesi için temel şartları kontrol edebilirim";
  if (category === "prim_borc") return "Prim borcu veya prim tamamlama konusunu değerlendirebilirim";
  if (category === "itiraz_dilekcesi") return "SGK itiraz sürecini ön değerlendirebilirim";
  if (message.toLocaleLowerCase("tr-TR").includes("ne zaman")) return "Emeklilik zamanlamasını hesaplayabilirim";
  return "Sorunuzu mevzuat dosyalarıyla değerlendirebilirim";
}

function inferProfileFromText(text) {
  const normalized = normalizeText(text);
  const insuranceType = text.match(/\b4\s*([ABC])\b/i)?.[1]?.toUpperCase();
  const date =
    text.match(/\b(19|20)\d{2}[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/)?.[0] ||
    text.match(/\b(19|20)\d{2}\b/)?.[0];
  const premiumDays = text.match(/\b(\d{3,5})\s*(gün|gun|prim|günüm|gunum)\b/i)?.[1];
  const disabilityRate = text.match(/%\s*(\d{2})/)?.[1];
  const inferredInsuranceType = insuranceType ? `4${insuranceType}` : inferInsuranceTypeFromText(normalized);
  const estimatedPremiumDays = premiumDays ? null : estimatePremiumDaysFromContinuousWork({ normalized, startDate: date });

  return {
    ...(inferredInsuranceType ? { insuranceType: inferredInsuranceType } : {}),
    ...(date ? { insuranceStartDate: date } : {}),
    ...(premiumDays ? { premiumDays: Number(premiumDays) } : {}),
    ...(estimatedPremiumDays ? { premiumDays: estimatedPremiumDays, premiumDaysEstimated: true } : {}),
    ...(normalized.includes("erkegim") || normalized.includes("erkeğim") || normalized.includes("erkek") ? { gender: "erkek" } : {}),
    ...(normalized.includes("kadınım") || normalized.includes("kadinim") || normalized.includes("kadın") || normalized.includes("kadin") ? { gender: "kadın" } : {}),
    ...(disabilityRate ? { disabilityLevel: `%${disabilityRate}`, healthStatus: `%${disabilityRate} rapor` } : {}),
    ...(hasHealthSignal(normalized) ? { healthStatus: text } : {}),
  };
}

function inferInsuranceTypeFromText(normalized) {
  if (["4a", "ssk", "isci", "is yeri", "isyer", "calisiyorum", "calisaniyim", "maasli"].some((term) => normalized.includes(term))) {
    return "4A";
  }

  if (["bag-kur", "bagkur", "4b"].some((term) => normalized.includes(term))) {
    return "4B";
  }

  if (["memur", "emekli sandigi", "4c"].some((term) => normalized.includes(term))) {
    return "4C";
  }

  return null;
}

function estimatePremiumDaysFromContinuousWork({ normalized, startDate }) {
  if (!startDate) return null;

  const hasContinuitySignal = ["kesintisiz", "araliksiz", "ayni is", "ayni isyer"].some((term) => normalized.includes(term));
  const hasFullMonthSignal = ["her ay tam", "tam goster", "30 gun", "otuz gun", "tam yat"].some((term) => normalized.includes(term));
  if (!hasContinuitySignal || !hasFullMonthSignal) return null;

  const start = parseStartYearMonth(startDate);
  if (!start) return null;

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const fullMonths = (currentYear - start.year) * 12 + (currentMonth - start.month) + 1;
  if (fullMonths <= 0) return null;

  return fullMonths * 30;
}

function parseStartYearMonth(value) {
  const match = String(value || "").match(/\b((?:19|20)\d{2})(?:[-/.](0?[1-9]|1[0-2]))?/);
  if (!match) return null;

  return {
    year: Number(match[1]),
    month: Number(match[2] || 1),
  };
}

function hasHealthSignal(normalized) {
  return [
    "rapor",
    "engelli",
    "malul",
    "maluliyet",
    "hastalik",
    "hastalık",
    "koah",
    "kanser",
    "kalp",
    "diyabet",
  ].some((term) => normalized.includes(term));
}

function cleanContext(context) {
  return Object.fromEntries(
    Object.entries(context || {}).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}

function normalizeText(value) {
  return String(value || "")
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c");
}
