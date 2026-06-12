import React from "react";
import { Bot } from "lucide-react";

export function EmptyModelState() {
  return (
    <article className="model-state">
      <Bot size={30} aria-hidden="true" />
      <h2>Sonucu formül değil, model üretecek.</h2>
      <p>Bilgileri doldurun; LLM analizi özet sonuç, riskler, kaynaklar ve sonraki adımlar olarak döner.</p>
    </article>
  );
}
