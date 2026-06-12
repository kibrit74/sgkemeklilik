const ONE_HOUR_MS = 60 * 60 * 1000;

export function getExpiredDocumentIds(documents, now = new Date().toISOString()) {
  const currentTime = new Date(now).getTime();

  return documents
    .filter((document) => currentTime - new Date(document.uploadedAt).getTime() > ONE_HOUR_MS)
    .map((document) => document.id);
}
