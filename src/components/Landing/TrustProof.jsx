import React from "react";
import { Archive, FileDown, RefreshCw, ShieldCheck } from "lucide-react";

const proofItems = [
  ["Google ile giriş", "Güvenli oturum", ShieldCheck],
  ["Rapor arşivi", "Hesaba bağlı kayıt", Archive],
  ["Dilekçe indir", "Hazır çıktı", FileDown],
  ["Revizyon iste", "Düzeltme takibi", RefreshCw],
];

export function TrustProof() {
  return (
    <section className="trust-proof" aria-label="Vesta güven ve ürün kanıtları">
      <div className="trust-proof__grid">
        {proofItems.map(([title, text, Icon]) => (
          <article className="trust-proof__item" key={title}>
            <Icon size={23} aria-hidden="true" />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="trust-proof__note">
        <strong>Resmi SGK kararı yerine geçmez.</strong>
        <span>
          Vesta ön değerlendirme ve yol haritası üretir; veri işleme detayları için
          <a href="/kvkk"> KVKK metnini inceleyin</a>.
        </span>
      </div>
    </section>
  );
}
