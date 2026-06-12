import React, { useState } from "react";
import {
  ArrowRight,
  ShieldCheck,
  CalendarClock,
  HeartPulse,
  FileCheck2,
  HandCoins,
  Scale,
  UploadCloud,
  CircleCheck,
  ChevronRight,
  CircleHelp,
  Plus,
} from "lucide-react";
import { HeroReport } from "./HeroReport";
import { TrustProof } from "./TrustProof";
import { SectionTitle } from "../SectionTitle";

const useCases = [
  ["Engelli emeklilik", "Uygunluk gör", ShieldCheck],
  ["Malulen emeklilik", "Ön kontrol", HeartPulse],
  ["Normal / EYT", "Tarih hesabı", CalendarClock],
  ["SGK ret itirazı", "Dilekçe yolu", Scale],
  ["Rapor uygunluğu", "Rapor incele", FileCheck2],
  ["Eksik prim", "Tamamlama planı", HandCoins],
];

const processSteps = [
  ["Belge gir", UploadCloud],
  ["Analiz et", FileTextShim],
  ["Riskleri gör", Scale],
  ["Çıktı al", CircleCheck],
];

const faqItems = [
  [
    "Hangi belgeleri yüklemeliyim?",
    "SGK hizmet dökümü, sağlık kurulu raporu, SGK ret kararı veya başvuruya konu dilekçeyi ekleyebilirsiniz. Belge yoksa temel tarih ve prim bilgileriyle ön analiz yapılır.",
  ],
  [
    "Normal emeklilik hesabı formülle mi yapılır?",
    "Hayır. Normal emeklilik seçildiğinde bilgileriniz ve varsa belgeleriniz model analizine gider; sonuç hesaplama satırlarıyla birlikte model tarafından üretilir.",
  ],
  [
    "Yüklenen belgeler saklanıyor mu?",
    "Belgeler analiz için geçici işlenir ve işlem sonrasında otomatik temizlik akışına girer. Rapor geçmişi için yalnızca oluşturulan analiz raporu saklanır.",
  ],
  [
    "Sonuç resmi SGK kararı yerine geçer mi?",
    "Hayır. Vesta ön değerlendirme ve yol haritası üretir. Kesin karar SGK, yetkili sağlık kurulu ve resmi başvuru süreciyle oluşur.",
  ],
];

// App.jsx'teki FileText lucide-react ikonu
import { FileText as FileTextIcon } from "lucide-react";
function FileTextShim(props) {
  return <FileTextIcon {...props} />;
}

export function LandingPage({ onNavigate, user }) {
  const appTarget = user ? "/app" : "/login";
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <>
      <section className="hero" id="hero">
        <div className="hero__copy">
          <h1>
            SGK emeklilik durumunuzu <span>netleştirin.</span>
          </h1>
          <p>
            Rapor, prim ve başvuru bilgilerinizi analiz edin; çıktılarınızı
            profilinizde saklayın.
          </p>
          <div className="hero-actions">
            <a className="primary-button primary-button--dark" href={appTarget} onClick={(event) => onNavigate(event, appTarget)}>
              Analize Başla <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a className="secondary-link" href="#ornek-rapor">
              Örnek Raporu Gör <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
        <HeroReport />
      </section>

      <TrustProof />

      <section className="service-section">
        <SectionTitle title="Durumunuzu seçin" text="Vesta, emeklilik ve SGK itiraz sürecini kısa bir analiz akışına indirir." />
        <div className="use-case-grid">
          {useCases.map(([title, action, Icon]) => (
            <article className="use-case-card" key={title}>
              <Icon size={28} aria-hidden="true" />
              <h3>{title}</h3>
              <span>{action}</span>
              <ChevronRight size={22} aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section className="process">
        <SectionTitle title="Platform nasıl çalışır?" text="Dört adımda analiz, çıktı ve takip." />
        <div className="process-line">
          {processSteps.map(([title, Icon], index) => (
            <article className="process-step" key={title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <Icon size={30} aria-hidden="true" />
              <h3>{title}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="faq">
        <div className="faq__heading">
          <CircleHelp size={34} aria-hidden="true" />
          <div>
            <h2>Sık sorulan sorular</h2>
            <p>Kısa cevapları açarak inceleyin.</p>
          </div>
        </div>
        <div className="faq__list">
          {faqItems.map(([question, answer], index) => (
            <article className="faq__item" key={question}>
              <button
                className="faq-toggle"
                type="button"
                aria-expanded={openFaq === index}
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
              >
                <span>{question}</span>
                <Plus size={20} aria-hidden="true" />
              </button>
              {openFaq === index && <p>{answer}</p>}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
