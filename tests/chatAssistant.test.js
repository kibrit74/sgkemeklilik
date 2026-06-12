import test from "node:test";
import assert from "node:assert/strict";

import { buildChatReply } from "../server/services/chatAssistant.js";

test("chat asistanı emeklilik sorusunda prim günü yoksa yine ara cevap verir", () => {
  const reply = buildChatReply({
    messages: [
      {
        role: "user",
        content: "1995 girişliyim, 4A'lıyım. Ne zaman emekli olurum?",
      },
    ],
  });

  assert.match(reply.answer, /1995/);
  assert.match(reply.answer, /4A/);
  assert.match(reply.answer, /prim gününüz bilinmediği/i);
  assert.equal(reply.missingField, null);
  assert.ok(reply.sources.some((source) => source.includes("5510")));
  assert.doesNotMatch(reply.answer, /Sonuç:|Değerlendirme:|Yasal Uyarı:|Merhaba/i);
  assert.doesNotMatch(reply.answer, /kesin söyleyebilmem için toplam prim gün sayınız kaç/i);
});

test("chat asistanı kesintisiz tam çalışma bilgisinden prim gününü yaklaşık hesaplar", () => {
  const reply = buildChatReply({
    message: "1995 girişliyim, kesintisiz aynı iş yerinde çalışıyorum, her ay tam gösterilmiş. Ne zaman emekli olurum?",
  });

  assert.equal(reply.missingField, null);
  assert.doesNotMatch(reply.answer, /toplam prim gün sayınız kaç/i);
  assert.match(reply.answer, /yaklaşık \d{5} gün/i);
});

test("chat asistanı prim günü verildiğinde cinsiyet eksikken ara hesap gösterir", () => {
  const reply = buildChatReply({
    messages: [
      { role: "user", content: "1995 girişliyim, 4A'lıyım. Ne zaman emekli olurum?" },
      { role: "assistant", content: "Prim gününüzü sorarım." },
      { role: "user", content: "4250 prim gün sayısı" },
    ],
  });

  assert.equal(reply.missingField, null);
  assert.match(reply.answer, /4250/);
  assert.match(reply.answer, /eksik/i);
  assert.match(reply.answer, /1500|1575/);
  assert.match(reply.answer, /cinsiyetiniz nedir/i);
  assert.doesNotMatch(reply.answer, /^Sorunuzu mevzuat dosyalarıyla değerlendirebilirim/i);
});

test("chat asistanı engelli emeklilikte prim gününü bloklayıcı soru yapmaz", () => {
  const reply = buildChatReply({
    message: "1998 girişliyim, 4A'lıyım, yüzde 45 raporum var. Engelli emeklilik şartlarım nedir?",
  });

  assert.equal(reply.category, "engelli_emeklilik");
  assert.equal(reply.missingField, null);
  assert.match(reply.answer, /1998/);
  assert.match(reply.answer, /4A/);
  assert.match(reply.answer, /rapor/i);
  assert.doesNotMatch(reply.answer, /toplam prim gün sayınız kaç/i);
  assert.ok(reply.sources.some((source) => source.includes("5510") || source.includes("Maluliyet")));
});

test("chat asistanı aynı oturumda verilen bilgileri tekrar sormaz", () => {
  const reply = buildChatReply({
    messages: [
      { role: "user", content: "4A sigortalıyım, başlangıcım 1995, 6250 gün primim var, erkeğim." },
      { role: "assistant", content: "Prim ve başlangıç bilginizi not ettim." },
      { role: "user", content: "Ne zaman emekli olurum?" },
    ],
  });

  assert.match(reply.answer, /az önce belirttiğiniz gibi/i);
  assert.doesNotMatch(reply.answer, /sigorta türünüz nedir|başlangıç tarihiniz nedir|prim gün sayınız kaç/i);
  assert.match(reply.answer, /\[5510 md\.28\]/);
});

