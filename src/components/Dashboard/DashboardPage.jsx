import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Calendar, CheckCircle2, ClipboardList, Download, Eye, FileText, Loader2, MessageSquareText, RefreshCw, UserRound } from "lucide-react";
import { cleanReportSources } from "../../lib/reportPresentation.js";

const applicationStatusLabels = {
  prepared: "Hazırlık",
  submitted: "Başvuru yapıldı",
  in_review: "İncelemede",
  needs_action: "Ek işlem gerekli",
  completed: "Tamamlandı",
  rejected: "Ret geldi",
};

export function DashboardPage({ user, onNavigate, onOpenLogin }) {
  const [reports, setReports] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isApplicationsLoading, setIsApplicationsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState("");
  const [revisionMessage, setRevisionMessage] = useState("");
  const [revisionStatus, setRevisionStatus] = useState("");
  const [error, setError] = useState("");
  const [editedPetition, setEditedPetition] = useState("");
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [isSavingPetition, setIsSavingPetition] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  useEffect(() => {
    setSaveStatus("");
    if (selectedReport) {
      const hasP = selectedReport.report.includes("## Dilekçe Taslağı");
      if (hasP) {
        setEditedPetition(selectedReport.report.split("## Dilekçe Taslağı")[1].trim());
      } else {
        setEditedPetition("");
      }
    } else {
      setEditedPetition("");
    }
  }, [selectedReport]);

  async function handleSavePetition() {
    if (!selectedReport) return;
    setIsSavingPetition(true);
    setSaveStatus("");
    setError("");

    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(selectedReport.token)}/petition`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          petitionText: editedPetition,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Dilekçe kaydedilemedi.");

      setSaveStatus("Dilekçe başarıyla kaydedildi.");
      
      const baseReport = selectedReport.report.split("## Dilekçe Taslağı")[0].trim();
      const newReportText = `${baseReport}\n\n## Dilekçe Taslağı\n\n${editedPetition.trim()}`;
      
      setReports((current) =>
        current.map((item) =>
          item.token === selectedReport.token
            ? { ...item, report: newReportText }
            : item
        )
      );
      
      setSelectedReport((curr) => curr ? { ...curr, report: newReportText } : null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSavingPetition(false);
    }
  }

  async function handleDownloadPetition(format) {
    const isDocx = format === "docx";
    if (isDocx) setIsDownloadingDocx(true);
    else setIsDownloadingPdf(true);

    try {
      const response = await fetch("/api/reports/petition/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          petitionText: editedPetition,
          format,
        }),
      });

      if (!response.ok) throw new Error("Dosya indirilemedi.");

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
      setError(err.message);
    } finally {
      if (isDocx) setIsDownloadingDocx(false);
      else setIsDownloadingPdf(false);
    }
  }

  useEffect(() => {
    if (!user) {
      setReports([]);
      setApplications([]);
      setSelectedReport(null);
      return;
    }
    loadReports();
    loadApplications();
  }, [user?.email]);

  useEffect(() => {
    setSelectedReport((current) => (
      current && reports.some((report) => report.token === current.token)
        ? reports.find((r) => r.token === current.token) || null
        : null
    ));
  }, [reports]);

  const stats = useMemo(() => ({
    total: reports.length,
    ready: reports.filter((report) => report.status !== "revision_requested").length,
    revisionCount: reports.filter((report) => report.status === "revision_requested").length,
    applications: applications.length,
  }), [reports, applications]);

  async function loadReports() {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/reports");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Raporlar alınamadı.");
      setReports(data.reports || []);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadApplications() {
    setIsApplicationsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/applications");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Başvuru takip kartları alınamadı.");
      setApplications(data.applications || []);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setIsApplicationsLoading(false);
    }
  }

  async function updateApplicationStatus(application, status) {
    setError("");
    try {
      const response = await fetch(`/api/applications/${encodeURIComponent(application.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Başvuru durumu güncellenemedi.");
      setApplications((current) => current.map((item) => item.id === application.id ? data.application : item));
    } catch (caughtError) {
      setError(caughtError.message);
    }
  }

  async function handleDownloadPDF(report) {
    setIsDownloading(report.token);
    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(report.token)}.pdf`, {
        headers: report.accessKey ? { "X-Report-Access-Key": report.accessKey } : {},
      });
      if (!response.ok) throw new Error("PDF indirilemedi.");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `vesta-rapor-${safeDate(report.createdAt)}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setIsDownloading("");
    }
  }

  async function submitRevisionRequest(event) {
    event.preventDefault();
    if (!selectedReport) return;
    setRevisionStatus("");
    setError("");
    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(selectedReport.token)}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: revisionMessage }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Revizyon talebi kaydedilemedi.");
      setRevisionMessage("");
      setRevisionStatus("Revizyon talebiniz alındı.");
    } catch (caughtError) {
      setError(caughtError.message);
    }
  }

  if (!user) {
    return (
      <section className="app-shell app-shell--dashboard">
        <div className="auth-required-panel">
          <UserRound size={60} className="auth-required-icon" />
          <h2>Profil Dashboard</h2>
          <p>Rapor geçmişinizi ve revizyon taleplerinizi görmek için Google hesabınızla giriş yapın.</p>
          <button className="primary-button" onClick={onOpenLogin}>Google ile Giriş Yap</button>
        </div>
      </section>
    );
  }

  return (
    <section className="app-shell app-shell--dashboard">
      <aside className="app-aside dashboard-aside">
        <div className="dashboard-profile">
          {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <UserRound size={32} />}
          <div>
            <h1>Profil Dashboard</h1>
            <p>{user.name || user.email}</p>
            <span>{user.email}</span>
          </div>
        </div>
        <div className="dashboard-stat-grid">
          <DashboardStat label="Toplam rapor" value={stats.total} />
          <DashboardStat label="Hazır çıktı" value={stats.ready} />
          <DashboardStat label="Revizyon" value={stats.revisionCount} />
          <DashboardStat label="Başvuru" value={stats.applications} />
        </div>
        <button className="aside-back-btn" onClick={(event) => onNavigate(event, "/app")}>
          <ArrowLeft size={16} />
          Hesaplama Ekranına Dön
        </button>
      </aside>

      <div className="dashboard-panel">
        <div className="dashboard-toolbar">
          <div>
            <h2>Rapor ve dilekçe arşivi</h2>
            <p>Oluşturduğunuz tüm çıktıları görüntüleyebilir, indirebilir ve revizyon talebi açabilirsiniz.</p>
          </div>
          <button className="icon-text-btn" onClick={loadReports} disabled={isLoading}>
            <RefreshCw size={16} className={isLoading ? "spinner" : ""} />
            Yenile
          </button>
        </div>
        {error && <div className="auth-alert auth-alert--error" role="alert">{error}</div>}

        <section className="dashboard-applications">
          <div className="dashboard-applications__head">
            <div>
              <h2>Başvuru Takibi</h2>
              <p>e-Devlet veya SGK işleminden sonra oluşturduğunuz takip kartlarını buradan izleyin.</p>
            </div>
            <button className="icon-text-btn" onClick={(event) => onNavigate(event, "/basvuru")}>
              <ClipboardList size={16} />
              Yeni takip kartı
            </button>
          </div>
          {isApplicationsLoading ? (
            <div className="dashboard-empty dashboard-empty--compact"><Loader2 size={24} className="spinner" />Başvuru kartları yükleniyor...</div>
          ) : applications.length === 0 ? (
            <div className="dashboard-empty dashboard-empty--compact"><ClipboardList size={34} /><strong>Henüz başvuru takibi yok</strong><span>Başvuruya Hazırla sayfasından ilk takip kartınızı oluşturabilirsiniz.</span></div>
          ) : (
            <div className="application-tracking-list">
              {applications.map((application) => (
                <article className="application-tracking-card" key={application.id}>
                  <div>
                    <span className="application-tracking-card__kicker">{formatDate(application.submittedAt || application.createdAt)}</span>
                    <h3>{application.applicationType}</h3>
                    <p>{application.note || application.documentSummary || "Başvuru takip notu yok."}</p>
                    <small>
                      Evrak no: {application.officialReference || "Yok"} · Barkod: {application.barcode || "Yok"}
                    </small>
                  </div>
                  <label>
                    Durum
                    <select
                      className="application-status-select"
                      value={application.status}
                      onChange={(event) => updateApplicationStatus(application, event.target.value)}
                    >
                      {Object.entries(applicationStatusLabels).map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="dashboard-content-grid" style={{ display: "block" }}>
          {selectedReport ? (
            <div className="dashboard-detail" style={{ width: "100%", maxWidth: "100%" }}>
              <button 
                type="button" 
                className="secondary-button back-to-list-btn" 
                style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px", background: "var(--paper)", border: "1px solid var(--line)", color: "var(--navy)", padding: "10px 16px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }} 
                onClick={() => setSelectedReport(null)}
              >
                <ArrowLeft size={16} /> Listeye Geri Dön
              </button>

              <div className="dashboard-detail-header">
                <div>
                  <span className="dashboard-detail-kicker"><CheckCircle2 size={15} /> Rapor hazır</span>
                  <h2>{selectedReport.serviceType || selectedReport.title}</h2>
                  <span>{formatDate(selectedReport.createdAt || selectedReport.date)}</span>
                </div>
                <button className="primary-button pdf-download-btn" onClick={() => handleDownloadPDF(selectedReport)}>
                  <Download size={16} /> PDF İndir
                </button>
              </div>
              <MarkdownPreview text={selectedReport.report.split("## Dilekçe Taslağı")[0].trim()} />

              {selectedReport.report.includes("## Dilekçe Taslağı") && (
                <div className="petition-preview-section" style={{ marginTop: "30px", borderTop: "1px solid var(--line)", paddingTop: "24px" }}>
                  <h3 style={{ fontSize: "1.2rem", color: "var(--navy)", marginBottom: "14px", fontFamily: "Playfair Display, serif", fontWeight: 700 }}>Oluşturulan Resmi Dilekçe</h3>
                  <p style={{ fontSize: "0.85rem", color: "var(--muted)", marginBottom: "12px" }}>Aşağıdaki dilekçe taslağını düzenleyebilir, PDF veya Word formatında indirebilirsiniz.</p>
                  <textarea
                    className="petition-preview-textarea"
                    value={editedPetition}
                    onChange={(e) => {
                      setEditedPetition(e.target.value);
                      setSaveStatus("");
                    }}
                    rows={12}
                    style={{ width: "100%", padding: "18px", fontFamily: "Courier New, Courier, monospace", fontSize: "0.9rem", lineHeight: "1.5", background: "var(--white)", border: "1px solid var(--line)", borderRadius: "10px", boxSizing: "border-box", color: "var(--ink)" }}
                  />
                  <div className="petition-actions-container" style={{ marginTop: "16px", marginBottom: "20px", display: "grid", gap: "16px" }}>
                    <button 
                      type="button" 
                      onClick={handleSavePetition} 
                      className="primary-button save-petition-btn" 
                      style={{ background: "var(--navy)", color: "var(--white)", border: "none", padding: "12px", borderRadius: "8px", fontWeight: "bold", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer", width: "100%" }} 
                      disabled={isSavingPetition}
                    >
                      {isSavingPetition ? <Loader2 size={16} className="spinner" /> : <CheckCircle2 size={16} />} Değişiklikleri Kaydet
                    </button>
                    {saveStatus && <p style={{ margin: 0, color: "var(--success)", fontWeight: "bold", fontSize: "0.9rem", textAlign: "center" }}>{saveStatus}</p>}
                    
                    <div className="petition-downloads" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                      <button type="button" onClick={() => handleDownloadPetition("pdf")} className="download-btn pdf" style={{ background: "#dc2626", color: "var(--white)", border: "none", padding: "12px", borderRadius: "8px", fontWeight: "bold", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer" }} disabled={isDownloadingPdf}>
                        {isDownloadingPdf ? <Loader2 size={16} className="spinner" /> : <Download size={16} />} PDF Olarak İndir
                      </button>
                      <button type="button" onClick={() => handleDownloadPetition("docx")} className="download-btn word" style={{ background: "#2563eb", color: "var(--white)", border: "none", padding: "12px", borderRadius: "8px", fontWeight: "bold", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer" }} disabled={isDownloadingDocx}>
                        {isDownloadingDocx ? <Loader2 size={16} className="spinner" /> : <Download size={16} />} Word (DOCX) Olarak İndir
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <form className="revision-form" onSubmit={submitRevisionRequest}>
                <label htmlFor="revision-message">
                  Revizyon talebi
                  <textarea
                    id="revision-message"
                    value={revisionMessage}
                    onChange={(event) => setRevisionMessage(event.target.value)}
                    placeholder="Raporda değişmesini veya yeniden değerlendirilmesini istediğiniz noktayı yazın."
                    minLength={10}
                    required
                  />
                </label>
                <button className="primary-button" type="submit"><MessageSquareText size={16} />Revizyon Talep Et</button>
                {revisionStatus && <p className="revision-success">{revisionStatus}</p>}
              </form>
            </div>
          ) : (
            <div className="dashboard-report-list" style={{ gridColumn: "span 2" }}>
              {isLoading ? (
                <div className="dashboard-empty"><Loader2 size={28} className="spinner" />Raporlar yükleniyor...</div>
              ) : reports.length === 0 ? (
                <div className="dashboard-empty"><FileText size={42} /><strong>Henüz rapor yok</strong><span>İlk analiz veya hesaplama çıktınız burada görünecek.</span></div>
              ) : reports.map((report) => (
                <article 
                  className="dashboard-report-row" 
                  key={report.token} 
                  onClick={() => setSelectedReport(report)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="dashboard-report-row__icon" aria-hidden="true">
                    <FileText size={18} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="dashboard-report-row__top">
                      <h3>{report.serviceType || report.title}</h3>
                      <span className={report.status === "revision_requested" ? "report-status-chip is-revision" : "report-status-chip"}>
                        {report.status === "revision_requested" ? "Revizyon" : "Hazır"}
                      </span>
                    </div>
                    <span className="dashboard-report-row__date"><Calendar size={14} />{formatDate(report.createdAt || report.date)}</span>
                    <p>{getReportPreview(report)}</p>
                  </div>
                  <div className="dashboard-row-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="action-btn view-btn" title="Raporu Görüntüle" onClick={() => setSelectedReport(report)}><Eye size={16} /></button>
                    <button className="action-btn pdf-btn" title="PDF İndir" onClick={() => handleDownloadPDF(report)} disabled={isDownloading === report.token}>
                      {isDownloading === report.token ? <Loader2 size={16} className="spinner" /> : <Download size={16} />}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function DashboardStat({ label, value }) {
  return <div className="dashboard-stat"><strong>{value}</strong><span>{label}</span></div>;
}

function MarkdownPreview({ text }) {
  const lines = normalizeReportMarkdown(text);

  return (
    <div className="report-markdown-view dashboard-markdown">
      {lines.map((line, index) => {
        if (line.startsWith("# ")) return <h2 key={index}>{line.slice(2)}</h2>;
        if (line.startsWith("## ")) return <h3 key={index}>{line.slice(3)}</h3>;
        if (line.startsWith("### ")) return <h4 key={index}>{line.slice(4)}</h4>;
        if (line.startsWith("- ") || line.startsWith("* ")) return <li key={index} className="report-list-item">{line.slice(2)}</li>;
        if (!line.trim()) return <br key={index} />;
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}

function getReportPreview(report) {
  const text = stripMarkdown(report.summary || report.report || "Rapor hazır.");
  return text.length > 180 ? `${text.slice(0, 177).trim()}...` : text;
}

function stripMarkdown(value) {
  return String(value || "")
    .replace(/^#+\s+/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeReportMarkdown(text) {
  const sourceItems = [];
  let inSources = false;
  const lines = String(text || "Rapor içeriği görüntülenemiyor.")
    .split("\n")
    .flatMap((line) => {
      if (/^##\s+Dayanaklar/i.test(line.trim())) {
        inSources = true;
        return [line];
      }

      if (inSources && /^##\s+/.test(line.trim())) {
        inSources = false;
      }

      if (inSources && (line.startsWith("- ") || line.startsWith("* "))) {
        sourceItems.push(line.slice(2));
        return [];
      }

      return [line];
    });

  if (!sourceItems.length) return lines;

  const sourceHeaderIndex = lines.findIndex((line) => /^##\s+Dayanaklar/i.test(line.trim()));
  const cleanedSources = cleanReportSources(sourceItems).map((source) => `- ${source}`);
  return [
    ...lines.slice(0, sourceHeaderIndex + 1),
    ...cleanedSources,
    ...lines.slice(sourceHeaderIndex + 1),
  ];
}

function formatDate(value) {
  if (!value) return "Tarih yok";
  return new Date(value).toLocaleString("tr-TR");
}

function safeDate(value) {
  return value ? String(value).slice(0, 10) : "analiz";
}
