/**
 * audio.js — Zero-asset Web Audio API sound synthesizer for Chameleons.
 *
 * Strictly obeys Free4Talk DISPLAY_MODE === 'MINIMIZED' mute requirement:
 * - Blocks all new sounds while minimized or user-muted
 * - Cancels scheduled multi-note timers immediately
 * - Suspends AudioContext when muted/minimized
 */
(function (global) {
  'use strict';

  const PREF_KEY = 'chameleons_f4t_sound_muted';

  let ctx = null;
  let userMuted = false;
  let minimizedMuted = false;
  const activeTimers = new Set();

  try {
    userMuted = localStorage.getItem(PREF_KEY) === '1';
  } catch (_) {
    userMuted = false;
  }

  function isEffectivelyMuted() {
    return userMuted || minimizedMuted;
  }

  function ensureContext() {
    if (isEffectivelyMuted()) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch (_) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function clearScheduled() {
    activeTimers.forEach((id) => clearTimeout(id));
    activeTimers.clear();
  }

  function syncContextState() {
    if (isEffectivelyMuted()) {
      clearScheduled();
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    }
  }

  function scheduleTone(delayMs, freq, type, duration, vol) {
    if (isEffectivelyMuted()) return;
    if (delayMs <= 0) {
      playTone(freq, type, duration, vol);
      return;
    }
    const id = setTimeout(() => {
      activeTimers.delete(id);
      playTone(freq, type, duration, vol);
    }, delayMs);
    activeTimers.add(id);
  }

  function playTone(freq, type, duration, vol) {
    if (isEffectivelyMuted()) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {
      // Ignore autoplay errors before user gesture
    }
  }

  const audio = {
    unlock() {
      if (!isEffectivelyMuted()) ensureContext();
    },
    setMinimized(isMin) {
      minimizedMuted = Boolean(isMin);
      syncContextState();
    },
    setUserMuted(muted) {
      userMuted = Boolean(muted);
      try {
        localStorage.setItem(PREF_KEY, userMuted ? '1' : '0');
      } catch (_) {}
      syncContextState();
    },
    toggleUserMute() {
      this.setUserMuted(!userMuted);
      return userMuted;
    },
    isUserMuted: () => userMuted,
    isMuted: () => isEffectivelyMuted(),
    tick() {
      playTone(620, 'sine', 0.08, 0.045);
    },
    ding() {
      playTone(880, 'sine', 0.24, 0.08);
    },
    pop() {
      playTone(520, 'triangle', 0.1, 0.06);
    },
    sting() {
      if (isEffectivelyMuted()) return;
      const ac = ensureContext();
      if (!ac) return;
      try {
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.42);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.42);
      } catch (_) {}
    },
    win() {
      scheduleTone(0, 523.25, 'sine', 0.2, 0.09);
      scheduleTone(130, 659.25, 'sine', 0.2, 0.09);
      scheduleTone(260, 783.99, 'sine', 0.36, 0.1);
    },
    lose() {
      scheduleTone(0, 320, 'triangle', 0.22, 0.08);
      scheduleTone(180, 240, 'triangle', 0.32, 0.08);
    },
  };

  global.ChameleonAudio = audio;
})(window);
