import React from "react";
import { googleAuthUrl } from "../../lib/authUrl.js";

const USER_SAFE_MODEL_ERROR = "Analiz şu anda başlatılamıyor. Lütfen birkaç dakika sonra tekrar deneyin; sorun devam ederse destek ekibine bildirin.";

export function ModelError({ message }) {
  const needsGoogleAuth = message.includes("GOOGLE_REFRESH_TOKEN") || message.includes("Google Cloud servis hesabı");
  const displayMessage = sanitizeModelError(message);

  return (
    <article className="model-error">
      <strong>Analiz başlatılamadı</strong>
      <p>{displayMessage}</p>
      {needsGoogleAuth && (
        <a className="primary-button model-error__action" href={googleAuthUrl}>
          Google ile Bağlan
        </a>
      )}
    </article>
  );
}

function sanitizeModelError(message = "") {
  const text = String(message || "").trim();
  if (!text) return USER_SAFE_MODEL_ERROR;
  if (/vertex|gemini|openai|oauth|google cloud|api|token|aiplatform|403|401|yetki|kimlik/i.test(text)) {
    return USER_SAFE_MODEL_ERROR;
  }
  return text;
}
