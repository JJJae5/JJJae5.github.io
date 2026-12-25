// 소리 내기: 브라우저에 있는 그 언어의 음성을 먼저 쓰고, 없으면 Claude 음성(tts)으로.
const RATE = { ja: 0.8, en: 0.85 }, SLOW = 0.55;
const voice = { ja: null, en: null };
let tts = null, now = null;  // now: 말하는 동안 붙잡아 둠 (놓으면 끝났다는 신호가 안 오는 브라우저가 있음)

// 애플 기기에는 en-US 로 된 장난 목소리가 많아서, 이름난 목소리를 먼저 고르고 장난 목소리는 피함
const GOOD = /Samantha|Ava|Allison|Susan|Zoe|Evan|Google US English|Aria|Jenny|Guy|Zira|David/i;
const JOKE = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Deranged|Hysterical|Princess|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/i;
const enScore = v => (/^en[-_]US/i.test(v.lang) ? 2 : 0) + (GOOD.test(v.name) ? 3 : 0) - (JOKE.test(v.name) ? 9 : 0);

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  voice.ja = vs.find(v => /^ja(-|_|$)/i.test(v.lang)) || null;
  voice.en = vs.filter(v => /^en(-|_|$)/i.test(v.lang)).sort((a, b) => enScore(b) - enScore(a))[0] || null;
}
try {
  pickVoice();
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = pickVoice;
} catch {}

if (window.claude && window.claude.use) {
  window.claude.use('tts').then(t => { tts = t; }).catch(() => {});
}

export const canSpeak = lang => !!voice[lang] || !!tts;
export function hush() { now = null; try { speechSynthesis.cancel(); } catch {} }

// onEnd: 끝까지 말했을 때 한 번
export async function speak(text, lang, { slow = false, onEnd } = {}) {
  const v = voice[lang], rate = slow ? SLOW : RATE[lang];
  if (v) {
    try {
      hush();
      const u = now = new SpeechSynthesisUtterance(text);
      u.voice = v; u.lang = v.lang; u.rate = rate;
      if (onEnd) u.onend = () => { if (now === u) onEnd(); };
      speechSynthesis.speak(u);
      return true;
    } catch {}
  }
  if (tts) {
    const mark = now = {};
    try { await tts.speak(text, { language: lang, rate }); if (onEnd && now === mark) onEnd(); return true; } catch { return false; }
  }
  return false;
}
