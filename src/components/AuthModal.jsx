import React from "react";
import { X, ShieldCheck } from "lucide-react";
import { googleAuthUrl } from "../lib/authUrl.js";
import { GoogleIcon } from "./GoogleIcon.jsx";

export function AuthModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal auth-modal--google" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="auth-close-btn" onClick={onClose} aria-label="Kapat">
          <X size={20} />
        </button>

        <div className="auth-provider-icon">
          <ShieldCheck size={28} />
        </div>
        <h2 id="auth-title" className="auth-title">Google ile güvenli giriş</h2>
        <p className="auth-subtitle">
          Profil dashboard’unuz, raporlarınız, dilekçeleriniz ve revizyon talepleriniz Google hesabınıza bağlı tutulur.
        </p>

        <a href={googleAuthUrl} className="auth-submit-btn auth-google-btn google-signin-button">
          <GoogleIcon size={20} />
          Google ile Giriş Yap
        </a>
      </div>
    </div>
  );
}
