import React, { useState } from "react";
import { Menu, X, LogIn, LogOut, User } from "lucide-react";
import { VestaLogo } from "./VestaLogo";

export function Header({ currentPage, onNavigate, user, onLogout, onOpenLogin }) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen(!isOpen);

  const handleLinkClick = (event, path) => {
    setIsOpen(false);
    onNavigate(event, path);
  };

  return (
    <header className="site-header">
      <a className="brand" href="/" onClick={(event) => handleLinkClick(event, "/")} aria-label="Vesta ana sayfa">
        <VestaLogo />
      </a>
      
      {/* Mobil Hamburger Butonu */}
      <button 
        className="mobile-nav-toggle" 
        onClick={toggleMenu} 
        aria-expanded={isOpen} 
        aria-controls="primary-navigation"
        aria-label="Menüyü aç/kapa"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Navigasyon Linkleri */}
      <nav 
        id="primary-navigation" 
        className={`site-navigation ${isOpen ? "is-open" : ""}`} 
        aria-label="Ana menü"
      >
        <a 
          className={currentPage === "landing" ? "active" : ""} 
          href="/" 
          onClick={(event) => handleLinkClick(event, "/")}
        >
          Platform
        </a>
        <a 
          className={currentPage === "app" ? "active" : ""} 
          href="/app" 
          onClick={(event) => handleLinkClick(event, "/app")}
        >
          Hesaplama
        </a>
        <a 
          className={currentPage === "chat" ? "active" : ""} 
          href="/chat" 
          onClick={(event) => handleLinkClick(event, "/chat")}
        >
          Vesta'ya Sor
        </a>
        <a
          className={currentPage === "basvuru" ? "active" : ""}
          href="/basvuru"
          onClick={(event) => handleLinkClick(event, "/basvuru")}
        >
          Başvuru
        </a>
        {/* Mobil Auth Linkleri */}
        <div className="mobile-auth-section">
          {user ? (
            <>
              <a className="user-info user-dashboard-link" href="/dashboard" onClick={(event) => handleLinkClick(event, "/dashboard")}>
                <User size={16} />
                <span>{user}</span>
              </a>
              <button className="auth-action-btn logout-btn" onClick={() => { setIsOpen(false); onLogout(); }}>
                <LogOut size={16} />
                Çıkış Yap
              </button>
            </>
          ) : (
            <button className="auth-action-btn login-btn" onClick={() => { setIsOpen(false); onOpenLogin(); }}>
              <LogIn size={16} />
              Giriş Yap
            </button>
          )}
        </div>
      </nav>

      {/* Masaüstü Auth Alanı */}
      <div className="desktop-auth-section">
        {user ? (
          <div className="header-user-profile">
            <a className="user-email user-dashboard-link" href="/dashboard" onClick={(event) => handleLinkClick(event, "/dashboard")} title={`${user} - Profil Dashboard`}>
              <User size={14} />
              <span className="user-dashboard-email">{user.length > 20 ? `${user.substring(0, 17)}...` : user}</span>
            </a>
            <button className="icon-text-btn logout-btn" onClick={onLogout} aria-label="Çıkış yap">
              <LogOut size={16} />
              <span>Çıkış</span>
            </button>
          </div>
        ) : currentPage === "login" ? null : (
          <button className="icon-text-btn login-btn" onClick={onOpenLogin}>
            <LogIn size={16} />
            <span>Giriş Yap</span>
          </button>
        )}
        {!user && currentPage !== "login" && (
          <a className="header-cta" href="/login" onClick={(event) => handleLinkClick(event, "/login")}>
            Uygulamaya Git
          </a>
        )}
      </div>
    </header>
  );
}
