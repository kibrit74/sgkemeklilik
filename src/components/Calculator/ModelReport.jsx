import React, { useState } from "react";
import { Download, Loader2, FileText, CheckCircle2, ChevronLeft, RefreshCw, FileDown, PenTool } from "lucide-react";
import { buildSummarySections, cleanReportSources } from "../../lib/reportPresentation.js";

export function ModelReport({ analysis }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const canDownloadPdf = Boolean(analysis.token && analysis.accessKey);

  async function handleDownloadPdf() {
    if (!canDownloadPdf || isDownloading) return;

    setIsDownloading(true);
    setDownloadError("");

    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(analysis.token)}.pdf`, {
        headers: {
          "X-Report-Access-Key": analysis.accessKey,
        },
      });

      if (!response.ok) {
        throw new Error("PDF raporu indirilemedi.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `vesta-sgk-raporu-${formatPdfDate(analysis.createdAt)}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "PDF raporu indirilemedi.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <article className="model-report">
      <div className="model-report__head">
        <span>{analysis.status}</span>
        {canDownloadPdf && (
          <button className="model-report__download" type="button" onClick={handleDownloadPdf} disabled={isDownloading}>
            {isDownloading ? <Loader2 size={16} className="spinner" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
            PDF İndir
          </button>
        )}
      </div>
      {downloadError && <p className="model-report__download-error">{downloadError}</p>}
      <div className="model-report__summary">
        <h2>Ön sonuç</h2>
        <StructuredText text={analysis.summary} />
      </div>
      <CalculationRows rows={analysis.calculationRows} />
      <div className="model-report__grid model-report__grid--actions">
        <ReportList title="Riskler" items={analysis.risks} />
        <ReportList title="Sonraki adımlar" items={analysis.nextSteps} />
      </div>
      <SourceList sources={analysis.sources} />
      
      {/* Dynamic Petition Wizard */}
      {analysis.token && (
        <PetitionWizard analysis={analysis} />
      )}
    </article>
  );
}

