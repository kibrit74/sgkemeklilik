import React, { useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, ClipboardList, FileText, Save, ShieldCheck } from "lucide-react";
import { DocumentUpload } from "../components/Calculator/DocumentUpload";
import { useDocumentUpload } from "../hooks/useDocumentUpload";
import { EDEVLET_APPLICATION_URL, applicationGuides, getApplicationGuide } from "../lib/applicationGuides";

const statusOptions = [
  ["prepared", "Hazırlık"],
  ["submitted", "Başvuru yapıldı"],
  ["in_review", "İncelemede"],
  ["needs_action", "Ek işlem gerekli"],
  ["completed", "Tamamlandı"],
  ["rejected", "Ret geldi"],
];

export function BasvuruPage({ user, onOpenLogin }) {
  const [selectedGuideId, setSelectedGuideId] = useState(applicationGuides[0].id);
  const [form, setForm] = useState({
    officialReference: "",
    barcode: "",
    submittedAt: new Date().toISOString().slice(0, 10),
    status: "submitted",
    note: "",
  });
  const [saveStatus, setSaveStatus] = useState("");
  const [saveError, setSaveError] = useState("");

  const {
    documents,
    uploadToken,
    isDragging,
    isUploading,
    uploadError,
    uploadStatus,
    setIsDragging,
    handleSelectedFiles,
    removeDocument,
    uploadDocuments,
    resetUpload,
  } = useDocumentUpload();

  const selectedGuide = useMemo(() => getApplicationGuide(selectedGuideId), [selectedGuideId]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitTrackingCard(event) {
    event.preventDefault();
    setSaveStatus("");
    setSaveError("");

    if (!user) {
      setSaveError("Başvuru takip kartı oluşturmak için Google ile giriş yapmalısınız.");
      return;
    }

    try {
      let documentSummary = "";

      if (documents.length > 0 && !uploadToken) {
        const uploadResult = await uploadDocuments({ throwOnError: true });
        const summary = uploadResult?.documentSummaries || uploadResult?.uploadedNames || "";
        documentSummary = summary ? `Geçici başvuru belgesi: ${summary}` : "";
      } else if (uploadToken) {
        documentSummary = uploadStatus || "Başvuru belgesi geçici analiz oturumuna eklendi.";
      }

      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationType: selectedGuide.applicationType,
          officialReference: form.officialReference,
          barcode: form.barcode,
          submittedAt: form.submittedAt,
          status: form.status,
          note: form.note,
          documentSummary,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Başvuru takip kartı kaydedilemedi.");
      }

      setSaveStatus("Başvuru takip kartı dashboard alanınıza eklendi.");
      setForm((current) => ({ ...current, officialReference: "", barcode: "", note: "" }));
      resetUpload();
    } catch (caughtError) {
      setSaveError(caughtError instanceof Error ? caughtError.message : "Başvuru takip kartı kaydedilemedi.");
    }
  }

  return (
    <section className="app-shell app-shell--calculator">
      <aside className="app-aside">
        <span className="application-kicker" style={{ color: "var(--gold)" }}>
          <ShieldCheck size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} />
          Güvenli resmi yönlendirme
        </span>
        <h1 style={{ marginTop: "12px" }}>Başvuruya Hazırla</h1>
        <p style={{ marginBottom: "24px" }}>
          Emeklilik başvurusu için doğru başvuru türünü, hazırlık adımlarını ve resmi e-Devlet işlem bağlantısını tek ekranda görün.
        </p>

        <a 
          className="primary-button application-official-link" 
          href={EDEVLET_APPLICATION_URL} 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ width: "100%", justifyContent: "center" }}
        >
          e-Devlet’te Başvuruyu Aç <ArrowUpRight size={18} aria-hidden="true" />
        </a>

        <div style={{ height: "1px", background: "rgba(255,255,255,0.1)", margin: "20px 0" }}></div>

        <div className="application-type-panel" style={{ border: "none", background: "none", padding: 0, boxShadow: "none" }} aria-label="Başvuru türünü seç">
          <h2 style={{ fontSize: "1.1rem", color: "var(--white)", fontFamily: "DM Sans, sans-serif", marginBottom: "12px" }}>Başvuru türünü seç</h2>
          {applicationGuides.map((guide) => (
            <button
              className={selectedGuideId === guide.id ? "application-type-card active" : "application-type-card"}
              key={guide.id}
              type="button"
              onClick={() => setSelectedGuideId(guide.id)}
            >
              <strong>{guide.title}</strong>
              <span>{guide.summary}</span>
            </button>
          ))}
        </div>
      </aside>

      <div className="app-panel">
        <div className="application-detail-panel" style={{ border: "none", background: "none", padding: 0, boxShadow: "none" }}>
          <div className="official-selection-card">
            <ClipboardList size={28} aria-hidden="true" />
            <div>
              <h2>{selectedGuide.title}</h2>
              <p>{selectedGuide.officialSelection}</p>
              <strong>{selectedGuide.warning}</strong>
            </div>
          </div>

          <div className="application-checklist">
            <h3>Hazırlık checklist</h3>
            <ul>
              {selectedGuide.checklist.map((item) => (
                <li key={item}><CheckCircle2 size={18} aria-hidden="true" />{item}</li>
              ))}
            </ul>
          </div>

          <div className="application-evidence-grid">
            <div className="application-evidence-card">
              <h3>Hazırlanacak belgeler</h3>
              <ul>
                {selectedGuide.requiredDocuments.map((item) => (
                  <li key={item}><CheckCircle2 size={18} aria-hidden="true" />{item}</li>
                ))}
              </ul>
            </div>
            <div className="application-evidence-card">
              <h3>Rapor ve yetkili kurum</h3>
              <ul>
                {selectedGuide.reportAuthorities.map((item) => (
                  <li key={item}><ShieldCheck size={18} aria-hidden="true" />{item}</li>
                ))}
              </ul>
              <p>{selectedGuide.authorityNote}</p>
            </div>
          </div>

          <div className="application-security-note">
            e-Devlet resmi işlemi yeni sekmede açılır; adres çubuğunda <strong>turkiye.gov.tr</strong> gördüğünüzden emin olun.
          </div>

          <form className="application-tracking-form" onSubmit={submitTrackingCard}>
            <div className="application-form-head">
              <FileText size={24} aria-hidden="true" />
              <div>
                <h3>Başvuru sonrası takip kartı</h3>
                <p>Evrak no, barkod ve kısa notu kaydedin; dosya yüklerseniz yalnızca geçici analiz özeti tutulur.</p>
              </div>
            </div>

            <div className="application-form-grid">
              <label>
                Evrak no
                <input name="officialReference" value={form.officialReference} onChange={updateForm} placeholder="Örn. 123456789" />
              </label>
              <label>
                Barkod / doğrulama kodu
                <input name="barcode" value={form.barcode} onChange={updateForm} placeholder="Varsa girin" />
              </label>
              <label>
                Başvuru tarihi
                <input name="submittedAt" type="date" value={form.submittedAt} onChange={updateForm} />
              </label>
              <label>
                Durum
                <select name="status" value={form.status} onChange={updateForm}>
                  {statusOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                </select>
              </label>
            </div>

            <DocumentUpload
              documents={documents}
              isUploading={isUploading}
              uploadError={uploadError}
              uploadStatus={uploadStatus}
              uploadToken={uploadToken}
              hasLockedDocuments={false}
              handleSelectedFiles={handleSelectedFiles}
              removeDocument={removeDocument}
              uploadDocuments={uploadDocuments}
              isDragging={isDragging}
              setIsDragging={setIsDragging}
            />

            <label className="field-wide">
              Kısa not
              <textarea name="note" value={form.note} onChange={updateForm} placeholder="Başvuruda dikkat edilmesi gereken tarih, eksik belge veya kurum notunu yazın." />
            </label>

            {saveError && <p className="upload-message upload-message--error" role="alert">{saveError}</p>}
            {saveStatus && <p className="upload-message upload-message--success">{saveStatus}</p>}

            <div className="application-form-actions">
              {!user && <button className="secondary-button" type="button" onClick={onOpenLogin}>Google ile giriş yap</button>}
              <button className="primary-button" type="submit" disabled={isUploading}>
                <Save size={17} aria-hidden="true" />
                Takip Kartı Oluştur
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
