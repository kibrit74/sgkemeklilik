import React, { useState, useEffect } from "react";
import { FileText, Download, Calendar, Eye, Trash2, ArrowLeft, Loader2 } from "lucide-react";

export function HistoryPage({ user, onNavigate }) {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [isDownloading, setIsDownloading] = useState(null);

  useEffect(() => {
    if (user) {
      const savedReports = JSON.parse(localStorage.getItem(`vesta_reports_${user}`) || "[]");
      savedReports.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
      setReports(savedReports);
    } else {
      setReports([]);
    }
  }, [user]);

  const handleDownloadPDF = async (report, idx) => {
    if (!report.token || !report.accessKey) {
      alert("Bu eski rapor güvenli PDF erişim anahtarı içermiyor. Lütfen analizi yeniden oluşturun.");
      return;
    }

    const downloadId = idx === "detail" ? "detail" : report.token || idx;
    setIsDownloading(downloadId);
    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(report.token)}.pdf`, {
        headers: {
          "X-Report-Access-Key": report.accessKey,
        },
      });

      if (!response.ok) throw new Error("PDF indirilemedi.");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vesta-emeklilik-raporu-${report.date || "analiz"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("PDF indirme sırasında bir hata oluştu: " + err.message);
    } finally {
      setIsDownloading(null);
    }
  };

  const handleDeleteReport = (idx) => {
    if (window.confirm("Bu raporu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.")) {
      const updated = [...reports];
      updated.splice(idx, 1);
      setReports(updated);
      localStorage.setItem(`vesta_reports_${user}`, JSON.stringify(updated));
    }
  };

  if (!user) {
    return (
      <section className="app-shell app-shell--history-auth-required">
        <div className="auth-required-panel">
          <FileText size={64} className="auth-required-icon" />
          <h2>Giriş Yapmanız Gerekiyor</h2>
          <p>Geçmiş raporlarınızı görüntülemek ve indirmek için lütfen üye girişi yapın.</p>
          <button className="primary-button" onClick={() => {
            const loginBtn = document.querySelector(".desktop-auth-section .login-btn");
            if (loginBtn) loginBtn.click();
          }}>
            Giriş Yap / Üye Ol
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="app-shell app-shell--history">
      <aside className="app-aside">
        <h1>Rapor Geçmişiniz</h1>
        <p>Hesabınızda kayıtlı olan geçmiş emeklilik ve mevzuat analiz raporlarınıza buradan ulaşabilirsiniz.</p>
        <button className="aside-back-btn" onClick={(e) => onNavigate(e, "/app")}>
          <ArrowLeft size={16} />
          Hesaplama Ekranına Dön
        </button>
      </aside>

      <div className="history-panel">
        {selectedReport ? (
          <div className="report-detail-view">
            <button className="back-to-list-btn" onClick={() => setSelectedReport(null)}>
              <ArrowLeft size={16} />
              Listeye Geri Dön
            </button>
            <div className="report-detail-header">
              <div>
                <h2>{selectedReport.serviceType}</h2>
                <div className="report-meta">
                  <Calendar size={14} />
                  <span>{new Date(selectedReport.createdAt || selectedReport.date).toLocaleString("tr-TR")}</span>
                </div>
              </div>
              <button
                className="primary-button pdf-download-btn"
                onClick={() => handleDownloadPDF(selectedReport, "detail")}
                disabled={isDownloading !== null}
              >
                {isDownloading === "detail" ? (
                  <>
                    <Loader2 size={16} className="spinner" />
                    İndiriliyor...
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    PDF Olarak İndir
                  </>
                )}
              </button>
            </div>
            <hr className="report-divider" />
            <div className="report-content-body">
              {selectedReport.report ? (
                <div className="report-markdown-view">
                  {selectedReport.report.split("\n").map((line, i) => {
                    if (line.startsWith("# ")) return <h2 key={i}>{line.substring(2)}</h2>;
                    if (line.startsWith("## ")) return <h3 key={i}>{line.substring(3)}</h3>;
                    if (line.startsWith("### ")) return <h4 key={i}>{line.substring(4)}</h4>;
                    if (line.startsWith("- ") || line.startsWith("* ")) return <li key={i} className="report-list-item">{line.substring(2)}</li>;
                    if (line.trim() === "") return <br key={i} />;
                    return <p key={i}>{line}</p>;
                  })}
                </div>
              ) : (
                <p className="no-content-warning">Rapor içeriği görüntülenemiyor.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="reports-list-container">
            <h2>Kayıtlı Analiz Raporlarınız</h2>
            {reports.length === 0 ? (
              <div className="empty-reports-state">
                <FileText size={48} className="empty-icon" />
                <p>Henüz kayıtlı bir raporunuz bulunmuyor.</p>
                <span>Belge analizlerinizi veya normal emeklilik hesaplama sonuçlarınızı geçmişinize kaydederek dilediğiniz an inceleyebilirsiniz.</span>
                <button className="primary-button" onClick={(e) => onNavigate(e, "/app")}>
                  Hemen Analiz Başlat
                </button>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Tarih</th>
                      <th>Analiz Türü</th>
                      <th>Durum</th>
                      <th className="text-right">Aksiyonlar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report, idx) => (
                      <tr key={report.token || idx}>
                        <td className="report-date-cell">
                          <Calendar size={14} className="cell-icon" />
                          {new Date(report.createdAt || report.date).toLocaleDateString("tr-TR")}
                        </td>
                        <td className="report-title-cell">{report.serviceType}</td>
                        <td>
                          <span className="badge badge--success">Hazır</span>
                        </td>
                        <td className="text-right actions-cell">
                          <button className="action-btn view-btn" title="Raporu Oku" onClick={() => setSelectedReport(report)}>
                            <Eye size={16} />
                          </button>
                          <button
                            className="action-btn pdf-btn"
                            title="PDF İndir"
                            disabled={isDownloading === (report.token || idx)}
                            onClick={() => handleDownloadPDF(report, idx)}
                          >
                            {isDownloading === (report.token || idx) ? (
                              <Loader2 size={16} className="spinner" />
                            ) : (
                              <Download size={16} />
                            )}
                          </button>
                          <button className="action-btn delete-btn" title="Raporu Sil" onClick={() => handleDeleteReport(idx)}>
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