function extractAnswersFromReport(text) {
  if (!text) return {};
  const extracted = {};

  // Clean markdown formatting for easier matching
  const cleanText = text.replace(/\*\*/g, "");

  // T.C. Kimlik No (11 digits, often prefix by T.C.)
  const tcMatch = cleanText.match(/(?:t\.?c\.?\s*(?:kimlik)?\s*(?:no|numarası)?|tcno)\s*[:\-]?\s*(\d{11})\b/i) ||
                  cleanText.match(/\b\d{11}\b/);
  if (tcMatch) {
    extracted.tckn = tcMatch[1] || tcMatch[0];
  }

  // Adı Soyadı
  const nameMatch = cleanText.match(/(?:adı?\s*soyadı?|isim|ad\s+soyad)\s*[:\-]?\s*([a-zA-ZçğıöşüÇĞİÖŞÜ\s]{3,35})\b/i);
  if (nameMatch) {
    extracted.name = nameMatch[1].trim();
  }

  // Adres
  const addressMatch = cleanText.match(/(?:adres|ikametgah)\s*[:\-]?\s*([^\n]{10,120})/i);
  if (addressMatch) {
    extracted.address = addressMatch[1].trim();
  }

  // Telefon
  const phoneMatch = cleanText.match(/(?:tel|telefon|gsm)\s*[:\-]?\s*(\+?\d[\d\s\-]{8,14}\d)/i);
  if (phoneMatch) {
    extracted.phone = phoneMatch[1].trim();
  }

  // Decision Date (Karar / Tebliğ Tarihi)
  const dateMatch = cleanText.match(/(?:karar|tebliğ|evrak)\s+tarihi\s*[:\-]?\s*(\d{2}[\.\/\-]\d{2}[\.\/\-]\d{4}|\d{4}-\d{2}-\d{2})/i) ||
                    cleanText.match(/(?:karar|tebliğ)\D{0,15}(\d{2}[\.\/\-]\d{2}[\.\/\-]\d{4}|\d{4}-\d{2}-\d{2})/i);
  if (dateMatch) {
    let rawDate = dateMatch[1].replaceAll("/", ".");
    if (rawDate.includes(".")) {
      const parts = rawDate.split(".");
      if (parts.length === 3) {
        extracted.decisionDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    } else {
      extracted.decisionDate = rawDate;
    }
  }

  // Decision No (Karar / Tebliğ No)
  const decisionNoMatch = cleanText.match(/(?:karar|tebliğ|sayı|evrak)\s*(?:no|numarası|sayısı)\s*[:\-]?\s*([\d\/\-]{5,20})\b/i) ||
                          cleanText.match(/(?:karar|tebliğ|evrak)\s*(?:no|numarası|sayısı)\D{0,10}([\d\/\-]{5,20})\b/i);
  if (decisionNoMatch) {
    extracted.decisionNo = decisionNoMatch[1];
  }

  // Rejection Reason (Ret Gerekçesi)
  const rejectionMatch = cleanText.match(/(?:ret|red)\s*(?:gerekçesi|nedeni)\s*[:\-]?\s*([^\n]+)/i) ||
                         cleanText.match(/(?:ret|red)\s*(?:gerekçesi|nedeni)\D{0,15}([^\n]+)/i);
  if (rejectionMatch) {
    extracted.rejectionReason = rejectionMatch[1].trim();
  }

  // Report Rate (Rapor Oranı)
  const rateMatch = cleanText.match(/%\s*(\d{2})\b/);
  if (rateMatch) {
    extracted.reportRate = `%${rateMatch[1]}`;
  }

  // Report Date (Rapor Tarihi)
  const reportDateMatch = cleanText.match(/(?:rapor|kurul)\s+tarihi\s*[:\-]?\s*(\d{2}[\.\/\-]\d{2}[\.\/\-]\d{4}|\d{4}-\d{2}-\d{2})/i);
  if (reportDateMatch) {
    let rawReportDate = reportDateMatch[1].replaceAll("/", ".");
    if (rawReportDate.includes(".")) {
      const parts = rawReportDate.split(".");
      if (parts.length === 3) {
        extracted.reportDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    } else {
      extracted.reportDate = rawReportDate;
    }
  }

  // Hospital Name
  const hospitalMatch = cleanText.match(/(?:hastanesi|hastane|sağlık kurulu)\s*[:\-]?\s*([a-zA-ZçğıöşüÇĞİÖŞÜ\s]{5,40}\s+(?:hastanesi|hastane))\b/i) ||
                        cleanText.match(/([a-zA-ZçğıöşüÇĞİÖŞÜ\s]{5,40}\s+(?:hastanesi|hastane|sağlık kurulu))\b/i);
  if (hospitalMatch) {
    extracted.hospitalName = hospitalMatch[1].trim();
  }

  return extracted;
}

function PetitionWizard({ analysis }) {
  const serviceType = analysis.serviceType || "";
  const isNormalRetirement = serviceType === "Normal emeklilik hesaplama";
  const isDisability = serviceType.includes("Engelli") || serviceType.includes("Maluliyet") || serviceType.includes("red itiraz");

  const [activeStep, setActiveStep] = useState("init"); // "init" | "form" | "result"
  const [petitionType, setPetitionType] = useState("");
  const [gender, setGender] = useState(analysis.gender || "");
  
  const [answers, setAnswers] = useState({
    tckn: "",
    name: "",
    address: "",
    phone: "",
    reportRate: "",
    reportDate: "",
    hospitalName: "",
    armyDates: "",
    armyDays: "",
    childCount: "",
    childBirthDates: "",
    birthDays: "",
    decisionDate: "",
    decisionNo: "",
    rejectionReason: "",
  });

  // Auto-extract and populate details from analysis report
  React.useEffect(() => {
    if (analysis && analysis.report) {
      const extracted = extractAnswersFromReport(analysis.report);
      setAnswers((prev) => ({
        ...prev,
        ...extracted,
      }));
    }
  }, [analysis]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState("");
  const [error, setError] = useState("");
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);

  const startWizard = (type) => {
    setPetitionType(type);
    setActiveStep("form");
    setError("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAnswers((prev) => ({ ...prev, [name]: value }));
  };

  const handleGeneratePetition = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setError("");

    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(analysis.token)}/petition`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Report-Access-Key": analysis.accessKey || "",
        },
        body: JSON.stringify({
          petitionType,
          answers,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Dilekçe taslağı oluşturulamadı.");
      }

      setGeneratedText(data.petitionText);
      setActiveStep("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dilekçe taslağı oluşturulurken hata oluştu.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async (format) => {
    const isDocx = format === "docx";
    if (isDocx) setIsDownloadingDocx(true);
    else setIsDownloadingPdf(true);

    try {
      const response = await fetch("/api/reports/petition/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          petitionText: generatedText,
          format,
        }),
      });

      if (!response.ok) {
        throw new Error("Dosya indirilemedi.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `vesta-sgk-dilekce.${isDocx ? "docx" : "pdf"}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Dosya indirme hatası: " + err.message);
    } finally {
      if (isDocx) setIsDownloadingDocx(false);
      else setIsDownloadingPdf(false);
    }
  };

  return (
    <section className="petition-wizard">
      <div className="petition-wizard__header">
        <PenTool size={20} className="wizard-icon" />
        <h3>Resmi Dilekçe Hazırlama Sihirbazı</h3>
      </div>
      <p className="petition-wizard__intro">
        Bu alandaki analiz sonucunuza göre resmi işlemlerde kullanabileceğiniz bir başvuru veya itiraz dilekçesi taslağını dakikalar içinde hazırlayabilirsiniz.
      </p>

      {error && <div className="petition-wizard__error">{error}</div>}

      {activeStep === "init" && (
        <div className="petition-wizard__init-view">
          {isNormalRetirement && (
            <div className="petition-wizard__retirement-flow">
              {gender === "" ? (
                <div className="petition-wizard__gender-prompt">
                  <p>Dilekçe hazırlayabilmek için lütfen cinsiyetinizi seçiniz (eksik prim gününe göre askerlik/doğum borçlanması belirlenecektir):</p>
                  <div className="petition-wizard__gender-buttons">
                    <button type="button" onClick={() => setGender("Erkek")} className="gender-btn">Erkek</button>
                    <button type="button" onClick={() => setGender("Kadin")} className="gender-btn">Kadın</button>
                  </div>
                </div>
              ) : (
                <div className="petition-wizard__scenario-options">
                  {gender === "Erkek" && (
                    <div className="petition-wizard__card">
                      <h4>Askerlik Borçlanması Başvuru Dilekçesi</h4>
                      <p>Eksik prim günlerinizi tamamlamak için askerlik borçlanması başvurusu dilekçe taslağını oluşturun.</p>
                      <button type="button" onClick={() => startWizard("askerlik_borclanmasi")} className="primary-button">
                        Dilekçe Hazırla
                      </button>
                    </div>
                  )}
                  {gender === "Kadin" && (
                    <div className="petition-wizard__card">
                      <h4>Doğum Borçlanması Başvuru Dilekçesi</h4>
                      <p>Eksik prim günlerinizi tamamlamak için doğum borçlanması başvurusu dilekçe taslağını oluşturun.</p>
                      <button type="button" onClick={() => startWizard("dogum_borclanmasi")} className="primary-button">
                        Dilekçe Hazırla
                      </button>
                    </div>
                  )}
                  <div className="petition-wizard__card petition-wizard__card--secondary">
                    <h4>SGK Kararına İtiraz Dilekçesi</h4>
                    <p>Farklı bir SGK karar veya ret tebliğine karşı itiraz dilekçesi oluşturun.</p>
                    <button type="button" onClick={() => startWizard("genel_itiraz")} className="secondary-button">
                      İtiraz Dilekçesi Hazırla
                    </button>
                  </div>
                  <button type="button" onClick={() => setGender("")} className="text-link">Cinsiyet Seçimini Değiştir</button>
                </div>
              )}
            </div>
          )}

          {isDisability && (
            <div className="petition-wizard__scenario-options">
              <div className="petition-wizard__card">
                <h4>Yeniden Sağlık Kurulu Raporu Başvuru Dilekçesi</h4>
                <p>Mevcut raporunuzun yeniden değerlendirilmesi veya sevk işlemleri için resmi dilekçe taslağını hazırlayın.</p>
                <button type="button" onClick={() => startWizard("saglik_kurulu_yeniden_basvuru")} className="primary-button">
                  Dilekçe Hazırla
                </button>
              </div>
              <div className="petition-wizard__card petition-wizard__card--secondary">
                <h4>SGK Kararına İtiraz Dilekçesi</h4>
                <p>Kurum Sağlık Kurulu'nun ret veya düşük oran kararlarına karşı itiraz dilekçesi oluşturun.</p>
                <button type="button" onClick={() => startWizard("genel_itiraz")} className="secondary-button">
                  İtiraz Dilekçesi Hazırla
                </button>
              </div>
            </div>
          )}

          {!isNormalRetirement && !isDisability && (
            <div className="petition-wizard__scenario-options">
              <div className="petition-wizard__card">
                <h4>SGK Kararına İtiraz / Yeniden İnceleme Dilekçesi</h4>
                <p>Mevzuat analizi sonrasında alınan karara karşı resmi dilekçe taslağını oluşturun.</p>
                <button type="button" onClick={() => startWizard("genel_itiraz")} className="primary-button">
                  İtiraz Dilekçesi Hazırla
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeStep === "form" && (
        <form onSubmit={handleGeneratePetition} className="petition-wizard__form">
          <div className="form-section-title">Kişisel Bilgiler</div>
          <div className="form-grid">
            <label>
              T.C. Kimlik No
              <input type="text" name="tckn" maxLength="11" required value={answers.tckn} onChange={handleInputChange} placeholder="11 haneli T.C. No" />
            </label>
            <label>
              Adı Soyadı
              <input type="text" name="name" required value={answers.name} onChange={handleInputChange} placeholder="Ad Soyad" />
            </label>
            <label className="field-wide">
              Adres
              <input type="text" name="address" required value={answers.address} onChange={handleInputChange} placeholder="İkametgah Adresi" />
            </label>
            <label>
              Telefon No
              <input type="tel" name="phone" required value={answers.phone} onChange={handleInputChange} placeholder="05xx..." />
            </label>
          </div>

          <div className="form-section-title">Dilekçeye Özel Bilgiler</div>
          
          {petitionType === "saglik_kurulu_yeniden_basvuru" && (
            <div className="form-grid">
              <label>
                Mevcut Rapor Oranı (%)
                <input type="text" name="reportRate" value={answers.reportRate} onChange={handleInputChange} placeholder="Örn: %64" />
              </label>
              <label>
                Mevcut Rapor Tarihi
                <input type="date" name="reportDate" value={answers.reportDate} onChange={handleInputChange} />
              </label>
              <label className="field-wide">
                Sevk İstediği Hastane
                <input type="text" name="hospitalName" value={answers.hospitalName} onChange={handleInputChange} placeholder="Örn: Ankara Bilkent Şehir Hastanesi" />
              </label>
            </div>
          )}

          {petitionType === "askerlik_borclanmasi" && (
            <div className="form-grid">
              <label>
                Askerlik Yaptığı Tarihler
                <input type="text" name="armyDates" value={answers.armyDates} onChange={handleInputChange} placeholder="Örn: 1999 - 2001" />
              </label>
              <label>
                Borçlanılacak Gün Sayısı
                <input type="number" name="armyDays" min="1" value={answers.armyDays} onChange={handleInputChange} placeholder="Örn: 540" />
              </label>
            </div>
          )}

          {petitionType === "dogum_borclanmasi" && (
            <div className="form-grid">
              <label>
                Çocuk Sayısı
                <input type="number" name="childCount" min="1" max="3" value={answers.childCount} onChange={handleInputChange} placeholder="Örn: 2" />
              </label>
              <label>
                Borçlanılacak Gün Sayısı
                <input type="number" name="birthDays" min="1" value={answers.birthDays} onChange={handleInputChange} placeholder="Örn: 720" />
              </label>
              <label className="field-wide">
                Çocukların Doğum Tarihleri
                <input type="text" name="childBirthDates" value={answers.childBirthDates} onChange={handleInputChange} placeholder="Örn: 12.05.2010, 18.09.2014" />
              </label>
            </div>
          )}

          {petitionType === "genel_itiraz" && (
            <div className="form-grid">
              <label>
                SGK Karar Tarihi
                <input type="date" name="decisionDate" value={answers.decisionDate} onChange={handleInputChange} />
              </label>
              <label>
                SGK Karar / Tebliğ No
                <input type="text" name="decisionNo" value={answers.decisionNo} onChange={handleInputChange} placeholder="Örn: 12345678" />
              </label>
              <label className="field-wide">
                Karar Ret Gerekçesi
                <textarea name="rejectionReason" value={answers.rejectionReason} onChange={handleInputChange} placeholder="SGK tarafından iletilen ret gerekçesini yazınız." />
              </label>
            </div>
          )}

          <div className="petition-wizard__form-actions">
            <button type="button" onClick={() => setActiveStep("init")} className="secondary-button back-btn">
              <ChevronLeft size={16} /> Geri Dön
            </button>
            <button type="submit" className="primary-button submit-btn" disabled={isGenerating}>
              {isGenerating ? (
                <>
                  <Loader2 size={16} className="spinner" /> Dilekçe Hazırlanıyor...
                </>
              ) : (
                <>
                  Dilekçe Taslağı Oluştur
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {activeStep === "result" && (
        <div className="petition-wizard__result-view">
          <div className="success-banner">
            <CheckCircle2 size={20} className="success-icon" />
            <span>Dilekçe taslağınız model tarafından başarıyla oluşturuldu. Aşağıdaki alanda düzenleme yapabilirsiniz.</span>
          </div>

          <div className="petition-preview-container">
            <label>
              Dilekçe İçeriği (Gerekirse düzenleyebilirsiniz)
              <textarea
                className="petition-preview-textarea"
                value={generatedText}
                onChange={(e) => setGeneratedText(e.target.value)}
                rows={15}
              />
            </label>
          </div>

          <div className="petition-downloads">
            <button type="button" onClick={() => handleDownload("pdf")} className="download-btn pdf" disabled={isDownloadingPdf}>
              {isDownloadingPdf ? <Loader2 size={16} className="spinner" /> : <FileDown size={16} />}
              PDF Olarak İndir
            </button>
            <button type="button" onClick={() => handleDownload("docx")} className="download-btn word" disabled={isDownloadingDocx}>
              {isDownloadingDocx ? <Loader2 size={16} className="spinner" /> : <FileText size={16} />}
              Word (DOCX) Olarak İndir
            </button>
          </div>

          <div className="petition-wizard__result-actions">
            <button type="button" onClick={() => setActiveStep("form")} className="secondary-button">
              Bilgileri Düzenle
            </button>
            <button type="button" onClick={() => { setActiveStep("init"); setGeneratedText(""); }} className="text-button">
              Yeni Dilekçe Başlat
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function formatPdfDate(value) {
  if (!value) return "analiz";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "analiz";
  return date.toISOString().slice(0, 10);
}

function StructuredText({ text }) {
  const sections = buildSummarySections(text);

  return (
    <div className="model-report__structured-summary">
      {sections.map((section, sectionIndex) => (
        <section className="model-report__summary-section" key={`${section.title}-${sectionIndex}`}>
          <h3>{section.title}</h3>
          {section.paragraphs.map((paragraph, paragraphIndex) => (
            <p key={`${paragraph}-${paragraphIndex}`}>{paragraph}</p>
          ))}
          {section.items.length > 0 && (
            <ul>
              {section.items.map((item, itemIndex) => (
                <li key={`${item}-${itemIndex}`}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function CalculationRows({ rows }) {
  if (!Array.isArray(rows) || rows.length === 0) return null;

  return (
    <section className="model-report__calculation">
      <h3>Hesaplama özeti</h3>
      <dl>
        {rows.map((row) => (
          <div key={`${row.label}-${row.value}`}>
            <dt>{row.label}</dt>
            <dd>
              <strong>{row.value}</strong>
              {row.note && <span>{row.note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SourceList({ sources }) {
  const items = cleanReportSources(sources);

  return (
    <section className="source-list">
      <h3>Dayanaklar</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function ReportList({ title, items }) {
  return (
    <section>
      <h3>{title}</h3>
      <ul>
        {(items?.length ? items : ["Bu alan için madde oluşturulmadı."]).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
