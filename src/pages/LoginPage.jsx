import React from "react";
import { ArrowRight, FileText, ShieldCheck, Sparkles } from "lucide-react";
import { googleAuthUrl } from "../lib/authUrl.js";
import { GoogleIcon } from "../components/GoogleIcon.jsx";
import { VestaLogo } from "../components/VestaLogo.jsx";

export function LoginPage() {
  return (
    <section className="login-page">
      <div className="login-page__panel">
        <div className="login-page__brand">
          <VestaLogo compact />
          <span>Güvenli giriş</span>
        </div>
        <h1>Vesta hesabınıza giriş yapın</h1>
        <p>
          Rapor arşivi, dilekçe çıktıları, indirme bağlantıları ve revizyon talepleri Google hesabınızla korunur.
        </p>
        <a href={googleAuthUrl} className="google-signin-button">
          <GoogleIcon size={20} />
          Google ile Giriş Yap
          <ArrowRight size={17} />
        </a>
      </div>

      <div className="login-page__aside" aria-hidden="true">
        <div className="login-page__metric">
          <ShieldCheck size={22} />
          <span>Oturum korumalı profil</span>
        </div>
        <div className="login-page__metric">
          <FileText size={22} />
          <span>Rapor ve dilekçe arşivi</span>
        </div>
        <div className="login-page__metric">
          <Sparkles size={22} />
          <span>Revizyon takibi</span>
        </div>
      </div>
    </section>
  );
}
