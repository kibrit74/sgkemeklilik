import React, { useEffect } from "react";
import { Play, Sparkles } from "lucide-react";
import { useAnalysis } from "../../hooks/useAnalysis";
import { useDocumentUpload } from "../../hooks/useDocumentUpload";
import { DocumentUpload } from "./DocumentUpload";
import { ModelError } from "./ModelError";
import { ModelReport } from "./ModelReport";
import { EmptyModelState } from "./EmptyModelState";
import { shouldShowBorrowingOptions, shouldShowDisabilityLevel } from "../../lib/analysisFieldRules.js";

export function CalculatorPage({ user }) {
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
  } = useDocumentUpload();

  const {
    form,
    analysis,
    isAnalyzing,
    error,
    hasLockedDocuments,
    updateForm,
    submitAnalysis,
    setError,
  } = useAnalysis();

  const hasDocument = (documents && documents.length > 0) || uploadToken;
  const isNormalRetirementAnalysis = form.serviceType === "Normal emeklilik hesaplama";
  const showDisabilityLevel = shouldShowDisabilityLevel(form.serviceType);
  const showBorrowingOptions = shouldShowBorrowingOptions(form.serviceType);

  const handleSubmit = (event) => {
    if (event) {
      event.preventDefault();
    }
    submitAnalysis({
      event,
      documents,
      uploadToken,
      uploadDocuments,
      userId: user,
    });
  };

  // Auto-save LLM analysis report to history if user is logged in
  useEffect(() => {
    if (analysis && user) {
      try {
        const savedReports = JSON.parse(localStorage.getItem(`vesta_reports_${user}`) || "[]");
        // Avoid duplicate saves
        const reportToken = analysis.token || "analysis_" + Date.now();
        const exists = savedReports.some((r) => r.token === reportToken);
        
        if (!exists) {
          const reportTitle = form.serviceType || "Engelli emeklilik analizi";
          const newReport = {
            token: reportToken,
            accessKey: analysis.accessKey || "",
            serviceType: reportTitle,
            date: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            report: analysis.report || "Analiz raporu boş.",
            summary: analysis.summary || "Mevzuat analizi tamamlandı.",
          };
          savedReports.push(newReport);
          localStorage.setItem(`vesta_reports_${user}`, JSON.stringify(savedReports));
        }
      } catch (e) {
        console.error("Geçmişe otomatik kaydetme hatası:", e);
      }
    }
  }, [analysis, user, form.serviceType]);

  return (
    <section className="app-shell app-shell--calculator">
      <aside className="app-aside">
        <h1>Emeklilik Hesaplama & Analiz</h1>
        <p>Vesta akıllı hesaplama ve mevzuat analiz sistemine hoş geldiniz. Tercihinize göre belge yükleyerek detaylı rapor alabilir ya da sadece form bilgileriyle anlık emeklilik sorgulaması yapabilirsiniz.</p>
        
        <div className="analysis-mode-note">
          <Sparkles size={16} aria-hidden="true" />
          Mevzuat, belge ve normal emeklilik hesaplaması tek model analizinde değerlendirilir.
        </div>

      </aside>

      <div className="app-panel">
        <div className="disability-calculator-view">
            <form className="analysis-form" onSubmit={handleSubmit}>
              <div className="manual-fields field-wide" aria-label="Manuel analiz bilgileri">
                <label className="field-wide">
                  Analiz türü
                  <select name="serviceType" value={form.serviceType} onChange={updateForm}>
                    <option value="Engelli emeklilik analizi">Engelli emeklilik analizi</option>
                    <option value="Normal emeklilik hesaplama">Normal emeklilik hesaplama</option>
                    <option value="Maluliyet değerlendirmesi">Maluliyet değerlendirmesi</option>
                    <option value="SGK red itiraz ön analizi">SGK red itiraz ön analizi</option>
                    <option value="Eksik prim tamamlama planı">Eksik prim tamamlama planı</option>
                  </select>
                </label>
                <label>
                  Doğum tarihi
                  <input
                    name="birthDate"
                    type="date"
                    value={form.birthDate}
                    onChange={updateForm}
                    required={!hasDocument && isNormalRetirementAnalysis}
                  />
                </label>
                <label>
                  Cinsiyet
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={updateForm}
                    required={!hasDocument && isNormalRetirementAnalysis}
                  >
                    <option value="">Seçiniz</option>
                    <option value="Kadin">Kadın</option>
                    <option value="Erkek">Erkek</option>
                  </select>
                </label>
                <label>
                  Sigorta başlangıcı
                  <input 
                    name="insuranceStartDate" 
                    type="date" 
                    value={form.insuranceStartDate} 
                    onChange={updateForm} 
                    required={!hasDocument}
                  />
                </label>
                <label>
                  Sigorta kapsamı
                  <select 
                    name="insuranceType" 
                    value={form.insuranceType} 
                    onChange={updateForm}
                    required={!hasDocument}
                  >
                    <option value="">Seçiniz</option>
                    <option value="4A">4A</option>
                    <option value="4B">4B</option>
                    <option value="4C">4C</option>
                  </select>
                </label>
                <label>
                  Prim gün sayısı
                  <input 
                    name="premiumDays" 
                    type="number" 
                    min="0" 
                    value={form.premiumDays} 
                    onChange={updateForm} 
                    required={!hasDocument}
                  />
                </label>
                {showDisabilityLevel && (
                  <label>
                    Rapor oranı / derece
                    <select name="disabilityLevel" value={form.disabilityLevel} onChange={updateForm}>
                      <option value="">Seçiniz</option>
                      <option value="mild">%40 - %49 (Hafif)</option>
                      <option value="moderate">%50 - %59 (Orta)</option>
                      <option value="severe">%60 ve üzeri (Ağır)</option>
                      <option value="">Rapor oranı yok</option>
                    </select>
                  </label>
                )}
              </div>

              {showBorrowingOptions && (
                <fieldset className="borrowing-options field-wide">
                  <legend>Borçlanma seçenekleri (isteğe bağlı)</legend>
                  <label>
                    Askerlik borçlanması (gün)
                    <input
                      name="armyDays"
                      type="number"
                      min="0"
                      placeholder="Gün sayısı"
                      value={form.armyDays}
                      onChange={updateForm}
                    />
                  </label>
                  <label className="checkbox-field">
                    <input
                      name="priorArmy"
                      type="checkbox"
                      checked={form.priorArmy}
                      onChange={updateForm}
                    />
                    Askerlik sigorta başlangıcından önce yapıldı
                  </label>
                  <label>
                    Doğum borçlanması (gün)
                    <input
                      name="birthDays"
                      type="number"
                      min="0"
                      placeholder="Gün sayısı"
                      value={form.birthDays}
                      onChange={updateForm}
                    />
                  </label>
                  <p>Model, normal emeklilik veya eksik prim analizinde bu bilgileri mevzuatla birlikte değerlendirir.</p>
                </fieldset>
              )}

              <DocumentUpload
                documents={documents}
                isUploading={isUploading}
                uploadError={uploadError}
                uploadStatus={uploadStatus}
                uploadToken={uploadToken}
                hasLockedDocuments={hasLockedDocuments}
                handleSelectedFiles={handleSelectedFiles}
                removeDocument={removeDocument}
                uploadDocuments={uploadDocuments}
                isDragging={isDragging}
                setIsDragging={setIsDragging}
              />

              <label className="field-wide">
                Belge / rapor özeti
                <textarea
                  name="documentSummary"
                  value={form.documentSummary}
                  onChange={updateForm}
                  placeholder="Opsiyonel: Belgeden özellikle dikkat edilmesini istediğiniz tarih, oran veya ret gerekçesini yazın."
                />
              </label>
              <label className="field-wide">
                Modele sorunuz
                <textarea name="question" value={form.question} onChange={updateForm} />
              </label>
              <button className="primary-button analysis-submit" type="submit" disabled={isAnalyzing}>
                <Play size={17} aria-hidden="true" />
                {isAnalyzing ? "Belgeler ve mevzuat hazırlanıyor..." : "Hesapla"}
              </button>
            </form>
            {error && <ModelError message={error} />}
            {analysis ? <ModelReport analysis={analysis} /> : <EmptyModelState />}
          </div>
      </div>
    </section>
  );
}
