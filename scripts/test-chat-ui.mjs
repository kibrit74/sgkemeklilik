import { chromium } from "playwright";

(async () => {
  console.log("Chat UI testi başlıyor...");
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.route("**/api/chat", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          answer: "1995 başlangıç ve 4A bilginizle prim ve yaş şartları birlikte değerlendirilir. [5510 md.28]",
          sources: ["5510 md.28"],
        }),
      });
    });

    await page.goto("http://127.0.0.1:5173/chat", { waitUntil: "networkidle" });
    console.log("Chat sayfasına gidildi.");

    // Lazy load sayfa yüklenmesini bekle
    await page.waitForSelector(".chat-panel", { timeout: 10000 });

    const initialMessages = await page.locator(".chat-messages .message").allInnerTexts();

    console.log("Başlangıç mesaj sayısı:", initialMessages.length);

    const input = page.getByPlaceholder("SGK sorunuzu yazın...");
    await input.fill("1995 girişliyim, 4A sigortalıyım, 6250 prim günüm var, erkeğim. Ne zaman emekli olurum?");
    console.log("Soru yazıldı.");

    const sendButton = page.getByLabel("Mesaj gönder");
    const responsePromise = page.waitForResponse(
      (response) => response.url().includes("/api/chat") && response.status() === 200,
      { timeout: 30000 },
    );
    await sendButton.click();
    console.log("Gönder butonuna basıldı. Cevap bekleniyor...");

    await responsePromise;
    console.log("API yanıtı alındı.");
    await page.waitForTimeout(1000);

    const newMessages = await page.locator(".chat-messages .message").allInnerTexts();
    console.log("Yeni mesaj sayısı:", newMessages.length);

    if (newMessages.length < initialMessages.length + 2) {
      throw new Error("Kullanıcı mesajı ve asistan cevabı chat geçmişine eklenmedi.");
    }

    const assistantAnswer = newMessages[newMessages.length - 1];
    if (/^Merhaba|^Sorunuzu inceledim/i.test(assistantAnswer)) {
      throw new Error("Asistan cevabı yasaklı giriş cümlesiyle başladı.");
    }

    console.log("Asistan cevabı:", `${assistantAnswer.substring(0, 100)}...`);
    console.log("Chat UI testi başarılı.");
  } catch (err) {
    if (err.message.includes("ERR_CONNECTION_REFUSED")) {
      console.log("Dev server çalışmıyor, UI testi pas geçiliyor (skip).");
      process.exit(0);
    }
    console.error("Test başarısız:", err.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();

