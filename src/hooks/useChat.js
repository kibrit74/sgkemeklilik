import { useState, useRef, useEffect } from "react";

export function useChat() {
  const [conversationHistory, setConversationHistory] = useState([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const chatBottomRef = useRef(null);

  const scrollToBottom = () => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Faz 4: Chat auto-scroll. Tarihçe değiştikçe veya gönderim durumu değiştikçe en alta kaydır
  useEffect(() => {
    scrollToBottom();
  }, [conversationHistory, isSending]);

  async function sendMessage(text = input) {
    const clean = text.trim();
    if (!clean || isSending) return;

    const updatedHistory = [
      ...conversationHistory,
      { role: "user", content: clean },
    ];

    setConversationHistory(updatedHistory);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedHistory.slice(-15) }),
      });
      const data = await response.json();
      
      setConversationHistory([
        ...updatedHistory,
        { role: "assistant", content: data.answer, sources: data.sources || [] },
      ]);
    } catch {
      setConversationHistory([
        ...updatedHistory,
        {
          role: "assistant",
          content: "Şu an cevap üretilemedi. Lütfen biraz sonra tekrar deneyin.",
          sources: [],
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return {
    conversationHistory,
    input,
    isSending,
    setInput,
    sendMessage,
    chatBottomRef,
  };
}
