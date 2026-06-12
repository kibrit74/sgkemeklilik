import { useState, useEffect } from "react";
import { normalizeAnalysisFormForType } from "../lib/analysisFieldRules.js";

const shouldUseBackendApi = true;

const defaultAnalysisForm = {
  serviceType: "Engelli emeklilik analizi",
  birthDate: "",
  gender: "",
  insuranceStartDate: "",
  insuranceType: "",
  premiumDays: "",
  armyDays: "",
  priorArmy: false,
  birthDays: "",
  disabilityLevel: "",
  documentSummary: "",
  question: "",
};

function buildAnalysisRequestProfile(profile, { uploadedNames = "" } = {}) {
  const documentSummary = [
    String(profile.documentSummary || "").trim(),
    uploadedNames ? `Yüklenen belgeler: ${uploadedNames}` : "",
  ].filter(Boolean).join("\n\n");

  return { ...profile, documentSummary };
}

export function useAnalysis() {
  const [form, setForm] = useState(defaultAnalysisForm);
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setAnalysis(null);
  }, []);

  function updateForm(event) {
    const { name, value } = event.target;
    
    // Faz 4: Client-side validation için prim günü negatif kontrolü
    let parsedValue = value;
    if (name === "premiumDays" || name === "armyDays" || name === "birthDays") {
      if (value !== "") {
        parsedValue = Math.max(0, Number(value));
      }
    }
    if (event.target.type === "checkbox") {
      parsedValue = event.target.checked;
    }

    setForm((current) => {
      const nextForm = {
        ...current,
        [name]: parsedValue,
      };

      return name === "serviceType" ? normalizeAnalysisFormForType(nextForm) : nextForm;
    });
  }

  async function submitAnalysis({ event, documents, uploadToken, uploadDocuments, userId = "" }) {
    if (event) event.preventDefault();

    // Eğer belge yüklenmemişse manuel alanları zorunlu kıl
    const hasDocument = (documents && documents.length > 0) || uploadToken;
    const isNormalRetirementAnalysis = form.serviceType === "Normal emeklilik hesaplama";
    if (!hasDocument) {
      if (isNormalRetirementAnalysis && !form.birthDate) {
        setError("Normal emeklilik hesabı için doğum tarihini giriniz veya analiz için bir belge yükleyiniz.");
        return;
      }
      if (isNormalRetirementAnalysis && !form.gender) {
        setError("Normal emeklilik hesabı için cinsiyeti seçiniz veya analiz için bir belge yükleyiniz.");
        return;
      }
      if (!form.insuranceStartDate) {
        setError("Lütfen sigorta başlangıç tarihini giriniz veya analiz için bir belge yükleyiniz.");
        return;
      }
      if (!form.insuranceType) {
        setError("Lütfen sigorta kapsamını (4A/4B/4C) seçiniz veya analiz için bir belge yükleyiniz.");
        return;
      }
      if (form.premiumDays === "" || form.premiumDays === undefined) {
        setError("Lütfen prim gün sayısını giriniz veya analiz için bir belge yükleyiniz.");
        return;
      }
    }


    setIsAnalyzing(true);
    setAnalysis(null);
    setError("");

    try {
      let requestForm = buildAnalysisRequestProfile(form);
      let requestUploadToken = uploadToken;

      if (!shouldUseBackendApi) {
        setError("Analiz için backend API ve model bağlantısı gerekir. Uygulamayı backend üzerinden açın.");
        return;
      }

      // Eğer yüklenmemiş gerçek belgeler varsa önce yükle
      if (documents.length > 0 && !uploadToken) {
        const uploadResult = await uploadDocuments({ throwOnError: true });
        requestForm = buildAnalysisRequestProfile(form, {
          uploadedNames: uploadResult?.uploadedNames || "",
        });
        requestUploadToken = uploadResult?.token || requestUploadToken;
      }

      const response = await fetch("/api/llm/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestForm, uploadToken: requestUploadToken || undefined, userId: userId || undefined }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Model analizi tamamlanamadı.");
        return;
      }

      if (data.error) {
        setAnalysis(null);
        setError(data.error);
        return;
      }

      setAnalysis(data);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Model analizi tamamlanamadı.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  return {
    form,
    analysis,
    isAnalyzing,
    error,
    hasLockedDocuments: false,
    updateForm,
    submitAnalysis,
    setError,
  };
}
