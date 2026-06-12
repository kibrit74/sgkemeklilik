import React from "react";
import { VestaLogo } from "./VestaLogo";

export function Footer({ onNavigate }) {
  const handleNav = (event, path) => {
    event.preventDefault();
    onNavigate(event, path);
  };

  return (
    <footer className="footer-premium">
      <div className="footer-container">
        <div className="footer-columns">
          {/* Column 1: Brand & Socials */}
          <div className="footer-column brand-column">
            <a className="footer-brand" href="/" onClick={(event) => handleNav(event, "/")} aria-label="Vesta ana sayfa">
              <VestaLogo />
            </a>
            <p className="footer-description">
              Yapay zeka teknolojisi ile SGK mevzuatını birleştiren bağımsız, akıllı emeklilik ön değerlendirme ve yol haritası platformu.
            </p>
            <div className="social-links">
              <a href="https://twitter.com/vestasgk" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="Twitter">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              <a href="https://linkedin.com/company/vestasgk" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="LinkedIn">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                </svg>
              </a>
              <a href="https://youtube.com/c/vestasgk" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="YouTube">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.107C19.528 3.545 12 3.545 12 3.545s-7.528 0-9.388.511a3.002 3.002 0 0 0-2.11 2.107C0 8.021 0 12 0 12s0 3.979.502 5.837a3.003 3.003 0 0 0 2.11 2.107c1.86.511 9.388.511 9.388.511s7.528 0 9.388-.511a3.002 3.002 0 0 0 2.11-2.107c.502-1.858.502-5.837.502-5.837s0-3.979-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
              <a href="https://instagram.com/vestasgk" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="Instagram">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Navigation Links */}
          <div className="footer-column">
            <h3 className="footer-column-title">Hızlı Erişim</h3>
            <ul className="footer-links">
              <li>
                <a href="/" onClick={(event) => handleNav(event, "/")}>Ana Sayfa</a>
              </li>
              <li>
                <a href="/app" onClick={(event) => handleNav(event, "/app")}>Emeklilik Hesaplama</a>
              </li>
              <li>
                <a href="/chat" onClick={(event) => handleNav(event, "/chat")}>AI Asistan Sohbeti</a>
              </li>
              <li>
                <a href="/basvuru" onClick={(event) => handleNav(event, "/basvuru")}>Başvuru</a>
              </li>
              <li>
                <a href="/kvkk" onClick={(event) => handleNav(event, "/kvkk")}>KVKK ve Aydınlatma Metni</a>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact & Support */}
          <div className="footer-column">
            <h3 className="footer-column-title">İletişim & Destek</h3>
            <ul className="footer-contact-list">
              <li>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <a href="mailto:destek@vesta.sgk">destek@vesta.sgk</a>
              </li>
              <li>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span>+90 (312) 555 0199</span>
              </li>
              <li className="support-hours">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Pzt - Cuma: 09:00 - 18:00</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="footer-bottom">
          <div className="footer-bottom-info">
            <p className="copyright">© {new Date().getFullYear()} Vesta. Tüm hakları saklıdır.</p>
            <p className="disclaimer">
              <strong>Önemli Bilgilendirme:</strong> Vesta bağımsız bir dijital ön değerlendirme platformudur. Sitede yer alan hesaplamalar ve yapay zeka analizleri resmi kurum kararı (SGK tahsis kararı) niteliğinde olmayıp, bilgilendirme amaçlıdır.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
