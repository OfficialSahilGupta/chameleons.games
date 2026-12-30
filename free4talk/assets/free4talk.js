/**
 * free4talk.js — Hardened Free4Talk External App postMessage bridge.
 *
 * Implements the official Free4Talk Integration Protocol:
 * - Validates event.source === window.parent and event.origin === PARENT_ORIGIN
 * - Sends READY exactly once after listeners are ready
 * - Processes ME, PARTICIPANT_LIST, DISPLAY_MODE, READY, MESSAGE
 * - Never sends messages to self
 * - Keeps profile rendering strictly inside Free4Talk's external-app-client.html iframe
 */
(function (global) {
  'use strict';

  const isLocalDev =
    typeof global.location !== 'undefined' &&
    global.location.href.indexOf('http://localhost:3456/') === 0;

  const PARENT_ORIGIN = isLocalDev
    ? 'http://localhost:6969'
    : 'https://www.free4talk.com';

  const COMMAND = {
    ME: 'ME',
    PARTICIPANT_LIST: 'PARTICIPANT_LIST',
    DISPLAY_MODE: 'DISPLAY_MODE',
    READY: 'READY',
    MESSAGE: 'MESSAGE',
  };

  const PROTOCOL = {
    TCP: 'TCP',
    UDP: 'UDP',
  };

  const ROLE = {
    OWNER: 'OWNER',
    GUEST: 'GUEST',
  };

  const DISPLAY_MODE = {
    NORMAL: 'NORMAL',
    MINIMIZED: 'MINIMIZED',
  };

  // Strict allowlist of style query params accepted by Free4Talk external-app-client.html
  const ALLOWED_PROFILE_STYLES = [
    'fontFamily',
    'fontSize',
    'fontWeight',
    'fontStyle',
    'lineHeight',
    'letterSpacing',
    'color',
    'textAlign',
    'textDecoration',
    'textDecorationColor',
    'textDecorationStyle',
    'textDecorationThickness',
    'textUnderlineOffset',
    'textTransform',
    'textShadow',
    'whiteSpace',
    'wordBreak',
    'overflowWrap',
    'textOverflow',
    'width',
    'height',
    'minWidth',
    'minHeight',
    'maxWidth',
    'maxHeight',
    'overflow',
  ];

  // Safe byte-size guard (Free4Talk auto-chunks around 16 KB)
  const MAX_RECOMMENDED_BYTES = 14000;

  function estimateBytes(value) {
    try {
      return new TextEncoder().encode(JSON.stringify(value)).length;
    } catch (_) {
      return 0;
    }
  }

  function createBridge() {
    const inIframe = global.parent && global.parent !== global;
    let readySent = false;
    let currentMe = { id: '', role: '' };
    let currentParticipants = [];
    let currentDisplayMode = DISPLAY_MODE.NORMAL;
    let initialized = false;

    const listeners = {
      me: new Set(),
      participantList: new Set(),
      displayMode: new Set(),
      ready: new Set(),
      message: new Set(),
    };

    function emit(name, payload) {
      const set = listeners[name];
      if (!set) return;
      set.forEach((fn) => {
        try {
          fn(payload);
        } catch (err) {
          console.error('[Free4TalkBridge] listener error:', err);
        }
      });
    }

    function postRaw(message) {
      if (!inIframe) return;
      global.parent.postMessage(message, PARENT_ORIGIN);
    }

    function handleMessage(event) {
      if (!inIframe) return;
      if (event.source !== global.parent) return;
      if (event.origin !== PARENT_ORIGIN) return;

      const msg = event.data;
      if (!msg || typeof msg !== 'object' || typeof msg.cmd !== 'string') return;

      switch (msg.cmd) {
        case COMMAND.ME: {
          if (msg.data && msg.data.id !== undefined && msg.data.id !== null) {
            const normId = String(msg.data.id).trim();
            if (normId) {
              currentMe = {
                id: normId,
                role: msg.data.role === ROLE.OWNER ? ROLE.OWNER : ROLE.GUEST,
              };
              emit('me', currentMe);
            }
          }
          break;
        }
        case COMMAND.PARTICIPANT_LIST: {
          if (Array.isArray(msg.data)) {
            currentParticipants = msg.data
              .filter((p) => p && p.id !== undefined && p.id !== null && String(p.id).trim())
              .map((p) => ({
                id: String(p.id).trim(),
                role: p.role === ROLE.OWNER ? ROLE.OWNER : ROLE.GUEST,
              }));
            emit('participantList', currentParticipants);
          }
          break;
        }
        case COMMAND.DISPLAY_MODE: {
          const mode =
            msg.data === DISPLAY_MODE.MINIMIZED
              ? DISPLAY_MODE.MINIMIZED
              : DISPLAY_MODE.NORMAL;
          currentDisplayMode = mode;
          emit('displayMode', mode);
          break;
        }
        case COMMAND.READY: {
          if (!initialized) {
            initialized = true;
            emit('ready', { me: currentMe, participantList: currentParticipants, displayMode: currentDisplayMode });
          }
          break;
        }
        case COMMAND.MESSAGE: {
          if (typeof msg.from !== 'string' || !msg.from) return;
          // Always expose verified event sender `from` separately from payload
          emit('message', { from: msg.from, data: msg.data });
          break;
        }
        default:
          break;
      }
    }

    if (inIframe) {
      global.addEventListener('message', handleMessage);
    }

    function sendReady() {
      if (readySent || !inIframe) return;
      readySent = true;
      postRaw({ cmd: COMMAND.READY });
    }

    function sendMessage(to, data, options) {
      if (!inIframe) return false;
      const protocol = options && options.protocol === PROTOCOL.UDP ? PROTOCOL.UDP : PROTOCOL.TCP;
      const rawIds = Array.isArray(to)
        ? to
        : typeof to === 'string'
        ? to.split('|')
        : [];

      // Filter empties, duplicates, and self (never send message to self)
      const uniqueTargets = [];
      const seen = new Set();
      for (let i = 0; i < rawIds.length; i++) {
        const id = String(rawIds[i] || '').trim();
        if (!id || id === currentMe.id || seen.has(id)) continue;
        seen.add(id);
        uniqueTargets.push(id);
      }

      if (uniqueTargets.length === 0) return false;

      const payload = {
        cmd: COMMAND.MESSAGE,
        protocol,
        to: uniqueTargets.join('|'),
        data,
      };

      const size = estimateBytes(payload);
      if (size > MAX_RECOMMENDED_BYTES) {
        console.warn('[Free4TalkBridge] Large message payload:', size, 'bytes');
      }

      postRaw(payload);
      return true;
    }

    function sendTcp(to, data) {
      return sendMessage(to, data, { protocol: PROTOCOL.TCP });
    }

    function sendUdp(to, data) {
      return sendMessage(to, data, { protocol: PROTOCOL.UDP });
    }

    function broadcastTcp(data) {
      const ids = currentParticipants
        .map((p) => p.id)
        .filter((id) => id && id !== currentMe.id);
      return sendTcp(ids, data);
    }

    function getOwnerId() {
      const owner = currentParticipants.find((p) => p.role === ROLE.OWNER);
      if (owner) return owner.id;
      if (currentMe.role === ROLE.OWNER) return currentMe.id;
      return '';
    }

    function isOwner(id) {
      const checkId = id || currentMe.id;
      if (!checkId) return false;
      if (checkId === currentMe.id) return currentMe.role === ROLE.OWNER;
      const p = currentParticipants.find((item) => item.id === checkId);
      return Boolean(p && p.role === ROLE.OWNER);
    }

    function createProfileUrl(type, id, styles) {
      const safeType = type === 'avatar' ? 'avatar' : 'name';
      const params = new URLSearchParams();
      params.set('type', safeType);
      params.set('id', String(id || ''));

      if (styles && typeof styles === 'object') {
        ALLOWED_PROFILE_STYLES.forEach((key) => {
          if (styles[key] !== undefined && styles[key] !== null && styles[key] !== '') {
            params.set(key, String(styles[key]));
          }
        });
      }

      return PARENT_ORIGIN + '/external-app-client.html?' + params.toString();
    }

    function createProfileIframe(type, id, styles, className) {
      const iframe = document.createElement('iframe');
      iframe.src = createProfileUrl(type, id, styles);
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      iframe.setAttribute('loading', 'eager');
      iframe.setAttribute('referrerpolicy', 'no-referrer');
      iframe.setAttribute('tabindex', '-1');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.border = 'none';
      iframe.style.background = 'transparent';
      iframe.style.pointerEvents = 'none';
      if (className) iframe.className = className;
      return iframe;
    }

    function on(eventName, fn) {
      if (listeners[eventName]) listeners[eventName].add(fn);
      return () => {
        if (listeners[eventName]) listeners[eventName].delete(fn);
      };
    }

    return {
      PARENT_ORIGIN,
      COMMAND,
      PROTOCOL,
      ROLE,
      DISPLAY_MODE,
      inIframe,
      on,
      sendReady,
      sendMessage,
      sendTcp,
      sendUdp,
      broadcastTcp,
      createProfileUrl,
      createProfileIframe,
      getMe: () => ({ ...currentMe }),
      getParticipants: () => currentParticipants.map((p) => ({ ...p })),
      getDisplayMode: () => currentDisplayMode,
      isInitialized: () => initialized,
      getOwnerId,
      isOwner,
    };
  }

  global.Free4TalkSDK = {
    createBridge,
    ROLE,
    DISPLAY_MODE,
    PROTOCOL,
    COMMAND,
  };
})(window);
