// Languages and speech, shared by index.html and voice.html.
var GPS_PACKS = {};
function GPS_LANG(code, pack) { GPS_PACKS[code] = pack; }

const Voice = {
  FORMATS: ["mp3", "wav", "ogg", "m4a", "webm"],
  queueId: 0,
  clips: {}, // file path -> playable URL, or null when there is no clip
  current: null,

  load(done) {
    let left = GPS_LANGUAGES.length;
    for (const code of GPS_LANGUAGES) {
      const s = document.createElement("script");
      s.src = `lang/${code}.js`;
      s.onload = s.onerror = () => { if (--left === 0) done(); };
      document.head.append(s);
    }
  },

  // Words for a key. Missing translations fall back to English.
  text(code, key) {
    const pack = GPS_PACKS[code] || {}, en = GPS_PACKS.en;
    if (key.startsWith("area:")) return (pack.area || en.area).replace("{area}", key.slice(5));
    return (pack.spoken || {})[key] || en.spoken[key] || key;
  },
  screen(code, key, values = {}) {
    const text = ((GPS_PACKS[code] || {}).screen || {})[key] || GPS_PACKS.en.screen[key];
    return text.replace(/\{(\w+)\}/g, (_, name) => values[name]);
  },
  fileName(key) { return key.replace("area:", "area-"); },

  async findClip(code, key) {
    const base = `audio/${code}/${this.fileName(key)}`;
    if (base in this.clips) return this.clips[base];
    for (const format of this.FORMATS) {
      const url = `${base}.${format}`;
      const ok = await new Promise((resolve) => {
        const a = new Audio();
        a.oncanplaythrough = () => resolve(true);
        a.onerror = () => resolve(false);
        setTimeout(() => resolve(false), 3000);
        a.preload = "auto";
        a.src = url;
      });
      if (ok) return (this.clips[base] = url);
    }
    return (this.clips[base] = null);
  },

  computerVoice(code) {
    const want = ((GPS_PACKS[code] || {}).voice || code).toLowerCase();
    const voices = speechSynthesis.getVoices().map((v) => [v.lang.replace("_", "-").toLowerCase(), v]);
    const found = voices.find(([l]) => l === want) || voices.find(([l]) => want.slice(0, 2) !== "zh" && l.slice(0, 2) === want.slice(0, 2));
    return found ? found[1] : null;
  },

  stop() {
    this.queueId++;
    speechSynthesis.cancel();
    if (this.current) this.current.pause();
  },

  // Plays phrases in order. A new call interrupts the old one.
  async say(code, keys) {
    this.stop();
    const id = this.queueId;
    for (const key of keys) {
      const clip = await this.findClip(code, key);
      if (id !== this.queueId) return;
      await new Promise((resolve) => {
        if (clip) {
          this.current = new Audio(clip);
          this.current.onended = this.current.onerror = this.current.onpause = resolve;
          this.current.play().catch(resolve);
          return;
        }
        const voice = this.computerVoice(code);
        if (!voice) return resolve();
        const u = new SpeechSynthesisUtterance(this.text(code, key));
        u.voice = voice;
        u.lang = voice.lang;
        u.onend = u.onerror = resolve;
        speechSynthesis.speak(u);
      });
      if (id !== this.queueId) return;
    }
  },
};
