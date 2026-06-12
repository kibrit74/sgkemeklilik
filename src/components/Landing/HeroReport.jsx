import React from "react";
import { VestaLogo } from "../VestaLogo";

export function HeroReport() {
  return (
    <div className="hero-report" id="ornek-rapor" aria-label="Vesta analiz raporu önizlemesi">
      <div className="document document--back">
        <span>HİZMET DÖKÜMÜ</span>
      </div>
      <div className="document document--middle">
        <span>SAĞLIK KURULU RAPORU</span>
      </div>
      <div className="document document--front">
        <VestaLogo compact />
        <div className="document-tabs" aria-hidden="true">
          <span>Analiz</span>
          <span>Dilekçe</span>
        </div>
        <strong>VESTA ANALİZ RAPORU</strong>
        <div className="report-summary">
          <span>Ön değerlendirme</span>
          <b>Eksik belge ve prim riski kontrol edilmeli</b>
        </div>
        <ol className="report-checklist">
          <li>
            <span>Uygunluk</span>
            <b>Ön koşullar incelendi</b>
          </li>
          <li>
            <span>Eksik prim</span>
            <b>Tamamlama yolu çıkarıldı</b>
          </li>
          <li>
            <span>Risk</span>
            <b>Rapor süresi ve oran notu</b>
          </li>
          <li>
            <span>Yol haritası</span>
            <b>Başvuru ve itiraz adımları</b>
          </li>
        </ol>
        <a className="report-preview-link" href="#ornek-rapor">Örnek raporu görüntüle</a>
        <small>Dijital ön değerlendirme, resmi SGK kararı değildir</small>
      </div>
    </div>
  );
}
