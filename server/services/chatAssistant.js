import {
  findMissingField,
  getLatestUserMessage,
  inferProfileFromMessages,
  normalizeMessages,
  summarizeTopic,
} from "./chatProfile.js";
import { loadMevzuatContextForCategory } from "./mevzuatRag.js";
import { calculateNormalRetirement } from "../../src/lib/retirementCalculator.js";

const INSUFFICIENT_DOCUMENTS_MESSAGE = "Bu konuda elimdeki belgeler yeterli değil, SGK'ya danışın";

const CATEGORY_VALUES = [
  "engelli_emeklilik",
  "normal_emeklilik",
  "maluliyet",
  "prim_borc",
  "itiraz_dilekcesi",
  "issizlik_odenegi",
  "genel",
];

export async function runChatReply({ message = "", messages = [], context = {}, modelClient, categorizerClient } = {}) {
  const normalizedMessages = normalizeMessages({ message, messages });
  const latestMessage = getLatestUserMessage(normalizedMessages);
  const modelCategory = await categorizeQuestion({ message: latestMessage, categorizerClient });
  const category = modelCategory === "genel" ? inferCategoryFromMessages(normalizedMessages, latestMessage) : modelCategory;

  return buildChatReply({
    message: latestMessage,
    messages: normalizedMessages,
    context,
    category,
    modelClient,
  });
}

export async function categorizeQuestion({ message, categorizerClient } = {}) {
  if (categorizerClient?.generate) {
    const prompt = `Aşağıdaki SGK sorusunu sadece şu kategorilerden biriyle etiketle: ${CATEGORY_VALUES.join(", ")}.
Sadece kategori değerini döndür.

Soru: ${message}`;
    try {
      const raw = await categorizerClient.generate(prompt);
      const clean = String(raw || "").trim().replaceAll("`", "");
      if (CATEGORY_VALUES.includes(clean)) return clean;
    } catch (error) {
      console.error("Chat category model error:", error);
    }
  }

  return inferCategoryFromMessage(message);
}

export function buildChatReply({ message = "", messages = [], context = {}, category, modelClient } = {}) {
  const normalizedMessages = normalizeMessages({ message, messages });
  const latestMessage = getLatestUserMessage(normalizedMessages) || String(message || "").trim();
  const resolvedCategory = category || inferCategoryFromMessages(normalizedMessages, latestMessage);
  const profile = inferProfileFromMessages(normalizedMessages.length ? normalizedMessages : [{ role: "user", content: latestMessage }], context);
  const missing = findMissingField(profile, resolvedCategory);

  if (missing) {
    const inferredPrefix = formatInferredProfilePrefix(profile);
    return {
      answer: buildMissingFieldAnswer({ inferredPrefix, latestMessage, resolvedCategory, profile, missing }),
      sources: [],
      category: resolvedCategory,
      missingField: missing.field,
      nextQuestions: [missing.question],
    };
  }

  const mevzuatContext = loadMevzuatContextForCategory(resolvedCategory);
  if (!mevzuatContext.isSufficient) {
    return {
      answer: INSUFFICIENT_DOCUMENTS_MESSAGE,
      sources: [],
      category: resolvedCategory,
      missingField: null,
      nextQuestions: [],
    };
  }

  if (modelClient?.generate) {
    return runModelBackedReply({
      modelClient,
      messages: normalizedMessages,
      latestMessage,
      profile,
      category: resolvedCategory,
      mevzuatContext,
    });
  }

  return buildLocalReply({
    messages: normalizedMessages,
    latestMessage,
    profile,
    category: resolvedCategory,
    mevzuatContext,
  });
}

