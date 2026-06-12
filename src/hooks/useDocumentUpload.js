import { useState } from "react";

const shouldUseBackendApi = true;

export function useDocumentUpload() {
  const [documents, setDocuments] = useState([]);
  const [uploadToken, setUploadToken] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");

  function handleSelectedFiles(fileList, hasLockedDocuments) {
    if (hasLockedDocuments) return;

    setUploadError("");
    setUploadStatus("");

    const selectedFiles = Array.from(fileList || []);
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    const validFiles = [];
    const rejectedFiles = [];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
        rejectedFiles.push(file.name);
      } else {
        validFiles.push(file);
      }
    }

    if (rejectedFiles.length > 0) {
      setUploadError(`Bu dosyalar kabul edilmedi: ${rejectedFiles.join(", ")}. PDF, JPG veya PNG ve en fazla 10MB olmalı.`);
    }

    setDocuments((current) => [...current, ...validFiles].slice(0, 4));
  }

  function removeDocument(indexToRemove, hasLockedDocuments) {
    if (hasLockedDocuments) return;

    setUploadStatus("");
    setDocuments((current) => current.filter((_, index) => index !== indexToRemove));
  }

  async function uploadDocuments({ throwOnError = false } = {}) {
    if (documents.length === 0 || isUploading) return;

    setIsUploading(true);
    setUploadError("");
    setUploadStatus("");

    try {
      if (!shouldUseBackendApi) {
        const uploadedNames = documents.map((document) => document.name).join(", ");
        const localToken = `local_${Date.now()}`;

        setUploadToken(localToken);
        setUploadStatus(`${documents.length} belge yüklendi. Analizde bu belgeler dikkate alınacak.`);
        return { token: localToken, uploadedNames };
      }

      const payload = new FormData();

      for (const document of documents) {
        payload.append("documents", document);
      }

      const response = await fetch("/api/documents", {
        method: "POST",
        body: payload,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Belgeler yüklenemedi.");
      }

      const uploadedNames = (data.documents || []).map((document) => document.originalName).join(", ");
      const documentSummaries = (data.documents || [])
        .map((document) => document.summary)
        .filter(Boolean)
        .join("\n");

      setUploadToken(data.token || "");
      setUploadStatus(`${data.documents?.length || documents.length} belge yüklendi. Analizde bu belgeler dikkate alınacak.`);
      return { token: data.token || "", uploadedNames, documentSummaries };
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : "Belgeler yüklenemedi.";
      setUploadError(message);
      if (throwOnError) {
        throw new Error(message);
      }
    } finally {
      setIsUploading(false);
    }
  }

  function resetUpload() {
    setDocuments([]);
    setUploadToken("");
    setUploadError("");
    setUploadStatus("");
  }

  return {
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
    setUploadStatus,
    setUploadError,
  };
}
