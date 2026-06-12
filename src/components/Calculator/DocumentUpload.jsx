import React from "react";
import { UploadCloud, FileText } from "lucide-react";

export function DocumentUpload({
  documents,
  isUploading,
  uploadError,
  uploadStatus,
  uploadToken,
  hasLockedDocuments,
  handleSelectedFiles,
  removeDocument,
  uploadDocuments,
  isDragging,
  setIsDragging,
}) {
  function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  return (
    <div className="field-wide document-upload">
      <div className="document-upload__head">
        <div>
          <h2>Belgelerinizi yükleyin</h2>
          <p>SGK hizmet dökümü, sağlık kurulu raporu veya ret kararı ekleyebilirsiniz.</p>
        </div>
        <span>PDF, JPG, PNG · Max 10MB</span>
      </div>
      <label
        className={isDragging ? "drop-zone is-dragging" : "drop-zone"}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleSelectedFiles(event.dataTransfer.files, hasLockedDocuments);
        }}
      >
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          multiple
          disabled={hasLockedDocuments}
          onChange={(event) => handleSelectedFiles(event.target.files, hasLockedDocuments)}
        />
        <UploadCloud size={30} aria-hidden="true" />
        <strong>Dosya seçin veya buraya sürükleyin</strong>
        <small>En fazla 4 belge yüklenebilir.</small>
      </label>
      
      {documents.length > 0 && (
        <div className="document-list" aria-label="Seçilen belgeler">
          {documents.map((document, index) => (
            <div className="document-list__item" key={`${document.name}-${document.lastModified}`}>
              <FileText size={18} aria-hidden="true" />
              <span>{document.name}</span>
              <small>{formatFileSize(document.size)}</small>
              <button 
                type="button" 
                disabled={hasLockedDocuments} 
                onClick={() => removeDocument(index, hasLockedDocuments)}
              >
                Kaldır
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="upload-actions">
        <button 
          className="primary-button" 
          type="button" 
          disabled={documents.length === 0 || isUploading || hasLockedDocuments} 
          onClick={uploadDocuments}
        >
          <UploadCloud size={17} aria-hidden="true" />
          {isUploading ? "Belgeler yükleniyor..." : "Belgeleri Yükle"}
        </button>
        {uploadToken && <span>Belgeler güvenli analiz oturumuna eklendi.</span>}
      </div>

      {uploadError && <p className="upload-message upload-message--error">{uploadError}</p>}
      {uploadStatus && <p className="upload-message upload-message--success">{uploadStatus}</p>}
    </div>
  );
}