test("chat asistanı SGK odaklı ve kaynaklı cevap döndürür", () => {
  const reply = buildChatReply({
    message: "1995 girişliyim, 4A'lıyım, 6250 gün primim var, erkeğim. Ne zaman emekli olurum?",
    context: {
      insuranceStartDate: "1995-03-01",
      insuranceType: "4A",
      premiumDays: 6250,
      gender: "erkek",
    },
  });

  assert.match(reply.answer, /1995/);
  assert.match(reply.answer, /4A/);
  assert.doesNotMatch(reply.answer, /hukuki danışmanlık|Yasal Uyarı:/i);
  assert.ok(reply.sources.some((source) => source.includes("5510")));
});

test("chat asistanı soruya göre ilgili mevzuat kaynaklarını döndürür", () => {
  const reply = buildChatReply({
    message: "4A girişim 1998, 5900 günüm var, erkeğim. Eksik primimi askerlik borçlanmasıyla tamamlayabilir miyim?",
  });

  assert.ok(reply.sources.some((source) => source.includes("5510") && source.includes("md.88")));
  assert.ok(!reply.sources.every((source) => ["5510 sayılı Kanun md. 28", "SGK Genelge 2018/38", "SGK Genelge 2025/4"].includes(source)));
});

test("chat asistanı itiraz sorusunda prim günü sormaz", () => {
  const reply = buildChatReply({
    messages: [
      { role: "user", content: "1995 girişliyim, 4A'lıyım. Ne zaman emekli olurum?" },
      { role: "assistant", content: "Prim gününüzü sorarım." },
      { role: "user", content: "SGK ret kararına nasıl itiraz edebilirim?" },
    ],
  });

  assert.equal(reply.category, "itiraz_dilekcesi");
  assert.equal(reply.missingField, null);
  assert.doesNotMatch(reply.answer, /toplam prim gün sayınız kaç|sigorta türünüz|cinsiyetiniz/i);
  assert.doesNotMatch(reply.answer, /undefined|Belirtilmedi başlangıç|Az önce|5510 md\.28/i);
  assert.match(reply.answer, /Tebliğ tarihini/i);
  assert.match(reply.answer, /Ret gerekçesini/i);
  assert.match(reply.answer, /Dilekçe/i);
  assert.match(reply.answer, /Ekler/i);
  assert.ok(reply.sources.some((source) => source.includes("SGK ret/itiraz")));
  assert.ok(!reply.sources.some((source) => source.includes("5510 md.28") || source.includes("Yargıtay 10")));
});

test("model destekli chat dilekce istendiginde resmi sablon kurallarini prompta tasir", async () => {
  let capturedPrompt = "";
  const reply = await buildChatReply({
    message: "SGK ret kararına itiraz dilekçesi hazırla. Tebliğ tarihi 10.05.2026, ret gerekçesi prim eksiği.",
    modelClient: {
      async generate(prompt) {
        capturedPrompt = prompt;
        return "Dilekçe taslağı hazırlandı.";
      },
    },
  });

  assert.equal(reply.category, "itiraz_dilekcesi");
  assert.match(capturedPrompt, /Dilekce ve yazisma uretimi/i);
  assert.match(capturedPrompt, /Kurum Saglik Kurulu kararina itiraz dilekcesi/i);
  assert.match(capturedPrompt, /sahte barkod|resmi belge gorunumu/i);
  assert.match(reply.answer, /Dilekçe taslağı hazırlandı/);
});

test("chat asistanı 4200 prim günü ve EYT sorulduğunda eksiği hesaplar", () => {
  const reply = buildChatReply({
    message: "4200 prim günüm varsa EYT emekli olmam için kaç gün eksiğim var?",
  });

  assert.equal(reply.category, "normal_emeklilik");
  assert.equal(reply.missingField, "insuranceType");
  assert.match(reply.answer, /EYT kapsamında/i);
  assert.match(reply.answer, /4A \(SSK\) statüsünde iseniz/i);
  assert.match(reply.answer, /800 ile 1775 gün/i);
  assert.match(reply.answer, /4B \(Bağ-Kur\) veya 4C \(Emekli Sandığı\) statüsünde iseniz/i);
  assert.match(reply.answer, /3000 gün/i);
  assert.match(reply.answer, /4800 gün/i);
  assert.match(reply.answer, /sigorta türünüz 4A işçi, 4B Bağ-Kur veya 4C memur mu/i);
});
