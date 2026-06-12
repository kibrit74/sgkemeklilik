import React from "react";
import { Sparkles, Send } from "lucide-react";
import { useChat } from "../../hooks/useChat";
import { VestaLogo } from "../VestaLogo";

const quickPrompts = [
  "1995 girişliyim, 4A'lıyım. Ne zaman emekli olurum?",
  "Engelli emeklilik için raporum yeterli mi?",
  "SGK ret kararına nasıl itiraz edebilirim?",
];

export function ChatPage() {
  const {
    conversationHistory,
    input,
    isSending,
    setInput,
    sendMessage,
    chatBottomRef,
  } = useChat();

  const handleQuickPromptClick = (prompt) => {
    sendMessage(prompt);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  return (
    <section className="app-shell app-shell--chat">
      <aside className="app-aside">
        <h1>Vesta'ya Sor</h1>
        <p>Sorularınızı SGK mevzuatı, yönetmelikler ve tüzükler çerçevesinde yanıtlayan yapay zeka asistanı.</p>
        <div className="source-box">
          <strong>Referans Yasal Mevzuat</strong>
          <span>5510 md. 28</span>
          <span>7538 değişiklikleri</span>
          <span>SGK genelgeleri</span>
        </div>
      </aside>

      <div className="chat-panel">
        <div className="chat-toolbar">
          <div>
            <strong>Vesta Asistan</strong>
            <span className="model-badge">v1.2 Premium</span>
          </div>
          <span>Bilgi amaçlı ön değerlendirme</span>
        </div>

        <div className={conversationHistory.length === 0 ? "chat-messages-container chat-messages-container--empty" : "chat-messages-container"}>
          <div
            className={conversationHistory.length === 0 ? "chat-messages chat-messages--empty" : "chat-messages"}
            aria-live="polite"
          >
            {conversationHistory.length === 0 && (
              <div className="chat-welcome-state">
                <VestaLogo size={48} />
                <h2>Merhaba, size nasıl yardımcı olabilirim?</h2>
                <p>
                  EYT hakları, normal emeklilik şartları, maluliyet tespiti veya SGK ret kararlarına itiraz dilekçeleriyle ilgili sorularınızı sorabilirsiniz.
                </p>
              </div>
            )}

            {conversationHistory.map((message, index) => (
              <article className={`message message--${message.role}`} key={`${message.role}-${index}`}>
                <div className="message-avatar">
                  {message.role === "assistant" ? (
                    <div className="avatar-icon avatar-icon--assistant">
                      <VestaLogo compact />
                    </div>
                  ) : (
                    <div className="avatar-icon avatar-icon--user">
                      U
                    </div>
                  )}
                </div>
                <div className="message-body">
                  <div className="message-content">
                    <p>{message.content}</p>
                  </div>
                  {message.sources?.length > 0 && (
                    <div className="message-sources" aria-label="Kaynaklar">
                      <strong>Referanslar:</strong>
                      <div className="sources-pills">
                        {message.sources.map((source) => (
                          <span key={source} className="source-pill">{source}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            ))}

            {isSending && (
              <article className="message message--assistant" aria-label="Yanıt bekleniyor">
                <div className="message-avatar">
                  <div className="avatar-icon avatar-icon--assistant">
                    <VestaLogo compact />
                  </div>
                </div>
                <div className="message-body">
                  <div className="dot-loading" aria-hidden="true">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </article>
            )}
            {/* Otomatik kaydırma hedefi */}
            <div ref={chatBottomRef} />
          </div>
        </div>

        <div className="chat-footer-area">
          <div className="prompt-row">
            {quickPrompts.map((prompt) => (
              <button 
                type="button" 
                key={prompt} 
                onClick={() => handleQuickPromptClick(prompt)}
                disabled={isSending}
              >
                <Sparkles size={13} aria-hidden="true" />
                {prompt}
              </button>
            ))}
          </div>

          <form className="composer-wrapper" onSubmit={handleSubmit}>
            <div className="composer">
              <textarea 
                value={input} 
                onChange={(event) => setInput(event.target.value)} 
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    if (input.trim() && !isSending) {
                      sendMessage();
                    }
                  }
                }}
                placeholder="SGK sorunuzu yazın..." 
                disabled={isSending}
                aria-label="SGK sorunuz"
                rows={1}
              />
              <button type="submit" aria-label="Mesaj gönder" disabled={isSending || !input.trim()}>
                <Send size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="composer-disclaimer">
              Vesta hata yapabilir. Kararlarınızı resmi kanallardan doğrulamayı unutmayın.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
