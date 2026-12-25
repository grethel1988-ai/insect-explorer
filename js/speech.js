// js/speech.js
// 國語語音朗讀 (Edge-TTS MP3 + Web Speech API 備援) 與 柔和互動音效 (Web Audio API)

(function (global) {
  global.InsectApp = global.InsectApp || {};

class SoundManager {
  constructor() {
    this.soundEnabled = true;
    this.isSpeaking = false;
    this.audioCtx = null;
    this.currentAudio = null;
    this.preferredVoice = null;
    this.onSpeakStateChange = null;
    this._initVoices();
  }

  _initVoices() {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      // 優先選擇繁體中文台灣語音
      this.preferredVoice =
        voices.find(v => v.lang === 'zh-TW' && /Hsiao|Yating|Hanhan|Mei|Google|Natural/i.test(v.name)) ||
        voices.find(v => v.lang === 'zh-TW') ||
        voices.find(v => v.lang.startsWith('zh'));
    };
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  _getAudioCtx() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = enabled;
    if (!enabled) {
      this.stopSpeaking();
    }
  }

  speak(text, audioUrl = null, onEnd = null) {
    this.stopSpeaking();

    // 優先播放預先生成的 Edge-TTS 真人感 MP3 語音
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      this.currentAudio = audio;
      this.isSpeaking = true;
      if (this.onSpeakStateChange) this.onSpeakStateChange(true);

      const finish = () => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
          this.isSpeaking = false;
          if (this.onSpeakStateChange) this.onSpeakStateChange(false);
        }
        if (onEnd) onEnd();
      };

      audio.addEventListener('ended', finish, { once: true });
      audio.addEventListener('error', () => {
        // 若 MP3 載入失敗，自動備援至瀏覽器語音
        if (this.currentAudio === audio) {
          this.currentAudio = null;
          this._speakFallback(text, onEnd);
        }
      }, { once: true });

      audio.play().catch(() => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
          this._speakFallback(text, onEnd);
        }
      });
      return;
    }

    this._speakFallback(text, onEnd);
  }

  _speakFallback(text, onEnd) {
    if (!('speechSynthesis' in window)) {
      this.isSpeaking = false;
      if (this.onSpeakStateChange) this.onSpeakStateChange(false);
      if (onEnd) onEnd();
      return;
    }

    const cleanText = String(text || '').replace(/\s+/g, ' ').trim();
    if (!cleanText) return;

    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'zh-TW';
    utter.rate = 0.92;
    utter.pitch = 1.05;
    if (this.preferredVoice) {
      utter.voice = this.preferredVoice;
    }

    utter.onstart = () => {
      this.isSpeaking = true;
      if (this.onSpeakStateChange) this.onSpeakStateChange(true);
    };
    utter.onend = () => {
      this.isSpeaking = false;
      if (this.onSpeakStateChange) this.onSpeakStateChange(false);
      if (onEnd) onEnd();
    };
    utter.onerror = () => {
      this.isSpeaking = false;
      if (this.onSpeakStateChange) this.onSpeakStateChange(false);
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utter);
  }

  stopSpeaking() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.isSpeaking) {
      this.isSpeaking = false;
      if (this.onSpeakStateChange) this.onSpeakStateChange(false);
    }
  }

  playClick() {
    if (!this.soundEnabled) return;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  playPageFlip() {
    if (!this.soundEnabled) return;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const duration = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      // 柔和紙張滑動包絡：快起柔落
      const env = Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - t * 0.35);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + duration);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(ctx.currentTime + duration);
  }

  playCorrect() {
    if (!this.soundEnabled) return;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = ctx.currentTime + i * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  playTryAgain() {
    if (!this.soundEnabled) return;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const notes = [330, 293.66]; // E4 -> D4 溫柔提示
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = ctx.currentTime + i * 0.12;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  playCelebrate() {
    if (!this.soundEnabled) return;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = ctx.currentTime + i * 0.1;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }
}

  global.InsectApp.SoundManager = SoundManager;
  global.InsectApp.soundManager = new SoundManager();
})(window);
