import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const chatHookSource = readFileSync("src/hooks/useChat.js", "utf8");

test("chat frontend son 15 mesajı messages array olarak backend'e gönderir", () => {
  assert.match(chatHookSource, /const\s+\[conversationHistory,\s*setConversationHistory\]\s*=\s*useState\(\[\]\)/);
  assert.match(chatHookSource, /updatedHistory\.slice\(-15\)/);
  assert.match(chatHookSource, /JSON\.stringify\(\{\s*messages:\s*updatedHistory\.slice\(-15\)\s*\}\)/);
});

test("chat frontend asistan cevabını conversationHistory içine ekler", () => {
  assert.match(chatHookSource, /setConversationHistory\(\[\s*\.\.\.updatedHistory,\s*\{\s*role:\s*"assistant"/s);
});