function normalizeProfileDate(dateStr, defaultMonthDay = "06-01") {
  if (!dateStr) return null;
  const cleaned = String(dateStr).trim();
  if (/^\b(19|20)\d{2}\b$/.test(cleaned)) {
    return `${cleaned}-${defaultMonthDay}`;
  }
  if (/^\b(19|20)\d{2}[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b$/.test(cleaned)) {
    return cleaned.replace(/[./]/g, "-");
  }
  return cleaned;
}

function estimateEytPremiumGap(premiumDays) {
  const pDays = Number(premiumDays);
  if (isNaN(pDays) || pDays <= 0) return null;

  const sskMinGap = Math.max(0, 5000 - pDays);
  const sskMaxGap = Math.max(0, 5975 - pDays);
  const bagkurKadinGap = Math.max(0, 7200 - pDays);
  const bagkurErkekGap = Math.max(0, 9000 - pDays);

  return {
    sskMinGap,
    sskMaxGap,
    bagkurKadinGap,
    bagkurErkekGap,
  };
}

function buildMissingFieldAnswer({ inferredPrefix, latestMessage, resolvedCategory, profile, missing }) {
  const lowerMessage = latestMessage.toLowerCase();
  const isEyt = lowerMessage.includes("eyt");

  if (resolvedCategory === "normal_emeklilik" && isEyt && profile.premiumDays) {
    const gaps = estimateEytPremiumGap(profile.premiumDays);
    if (gaps) {
      const sskText = gaps.sskMinGap === gaps.sskMaxGap
        ? `**${gaps.sskMinGap} gün**`
        : `**${gaps.sskMinGap} ile ${gaps.sskMaxGap} gün** arasında`;
      
      const bagkurKadinText = gaps.bagkurKadinGap === 0 ? "tamamlanmış" : `**${gaps.bagkurKadinGap} gün**`;
      const bagkurErkekText = gaps.bagkurErkekGap === 0 ? "tamamlanmış" : `**${gaps.bagkurErkekGap} gün**`;

      return `${inferredPrefix}EYT kapsamında ${profile.premiumDays} prim gününüze göre eksik gün sayınız:
- **4A (SSK) statüsünde iseniz:** İşe giriş tarihinize göre (5000-5975 gün şartıyla) ${sskText} eksiğiniz bulunmaktadır.
- **4B (Bağ-Kur) veya 4C (Emekli Sandığı) statüsünde iseniz:** Kadınlarda (7200 gün şartıyla) ${bagkurKadinText}, erkeklerde (9000 gün şartıyla) ${bagkurErkekText} eksiğiniz bulunmaktadır.

Kesin hesaplama için ${missing.question}?`;
    }
  }

  if (resolvedCategory === "normal_emeklilik" && missing.field === "gender" && profile.insuranceStartDate && profile.insuranceType === "4A" && profile.premiumDays) {
    const estimate = estimateNormalRetirementPremiumGap(profile);
    if (estimate) {
      return `${inferredPrefix}${profile.insuranceStartDate} başlangıç, 4A ve ${profile.premiumDays} gün bilgisine göre ara hesap: ${estimate.summary} Kesin emeklilik zamanlaması için ${missing.question}?`;
    }
  }

  return `${inferredPrefix}${summarizeTopic(latestMessage, resolvedCategory)}, ancak kesin söyleyebilmem için ${missing.question}?`;
}

function estimateNormalRetirementPremiumGap(profile) {
  const startYear = Number(String(profile.insuranceStartDate).match(/\b(19|20)\d{2}\b/)?.[0]);
  const premiumDays = Number(profile.premiumDays || 0);

  if (!startYear || premiumDays <= 0 || startYear >= 1999) return null;

  const range = estimatePre1999SskPremiumRange(startYear);
  if (!range) return null;

  const minMissing = Math.max(0, range.min - premiumDays);
  const maxMissing = Math.max(0, range.max - premiumDays);
  const thresholdText = range.min === range.max ? `${range.min} gün` : `${range.min}-${range.max} gün bandı`;

  if (minMissing === 0 && maxMissing === 0) {
    return {
      summary: `1999 öncesi 4A geçiş/EYT hesabında prim yönünden ${thresholdText} eşiğini karşılıyor görünüyorsunuz.`,
    };
  }

  const missingText = minMissing === maxMissing ? `${minMissing} gün` : `${minMissing}-${maxMissing} gün`;
  return {
    summary: `1999 öncesi 4A geçiş/EYT hesabında prim eşiği tam tarihe göre yaklaşık ${thresholdText} olur; ${premiumDays} günle yaklaşık ${missingText} eksik görünür.`,
  };
}

function estimatePre1999SskPremiumRange(startYear) {
  if (startYear <= 1994) return { min: 5000, max: 5750 };
  if (startYear === 1995) return { min: 5750, max: 5825 };
  if (startYear === 1996) return { min: 5825, max: 5900 };
  if (startYear === 1997) return { min: 5900, max: 5975 };
  if (startYear === 1998) return { min: 5975, max: 5975 };
  return null;
}

function buildLocalReply({ messages, latestMessage, profile, category, mevzuatContext }) {
  const historyPrefix = shouldUseHistoryPrefix(category, messages) ? "Az önce belirttiğiniz gibi, " : "";
  const profileSummary = formatProfileSummary(profile);
  const answerByCategory = {
    engelli_emeklilik: buildDisabilityRetirementReply({ historyPrefix, profileSummary, profile }),
    normal_emeklilik: buildNormalRetirementReply({ historyPrefix, profileSummary, profile }),
    maluliyet: `${historyPrefix}${profileSummary} maluliyet için tanı tek başına yeterli değildir; SGK sağlık kurulu ve yönetmelik ekleri birlikte incelenir.`,
    prim_borc: `${historyPrefix}${profileSummary} prim borcu veya prim tamamlama için borcun türü, dönemleri ve güncel SGK tahakkuku gerekir. Dosyalarda kesin ödeme hesabı için güncel borç dökümü aranıyor.`,
    itiraz_dilekcesi: buildObjectionReply(),
    issizlik_odenegi: `${historyPrefix}${profileSummary} işsizlik maaşı alabilmeniz için son 3 yılda en az 600 gün işsizlik primi ve son 120 gün hizmet akdi şartlarını sağlamanız gerekir. Başvurular işten çıkıştan sonraki 30 gün içinde İŞKUR'a veya e-Devlet'e yapılmalıdır.`,
    genel: `${historyPrefix}${profileSummary} soru sadece eldeki mevzuat dosyaları ölçüsünde değerlendirilebilir.`,
  };

  return {
    answer: `${answerByCategory[category] || answerByCategory.genel} ${formatFootnotes(mevzuatContext.sources)}`,
    sources: mevzuatContext.sources.slice(0, 6),
    category,
    missingField: null,
    nextQuestions: [],
  };
}

function buildNormalRetirementReply({ historyPrefix, profileSummary, profile }) {
  if (profile.insuranceStartDate && profile.insuranceType && profile.premiumDays && profile.gender) {
    try {
      const startYear = Number(String(profile.insuranceStartDate).match(/\b(19|20)\d{2}\b/)?.[0]);
      const birthDate = profile.birthDate || (startYear ? `${startYear - 18}-06-01` : "1975-06-01");
      const normalizedStart = normalizeProfileDate(profile.insuranceStartDate);
      
      const calcResult = calculateNormalRetirement({
        gender: profile.gender === "kadin" ? "Kadin" : "Erkek",
        birthDate,
        insuranceStartDate: normalizedStart,
        premiumDays: Number(profile.premiumDays),
        insuranceType: profile.insuranceType,
      });

      return `${historyPrefix}${profileSummary} emeklilik hesabınız yapılmıştır: ${calcResult.summary}`;
    } catch (err) {
      console.error("Local normal retirement calculation error:", err);
    }
  }

  const notes = [];
  if (!profile.premiumDays) notes.push("prim gününüz bilinmediği için prim şartı yönünden kesin yeterlilik söylenemez");
  if (!profile.gender) notes.push("kesin kademeli geçiş hesabı için cinsiyetiniz nedir");

  const caveat = notes.length ? ` ${notes.join("; ")}.` : "";
  const estimate = profile.insuranceType === "4A" && profile.insuranceStartDate && profile.premiumDays
    ? estimateNormalRetirementPremiumGap(profile)
    : null;
  const estimateText = estimate ? ` Ara hesap: ${estimate.summary}` : "";
  const estimatedPremiumText = profile.premiumDaysEstimated ? ` Kesintisiz ve her ay tam bildirim varsayımıyla yaklaşık ${profile.premiumDays} gün prim hesaplıyorum.` : "";

  return `${historyPrefix}${profileSummary} normal emeklilik hesabında başlangıç tarihi, statü, prim günü ve cinsiyet birlikte değerlendirilir. 1999 öncesi başlangıç varsa 4A geçiş/EYT hükümleri ayrıca kontrol edilir.${estimatedPremiumText}${estimateText}${caveat}`;
}

function buildDisabilityRetirementReply({ historyPrefix, profileSummary, profile }) {
  const notes = [];
  if (!profile.premiumDays) notes.push("prim gününüz bilinmediği için gün eksiği hesabı kesinleşmez");
  if (!profile.healthStatus) notes.push("rapor oranı/sağlık kurulu bilgisi eksikse başvuru sonucu kesinleşmez");

  const caveat = notes.length ? ` ${notes.join("; ")}.` : "";
  return `${historyPrefix}${profileSummary} engelli emeklilikte sigorta başlangıcı, statü, rapor/sağlık kurulu süreci ve prim şartı birlikte kontrol edilir.${caveat}`;
}

function buildObjectionReply() {
  return [
    "SGK ret kararında izleyeceğiniz pratik sıra şu:",
    "1. Tebliğ tarihini not edin; süre hesabı kararın size tebliğ edildiği tarihten başlar.",
    "2. Ret gerekçesini aynen çıkarın: prim/hizmet, emeklilik şartı, sağlık kurulu, borç/tahakkuk veya belge eksikliği ayrı ayrı değerlendirilir.",
    "3. Dilekçe içinde karar numarası, tebliğ tarihi, başvuru türü, açık talebiniz ve neden ret gerekçesine katılmadığınız yazılmalı.",
    "4. Ekler kısmına ret kararı, ilk başvuru belgesi, hizmet dökümü, rapor/sevk evrakı, ödeme veya tahakkuk dökümü gibi dayanak belgeleri koyun.",
    "5. Karar türüne göre önce SGK biriminden yeniden inceleme/itiraz istenir; dava yoluna gidilecekse süre ve görevli merci ret kararının türüne göre ayrıca kontrol edilir.",
    "Net dilekçe iskeleti için ret kararındaki gerekçeyi ve tebliğ tarihini paylaşmanız yeterli.",
  ].join("\n");
}

function shouldUseHistoryPrefix(category, messages) {
  if (category === "itiraz_dilekcesi" || category === "genel") return false;
  return messages.length > 1;
}

function formatProfileSummary(profile) {
  const parts = [
    profile.insuranceStartDate ? `${profile.insuranceStartDate} başlangıç` : "",
    profile.insuranceType,
    profile.premiumDays ? `${profile.premiumDays} gün` : "",
    profile.gender,
  ].filter(Boolean);

  return parts.length ? `${parts.join(", ")} bilgileriyle` : "Verdiğiniz bilgiyle";
}

function formatInferredProfilePrefix(profile) {
  if (!profile.premiumDaysEstimated || !profile.premiumDays) return "";

  return `Kesintisiz ve her ay tam bildirimi varsayımıyla yaklaşık ${profile.premiumDays} gün prim hesaplıyorum. `;
}

async function runModelBackedReply({ modelClient, messages, latestMessage, profile, category, mevzuatContext }) {
  const prompt = buildSystemPrompt({ messages, latestMessage, profile, category, mevzuatContext });

  try {
    const answer = await modelClient.generate(prompt);
    return {
      answer: String(answer || "").trim() || INSUFFICIENT_DOCUMENTS_MESSAGE,
      sources: mevzuatContext.sources.slice(0, 6),
      category,
      missingField: null,
      nextQuestions: [],
    };
  } catch (error) {
    console.error("Chat model error:", error);
    return buildLocalReply({ messages, latestMessage, profile, category, mevzuatContext });
  }
}

function buildSystemPrompt({ messages, latestMessage, profile, category, mevzuatContext }) {
  let calculationSummary = "";
  const petitionInstructions = shouldUsePetitionMode(category, latestMessage)
    ? `\nDilekce ve yazisma uretimi:\n- Kullanici dilekce veya yazisma istediyse resmi dilekce taslagi uret.\n- Sablon sirasi: kurum basligi, basvuran bilgileri, konu, aciklamalar, talep, ekler, tarih ve imza.\n- Kurum Saglik Kurulu kararina itiraz dilekcesi, SGK-093 / 2018/38 Genelge Ek:20 resmi sablonuna gore ele alinir.\n- Aylik veya emeklilik basvurularinda SGK-038 Gelir/Aylik/Odenek Talep Belgesi esas resmi form olarak belirtilir.\n- Sahte barkod, QR kod, resmi logo, e-Devlet dogrulama metni veya resmi belge gorunumu uretme.\n- Eksik kimlik, adres, karar sayisi veya teblig tarihi icin [...] yer tutucusu kullan.\n`
    : "";
  if (category === "normal_emeklilik" && profile.insuranceStartDate && profile.insuranceType && profile.premiumDays) {
    try {
      const startYear = Number(String(profile.insuranceStartDate).match(/\b(19|20)\d{2}\b/)?.[0]);
      const birthDate = profile.birthDate || (startYear ? `${startYear - 18}-06-01` : "1975-06-01");
      const normalizedStart = normalizeProfileDate(profile.insuranceStartDate);
      
      const calcResult = calculateNormalRetirement({
        gender: profile.gender === "kadin" ? "Kadin" : "Erkek",
        birthDate,
        insuranceStartDate: normalizedStart,
        premiumDays: Number(profile.premiumDays),
        insuranceType: profile.insuranceType,
      });

      calculationSummary = `Hesaplama Motoru Sonuçları:
- EYT Durumu: ${calcResult.eytEligible ? "EYT Kapsamında (Yaş şartı aranmaz)" : "EYT Kapsamı Dışında"}
- Gerekli Prim Gün Sayısı: ${calcResult.requiredPremium} gün
- Mevcut Prim Gün Sayısı: ${calcResult.totalPremium} gün
- Eksik Prim Gün Sayısı: ${calcResult.missingPremium} gün
- Emeklilik Tarihi Tahmini: ${calcResult.retirementDate.split("-").reverse().join(".")}
- Gerekli Yaş Şartı: ${calcResult.requiredAge > 0 ? calcResult.requiredAge : "Yaş şartı aranmıyor"}
- Özet Değerlendirme: ${calcResult.summary}`;
    } catch (err) {
      console.error("System prompt calculation error:", err);
    }
  }

  return `Sen Türk sosyal güvenlik mevzuatı konusunda uzman bir SGK asistanısın.

Kurallar:
- Cevap uzunluğunu sorunun karmaşıklığına göre kendin ayarla.
- Basit soru için 1-2 cümle yaz.
- Karmaşık hesaplama için gerektiği kadar yaz.
- Giriş cümlesi yazma.
- Özet tekrarı yapma.
- Başlık blokları kullanma.
- Kanun maddelerini cevap içine gömme.
- Kanun referanslarını sadece en sonda dipnot olarak yaz: [5510 md.28]
- Sadece verilen mevzuat dosyalarından hareket et.
- Belgede cevabı olmayan soruya tahmin yapma.
- Cevap bulunamazsa tam olarak şunu yaz: ${INSUFFICIENT_DOCUMENTS_MESSAGE}
- Kullanıcının aynı oturumda verdiği bilgileri tekrar sorma.
- Önceki mesajdaki bilgiye gerekiyorsa "az önce belirttiğiniz gibi" diye atıf yap.
- Prim günü veya cinsiyet eksikse cevabı durdurma; mevcut başlangıç/statü/rapor bilgisiyle ara değerlendirme yap, yalnızca kesinleşmeyen kısmı belirt.
- Prim gününü sadece emeklilik yeterliliği, eksik gün veya borçlanma hesabı için gerçekten gerekliyse sor; itiraz, belge, usul ve genel mevzuat sorularında prim günü sorma.
${petitionInstructions}

Kategori: ${category}

Kullanıcı profili:
- Sigorta başlangıcı: ${profile.insuranceStartDate || "Belirtilmedi"}
- Sigorta türü: ${profile.insuranceType || "Belirtilmedi"}
- Prim gün sayısı: ${profile.premiumDays || "Belirtilmedi"}
- Cinsiyet: ${profile.gender || "Belirtilmedi"}
- Sağlık durumu: ${profile.healthStatus || "Bu kategori için gerekli değil"}

${calculationSummary ? `\n${calculationSummary}\n` : ""}

Son 15 mesaj:
${messages.map((item) => `${item.role}: ${item.content}`).join("\n")}

Mevzuat dosyaları:
${mevzuatContext.text}

Son kullanıcı sorusu: ${latestMessage}`;
}

function shouldUsePetitionMode(category, message) {
  const normalized = normalizeText(message);
  return category === "itiraz_dilekcesi" || /dilekce|dilekçe|yazisma|yazışma|ust yazi|üst yazı|basvuru metni|başvuru metni/.test(normalized);
}

function inferCategoryFromMessage(message) {
  const normalized = normalizeText(message);

  if (normalized.includes("ret") || normalized.includes("itiraz") || normalized.includes("dilekce")) {
    return "itiraz_dilekcesi";
  }

  if (normalized.includes("malul")) {
    return "maluliyet";
  }

  if (
    normalized.includes("issizlik") ||
    normalized.includes("iskur") ||
    normalized.includes("4447")
  ) {
    return "issizlik_odenegi";
  }

  if (
    normalized.includes("prim borc") ||
    normalized.includes("eksik prim") ||
    normalized.includes("yapilandirma") ||
    normalized.includes("borclan")
  ) {
    return "prim_borc";
  }

  if (normalized.includes("engelli") || normalized.includes("rapor") || normalized.includes("%")) {
    return "engelli_emeklilik";
  }

  if (normalized.includes("ne zaman") || normalized.includes("emekli")) {
    return "normal_emeklilik";
  }

  return "genel";
}

function inferCategoryFromMessages(messages, latestMessage) {
  const latestCategory = inferCategoryFromMessage(latestMessage);
  if (latestCategory !== "genel") return latestCategory;

  const previousUserMessages = [...messages]
    .filter((item) => item.role === "user" && item.content !== latestMessage)
    .reverse();

  for (const item of previousUserMessages) {
    const previousCategory = inferCategoryFromMessage(item.content);
    if (previousCategory !== "genel") return previousCategory;
  }

  return "genel";
}

function formatFootnotes(sources) {
  const footnotes = new Set();
  for (const source of sources) {
    for (const match of String(source).matchAll(/\[[^\]]+\]/g)) {
      footnotes.add(match[0]);
    }
  }

  return [...footnotes].slice(0, 4).join(" ");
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
