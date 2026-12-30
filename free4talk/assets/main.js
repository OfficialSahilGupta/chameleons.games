/**
 * main.js — Free4Talk UI controller for Chameleons & Modern Girgit (v2).
 *
 * Strictly follows free4talk/RULES.md:
 * - ZERO emojis anywhere — every icon uses high-gradient SVGs from ChameleonIcons
 * - Zero raw innerHTML interpolation (XSS-safe DOM builder)
 * - Every participant name & avatar rendered via Free4Talk's external-app-client.html iframe
 * - Iframe nodes cached by type+id+size so timers never flicker
 * - Audio strictly muted when DISPLAY_MODE === 'MINIMIZED'
 * - Graceful owner-disconnect overlay
 * - Safe Solo Preview mode ONLY when opened directly outside an iframe
 */
(function () {
  'use strict';

  const SDK = window.Free4TalkSDK;
  const Icons = window.ChameleonIcons;
  const AudioFX = window.ChameleonAudio;
  const Words = window.ChameleonWords;
  const EngineMod = window.ChameleonEngine;

  const appRoot = document.getElementById('app');

  const bridge = SDK.createBridge();
  let engine = null;
  let snapshot = {
    state: null,
    myReveal: null,
    cluePeek: null,
    agentClueFeed: [],
    girgitChat: [],
    ownerConnected: true,
  };

  let openDropdownKey = null;
  let playersOpen = false;
  let girgitChatOpen = false;
  let girgitChatSeenCount = 0;
  let lobbyStep = 'picker'; // 'picker' | 'setup'
  let lastLobbyStep = 'picker';
  let tickTimer = null;
  let lastPhaseSeen = null;
  let lastRenderedPhase = null;
  let lastRenderedMode = null;
  let lastTickSecond = null;
  let previewMode = false;
  let previewParticipants = [];
  let draftClue = '';
  let draftGuess = '';
  let draftGirgitChat = '';
  let draftSettings = {};

  // Close custom dropdowns and navbar players popover on outside click or Escape
  document.addEventListener('click', (e) => {
    const t = e.target;
    let changed = false;
    if (openDropdownKey && !(t && t.closest && t.closest('.dd-wrap'))) {
      openDropdownKey = null;
      changed = true;
    }
    if (playersOpen && !(t && t.closest && t.closest('.nav-players-wrap'))) {
      playersOpen = false;
      changed = true;
    }
    if (changed) render();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (openDropdownKey || playersOpen || girgitChatOpen)) {
      openDropdownKey = null;
      playersOpen = false;
      girgitChatOpen = false;
      render();
    }
  });

  const MOCK_NAMES = {
    you: 'You (Host)',
    'bot-1': 'Maya',
    'bot-2': 'Leo',
    'bot-3': 'Zara',
  };
  const MOCK_COLORS = {
    you: '#2dd4bf',
    'bot-1': '#fb923c',
    'bot-2': '#60a5fa',
    'bot-3': '#c084fc',
  };
  const BOT_CLUES = ['Wild', 'Classic', 'Bold', 'Bright', 'Fast', 'Deep', 'Sharp', 'Warm'];

  function svgIcon(name, opts) {
    return Icons.icon(name, opts);
  }

  function getProfileIframe(type, id, size) {
    if (!id) return el('span', { class: 'mock-name', text: '?' });
    if (type === 'avatar') {
      const px = size === 'lg' ? '32px' : '24px';
      return bridge.createProfileIframe(
        'avatar',
        id,
        { width: px, height: px, overflow: 'hidden' },
        size === 'lg' ? 'f4t-avatar-frame lg' : 'f4t-avatar-frame'
      );
    }
    // Do NOT override Free4Talk user fonts — let Free4Talk render native font styles!
    return bridge.createProfileIframe(
      'name',
      id,
      {
        color: '#f8fafc',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
      size === 'lg' ? 'f4t-name-frame' : 'f4t-name-frame sm'
    );
  }

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((k) => {
        const v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = String(v);
        else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'checked' || k === 'disabled' || k === 'selected') {
          node[k] = Boolean(v);
        } else if (k === 'value') {
          node.value = String(v);
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach((c) => {
        if (c === null || c === undefined || c === false) return;
        if (typeof c === 'string' || typeof c === 'number') {
          node.appendChild(document.createTextNode(String(c)));
        } else {
          node.appendChild(c);
        }
      });
    }
    return node;
  }

  function renderProfileChip(id, opts) {
    const size = (opts && opts.size) || 'sm';
    const showAvatar = !opts || opts.avatar !== false;
    const wrap = el('span', { class: 'profile-chip' });

    if (previewMode) {
      const label = MOCK_NAMES[id] || id;
      if (showAvatar) {
        wrap.appendChild(
          el('span', {
            class: size === 'lg' ? 'mock-avatar lg' : 'mock-avatar',
            style: 'background:' + (MOCK_COLORS[id] || '#34d399'),
            text: label.charAt(0).toUpperCase(),
          })
        );
      }
      wrap.appendChild(el('span', { class: 'mock-name', text: label }));
      return wrap;
    }

    if (showAvatar) wrap.appendChild(getProfileIframe('avatar', id, size));
    wrap.appendChild(getProfileIframe('name', id, size));
    return wrap;
  }

  // Cross-iframe safe strikethrough wrapper for eliminated players (works over Free4Talk iframes!)
  function renderEliminatedChip(id, opts) {
    return el('span', { class: 'elim-strike-wrap' }, [
      renderProfileChip(id, opts),
    ]);
  }

  function getMyId() {
    if (previewMode) return 'you';
    return bridge.getMe().id;
  }

  function amIOwner() {
    if (previewMode) return true;
    return bridge.isOwner();
  }

  function getTimeLeft() {
    const s = snapshot.state;
    if (!s || !s.deadlineTs) return 0;
    return Math.max(0, Math.ceil((s.deadlineTs - Date.now()) / 1000));
  }

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function outcomeLabel(state) {
    switch (state.outcome) {
      case 'chameleon_caught':
        return 'Agents caught the Chameleon!';
      case 'chameleon_caught_but_guessed':
        return 'Chameleon was caught, but guessed the secret word!';
      case 'chameleon_escaped':
        return 'An innocent Agent was voted out — Chameleon escapes!';
      case 'tie_chameleon_escaped':
        return 'Vote tied — Chameleon escapes!';
      case 'girgit_eliminated':
        return 'A Girgit was eliminated!';
      case 'agent_eliminated':
        return 'An innocent Agent was eliminated!';
      case 'tie_no_elimination':
        return 'Vote tied — no one was eliminated.';
      case 'girgit_instant_win':
        return 'A Girgit typed the exact secret word as their clue — Instant Win!';
      case 'girgit_guessed_word':
        return 'The eliminated Girgit guessed the secret word!';
      default:
        return 'Round complete';
    }
  }

  function phaseLabel(state) {
    if (!state) return 'Connecting';
    switch (state.phase) {
      case 'LOBBY': return 'Lobby';
      case 'ROLE_REVEAL': return 'Role Reveal';
      case 'CLUE_TURNS': return state.mode === 'classic' ? 'Clue Phase' : 'Clue Turns';
      case 'DISCUSSION': return 'Discussion';
      case 'VOTING': return state.isRevote ? 'Sudden-Death Revote' : 'Voting';
      case 'CHAMELEON_GUESS': return 'Chameleon Guess';
      case 'REVEAL': return 'Round Reveal';
      case 'ELIMINATION': return 'Elimination';
      case 'GAME_OVER': return 'Game Over';
      default: return state.phase;
    }
  }

  function activePalette(state) {
    return state && state.mode === 'girgit' ? 'girgit' : 'emerald';
  }

  // ── Zero-Dependency One-Shot Confetti Burst (fires once on GAME_OVER) ───

  let confettiAnimId = null;

  function fireCelebrationConfetti(impostorWin) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const old = document.querySelector('.confetti-canvas');
    if (old) old.remove();
    if (confettiAnimId) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    const colors = impostorWin
      ? ['#fb7185', '#f43f5e', '#fbbf24', '#fde68a', '#ffffff']
      : ['#34d399', '#2dd4bf', '#60a5fa', '#fef08a', '#ffffff'];

    const pieces = Array.from({ length: 48 }, () => ({
      x: canvas.width * (0.3 + Math.random() * 0.4),
      y: canvas.height * 0.22,
      vx: (Math.random() - 0.5) * 9,
      vy: -5 - Math.random() * 6,
      size: 4 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
    }));

    let frame = 0;
    function step() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      pieces.forEach((p) => {
        p.vy += 0.24;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.vx *= 0.99;
        if (frame > 55) p.life -= 0.02;
        if (p.life > 0 && p.y < canvas.height + 24) {
          alive += 1;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
      });
      if (alive > 0 && frame < 150) {
        confettiAnimId = requestAnimationFrame(step);
      } else {
        confettiAnimId = null;
        canvas.remove();
      }
    }
    confettiAnimId = requestAnimationFrame(step);
  }

  // ── Audio & Timer Ticker ────────────────────────────────────────────────

  function handlePhaseSound(state) {
    if (!state || state.phase === lastPhaseSeen) return;
    lastPhaseSeen = state.phase;
    lastTickSecond = null;
    if (state.phase === 'LOBBY') {
      if (confettiAnimId) {
        cancelAnimationFrame(confettiAnimId);
        confettiAnimId = null;
      }
      const old = document.querySelector('.confetti-canvas');
      if (old) old.remove();
    } else if (state.phase === 'ROLE_REVEAL' || state.phase === 'CLUE_TURNS') {
      AudioFX.ding();
    } else if (state.phase === 'VOTING') {
      AudioFX.pop();
    } else if (state.phase === 'ELIMINATION' || state.phase === 'REVEAL') {
      AudioFX.sting();
    } else if (state.phase === 'GAME_OVER') {
      const reveal = snapshot.myReveal;
      const iAmImpostor = Boolean(reveal && reveal.isImpostor);
      const won =
        (state.winner === 'impostors' && iAmImpostor) ||
        (state.winner === 'agents' && !iAmImpostor);
      if (won) AudioFX.win();
      else AudioFX.lose();
      if (bridge.getDisplayMode() !== 'MINIMIZED') {
        fireCelebrationConfetti(state.winner === 'impostors');
      }
    }
  }

  function ensureTicker() {
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      const s = snapshot.state;
      if (!s || !s.deadlineTs) return;
      const left = getTimeLeft();
      if (left > 0 && left <= 5 && left !== lastTickSecond) {
        lastTickSecond = left;
        AudioFX.tick();
      }
      document.querySelectorAll('[data-timer-text]').forEach((node) => {
        node.textContent = formatTimer(left);
      });
      document.querySelectorAll('[data-timer-pill]').forEach((node) => {
        node.classList.toggle('urgent', left > 0 && left <= 10);
      });
      document.querySelectorAll('[data-timer-bar]').forEach((bar) => {
        const total = Math.max(1, Number(bar.getAttribute('data-total-sec')) || 45);
        const pct = Math.max(0, Math.min(100, (left / total) * 100));
        bar.style.width = pct.toFixed(1) + '%';
        bar.classList.toggle('urgent', left > 0 && left <= 10);
        bar.classList.toggle('warn', left > 10 && left <= Math.min(20, total * 0.4));
      });
    }, 500);
  }

  // ── Standalone Solo Preview (strictly outside iframe) ───────────────────

  function scheduleBots(state, secrets) {
    if (!previewMode || !engine || !state) return;
    const bots = ['bot-1', 'bot-2', 'bot-3'].filter(
      (id) => !state.eliminatedIds.includes(id)
    );

    if (state.phase === 'ROLE_REVEAL') {
      bots.forEach((id, i) => {
        setTimeout(() => engine.handleIncoming(id, { type: EngineMod.MSG.ACTION_READY }), 700 + i * 350);
      });
    } else if (state.phase === 'CLUE_TURNS') {
      const sequential = state.mode === 'girgit';
      if (sequential) {
        const cur = state.currentClueUserId;
        if (cur && cur.startsWith('bot-')) {
          setTimeout(() => {
            const word = BOT_CLUES[Math.floor(Math.random() * BOT_CLUES.length)];
            engine.handleIncoming(cur, { type: EngineMod.MSG.ACTION_CLUE, text: word });
          }, 900);
        }
      } else {
        // Classic: simultaneous clues at relaxed natural times so user can type peacefully
        bots.forEach((id, i) => {
          setTimeout(() => {
            if (engine && engine.getSnapshot().state && engine.getSnapshot().state.phase === 'CLUE_TURNS') {
              const word = BOT_CLUES[Math.floor(Math.random() * BOT_CLUES.length)];
              engine.handleIncoming(id, { type: EngineMod.MSG.ACTION_CLUE, text: word });
            }
          }, 1800 + i * 1600);
        });
      }
    } else if (state.phase === 'DISCUSSION') {
      // Stagger bot "Ready to Vote" clicks so preview shows live who is ready
      bots.forEach((id, i) => {
        setTimeout(() => {
          if (engine && engine.getSnapshot().state && engine.getSnapshot().state.phase === 'DISCUSSION') {
            engine.handleIncoming(id, { type: EngineMod.MSG.ACTION_DISCUSSION_READY });
          }
        }, 1600 + i * 1200);
      });
    } else if (state.phase === 'VOTING') {
      const alive = state.players
        .map((p) => p.id)
        .filter((id) => !state.eliminatedIds.includes(id));
      bots.forEach((id, i) => {
        setTimeout(() => {
          const choices = alive.filter((c) => c !== id);
          const pick = choices[Math.floor(Math.random() * choices.length)] || 'you';
          engine.handleIncoming(id, { type: EngineMod.MSG.ACTION_VOTE, targetId: pick });
        }, 700 + i * 450);
      });
    } else if (state.phase === 'CHAMELEON_GUESS' && secrets.chameleonId && secrets.chameleonId.startsWith('bot-')) {
      setTimeout(() => {
        const pick = state.boardWords[Math.floor(Math.random() * state.boardWords.length)];
        engine.handleIncoming(secrets.chameleonId, { type: EngineMod.MSG.ACTION_GUESS, guess: pick });
      }, 1400);
    }
  }

  function startSoloPreview() {
    previewMode = true;
    previewParticipants = [
      { id: 'you', role: 'OWNER' },
      { id: 'bot-1', role: 'GUEST' },
      { id: 'bot-2', role: 'GUEST' },
      { id: 'bot-3', role: 'GUEST' },
    ];
    engine = EngineMod.createEngine({
      getMe: () => ({ id: 'you', role: 'OWNER' }),
      getOwnerId: () => 'you',
      getParticipants: () => previewParticipants,
      isOwner: (id) => !id || id === 'you',
      sendTcp: () => false,
      broadcastTcp: () => false,
      onScheduleBots: scheduleBots,
      onChange: (next) => {
        snapshot = next;
        handlePhaseSound(next.state);
        render();
      },
    });
    engine.initOwner();
    ensureTicker();
  }

  // ── Shared Topbar & Minimized View ──────────────────────────────────────

  function renderTopbar(state) {
    const mode = state ? state.mode : 'classic';
    const pal = activePalette(state);
    const timeLeft = getTimeLeft();
    const r = snapshot.myReveal;

    const holoStrip = el('div', { class: 'holo-strip' });
    if (state && state.phase !== 'LOBBY' && state.category) {
      holoStrip.appendChild(
        el('div', { class: 'holo-pill blue' }, [
          el('span', { class: 'k', text: 'Category' }),
          el('span', { class: 'dot' }),
          el('span', { class: 'v', text: state.category }),
        ])
      );
    }
    if (state && r && state.phase !== 'LOBBY' && state.phase !== 'GAME_OVER') {
      if (state.mode === 'classic' && r.isImpostor) {
        holoStrip.appendChild(
          el('div', { class: 'holo-pill crimson' }, [
            el('span', { class: 'k', text: 'Role' }),
            el('span', { class: 'dot' }),
            el('span', { class: 'v', text: 'Chameleon' }),
          ])
        );
      } else if (r.word) {
        holoStrip.appendChild(
          el('div', { class: 'holo-pill emerald' }, [
            el('span', { class: 'k', text: state.mode === 'classic' ? 'Target' : 'Word' }),
            el('span', { class: 'dot' }),
            el('span', { class: 'v', text: r.word }),
          ])
        );
      }
    }

    const right = el('div', { class: 'topbar-right' });
    if (state && state.deadlineTs) {
      right.appendChild(
        el(
          'div',
          {
            class: 'timer-card' + (timeLeft <= 10 && timeLeft > 0 ? ' urgent' : ''),
            'data-timer-pill': '1',
          },
          [
            svgIcon('clock', { class: 'g-icon sm', palette: timeLeft <= 10 && timeLeft > 0 ? 'crimson' : 'blue' }),
            el('span', { 'data-timer-text': '1', text: formatTimer(timeLeft) }),
          ]
        )
      );
    }
    if (state) {
      right.appendChild(renderNavbarPlayers(state, pal));
    }
    if (previewMode) {
      right.appendChild(el('span', { class: 'badge warn preview-pill', text: 'Preview' }));
    }
    right.appendChild(
      el(
        'button',
        {
          class: 'icon-btn',
          title: AudioFX.isUserMuted() ? 'Unmute sounds' : 'Mute sounds',
          onClick: () => {
            AudioFX.toggleUserMute();
            render();
          },
        },
        [svgIcon(AudioFX.isUserMuted() ? 'soundOff' : 'soundOn', { class: 'g-icon sm', palette: AudioFX.isUserMuted() ? 'crimson' : pal })]
      )
    );

    const isPicker = state && state.phase === 'LOBBY' && lobbyStep === 'picker';

    return el('header', { class: 'topbar' }, [
      el('div', { class: 'brand' }, [
        el('div', { class: 'brand-mark' }, [
          svgIcon('faviconMark', { class: 'brand-favicon' }),
        ]),
        el('div', { class: 'brand-text' }, [
          el('div', {
            class: 'brand-name',
            text: isPicker ? 'CHAMELEONS' : mode === 'girgit' ? 'MODERN GIRGIT' : 'CHAMELEONS',
          }),
          el('div', { class: 'brand-meta' }, [
            el('span', { text: isPicker ? 'Choose Edition' : phaseLabel(state) }),
            state && state.round > 0
              ? el('span', { text: '/ Round ' + state.round + ' of ' + state.totalRounds })
              : null,
          ]),
        ]),
      ]),
      holoStrip.childNodes.length ? holoStrip : null,
      right,
    ]);
  }

  function renderMinimized(state) {
    const timeLeft = getTimeLeft();
    const myTurn = state && state.currentClueUserId === getMyId();
    const pal = activePalette(state);
    return el('div', { class: 'minimized-shell' }, [
      el('div', { class: 'minimized-left' }, [
        el('div', { class: 'brand-mark' }, [
          svgIcon('faviconMark', { class: 'brand-favicon' }),
        ]),
        el('div', {}, [
          el('div', { class: 'brand-name', text: state && state.mode === 'girgit' ? 'MODERN GIRGIT' : 'CHAMELEONS' }),
          el('div', {
            class: 'subtext',
            text: myTurn ? 'Your turn to give a clue' : phaseLabel(state) + ' (Audio muted)',
          }),
        ]),
      ]),
      state && state.deadlineTs
        ? el(
            'div',
            {
              class: 'timer-card' + (timeLeft <= 10 ? ' urgent' : ''),
              'data-timer-pill': '1',
            },
            [
              svgIcon('clock', { class: 'g-icon sm', palette: timeLeft <= 10 ? 'crimson' : 'blue' }),
              el('span', { 'data-timer-text': '1', text: formatTimer(timeLeft) }),
            ]
          )
        : el('span', { class: 'badge' }, [
            svgIcon('soundOff', { class: 'g-icon xs', palette: 'muted' }),
            'Muted',
          ]),
    ]);
  }

  // ── Free-Type Numeric Host Input Helper (no mid-typing reset!) ─────────

  function commitNumberField(key, rawValue, min, max, fallback) {
    const parsed = parseInt(String(rawValue).trim(), 10);
    const next = Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, parsed))
      : fallback;
    delete draftSettings[key];
    engine.updateSettings({ [key]: next });
  }

  function renderNumberField(key, label, value, min, max, unit, disabled, hintNode) {
    const displayVal = draftSettings[key] !== undefined ? draftSettings[key] : String(value);
    const input = el('input', {
      type: 'number',
      inputmode: 'numeric',
      class: 'num-input',
      min: String(min),
      max: String(max),
      step: '1',
      value: displayVal,
      disabled,
      placeholder: String(value),
      'aria-label': label,
      onInput: (e) => {
        draftSettings[key] = e.target.value;
      },
      onKeydown: (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitNumberField(key, e.target.value, min, max, value);
          e.target.blur();
        }
      },
      onBlur: (e) => {
        if (draftSettings[key] !== undefined) {
          commitNumberField(key, e.target.value, min, max, value);
        }
      },
    });

    return el('div', { class: 'field' }, [
      el('label', { text: label }),
      el('div', { class: 'num-input-wrap' + (disabled ? ' disabled' : '') }, [
        input,
        unit ? el('span', { class: 'num-unit', text: unit }) : null,
      ]),
      hintNode || null,
    ]);
  }

  // ── Custom Glass Dropdown List Helper ───────────────────────────────────

  function renderDropdown(key, label, value, options, disabled, onSelect, pal) {
    const isOpen = !disabled && openDropdownKey === key;
    const selectedOpt = options.find((o) => String(o.value) === String(value)) || options[0];

    const trigger = el(
      'button',
      {
        type: 'button',
        class: 'dd-trigger' + (isOpen ? ' open' : ''),
        disabled,
        'aria-expanded': isOpen ? 'true' : 'false',
        onClick: (e) => {
          e.stopPropagation();
          if (disabled) return;
          openDropdownKey = isOpen ? null : key;
          render();
        },
      },
      [
        el('span', { class: 'dd-trigger-label', text: selectedOpt ? selectedOpt.label : '' }),
        svgIcon('chevronDown', { class: 'dd-chevron', palette: pal }),
      ]
    );

    const menu = isOpen
      ? el(
          'div',
          { class: 'dd-menu', role: 'listbox' },
          options.map((opt) => {
            const active = String(opt.value) === String(value);
            return el(
              'button',
              {
                type: 'button',
                role: 'option',
                class: 'dd-option' + (active ? ' selected' : ''),
                onClick: (e) => {
                  e.stopPropagation();
                  openDropdownKey = null;
                  onSelect(opt.value);
                },
              },
              [
                el('span', { text: opt.label }),
                active ? svgIcon('check', { class: 'g-icon xs', palette: pal }) : null,
              ]
            );
          })
        )
      : null;

    return el('div', { class: 'field' }, [
      el('label', { text: label }),
      el('div', { class: 'dd-wrap' }, [trigger, menu]),
    ]);
  }

  // ── Lobby: Two-Step Launcher (2 Big Edition Visuals → Edition Setup) ──

  function renderLobby(state) {
    const s = state.settings;
    const owner = amIOwner();
    const maxG = EngineMod.maxGirgitsFor(Math.max(3, state.players.length));
    const recG = EngineMod.recommendedGirgitsFor(Math.max(3, state.players.length));
    const catMeta = Words.getCategoryMeta(s.mode);
    const pal = activePalette(state);

    const openEdition = (targetMode) => {
      openDropdownKey = null;
      playersOpen = false;
      draftSettings = {};
      if (owner && s.mode !== targetMode) {
        engine.updateSettings({ mode: targetMode });
      }
      lobbyStep = 'setup';
      render();
    };

    // STEP 1: ONLY two large side-by-side edition visual cards
    if (lobbyStep === 'picker') {
      return [
        el('div', { class: 'picker-canvas' }, [
          el('div', { class: 'picker-ambient', 'aria-hidden': 'true' }),
          el('div', { class: 'picker-intro' }, [
            el('div', { class: 'picker-eyebrow' }, [
              svgIcon('sparkles', { class: 'g-icon xs', palette: 'emerald' }),
              el('span', { text: 'Social Deduction' }),
            ]),
            el('h1', { class: 'picker-headline', text: 'Pick Your Edition' }),
            el('p', {
              class: 'picker-subline',
              text: 'One hidden impostor. One round of clues. Bluff your way through the debate.',
            }),
          ]),
          el('div', { class: 'edition-showcase' }, [
            el(
              'button',
              {
                type: 'button',
                class: 'edition-hero classic' + (!owner && s.mode === 'classic' ? ' host-pick' : ''),
                onClick: () => openEdition('classic'),
              },
              [
                el('div', { class: 'edition-hero-top' }, [
                  el('span', { class: 'edition-num', text: 'EDITION 01' }),
                  !owner && s.mode === 'classic'
                    ? el('span', { class: 'badge accent', text: 'Host Pick' })
                    : el('span', { class: 'badge accent', text: 'Tabletop' }),
                ]),
                el('div', { class: 'edition-hero-art-wrap' }, [
                  el('div', { class: 'edition-art-ring classic', 'aria-hidden': 'true' }),
                  svgIcon('classicArt', { class: 'edition-hero-art' }),
                ]),
                el('div', { class: 'edition-hero-body' }, [
                  el('div', { class: 'edition-hero-title', text: 'Classic Chameleon' }),
                  el('div', {
                    class: 'edition-hero-desc',
                    text: '3x3 grid arena, simultaneous clues, and 1 random hint peek for the Chameleon.',
                  }),
                  el('div', { class: 'edition-tags' }, [
                    el('span', { class: 'edition-tag', text: '3x3 Grid' }),
                    el('span', { class: 'edition-tag', text: 'Same Time' }),
                    el('span', { class: 'edition-tag', text: '1 Chameleon' }),
                  ]),
                ]),
                el('div', { class: 'edition-hero-cta' }, [
                  el('span', { text: owner ? 'Select & Configure' : 'View Settings' }),
                  svgIcon('arrowRight', {
                    class: 'g-icon sm',
                    palette: [['0%', '#04130b'], ['100%', '#04130b']],
                  }),
                ]),
              ]
            ),
            el('div', { class: 'edition-or-badge', 'aria-hidden': 'true', text: 'OR' }),
            el(
              'button',
              {
                type: 'button',
                class: 'edition-hero girgit' + (!owner && s.mode === 'girgit' ? ' host-pick' : ''),
                onClick: () => openEdition('girgit'),
              },
              [
                el('div', { class: 'edition-hero-top' }, [
                  el('span', { class: 'edition-num girgit', text: 'EDITION 02' }),
                  !owner && s.mode === 'girgit'
                    ? el('span', { class: 'badge decoy', text: 'Host Pick' })
                    : el('span', { class: 'badge decoy', text: 'Decoy' }),
                ]),
                el('div', { class: 'edition-hero-art-wrap' }, [
                  el('div', { class: 'edition-art-ring girgit', 'aria-hidden': 'true' }),
                  svgIcon('girgitArt', { class: 'edition-hero-art' }),
                ]),
                el('div', { class: 'edition-hero-body' }, [
                  el('div', { class: 'edition-hero-title', text: 'Modern Girgit' }),
                  el('div', {
                    class: 'edition-hero-desc',
                    text: 'No word board — separate secret vs decoy word, 30s turns, and Girgit allies.',
                  }),
                  el('div', { class: 'edition-tags girgit' }, [
                    el('span', { class: 'edition-tag', text: 'Decoy Word' }),
                    el('span', { class: 'edition-tag', text: '30s Turns' }),
                    el('span', { class: 'edition-tag', text: 'Multi-Girgit' }),
                  ]),
                ]),
                el('div', { class: 'edition-hero-cta' }, [
                  el('span', { text: owner ? 'Select & Configure' : 'View Settings' }),
                  svgIcon('arrowRight', {
                    class: 'g-icon sm',
                    palette: [['0%', '#ffffff'], ['100%', '#ffffff']],
                  }),
                ]),
              ]
            ),
          ]),
          el('div', { class: 'picker-steps' }, [
            el('div', { class: 'picker-step' }, [
              el('span', { class: 'picker-step-num', text: '01' }),
              el('div', { class: 'picker-step-text' }, [
                el('div', { class: 'picker-step-title', text: 'Secret Word' }),
                el('div', { class: 'picker-step-sub', text: 'Agents match, impostor bluffs' }),
              ]),
            ]),
            el('span', { class: 'picker-step-sep', 'aria-hidden': 'true' }),
            el('div', { class: 'picker-step' }, [
              el('span', { class: 'picker-step-num', text: '02' }),
              el('div', { class: 'picker-step-text' }, [
                el('div', { class: 'picker-step-title', text: 'Drop Clues' }),
                el('div', { class: 'picker-step-sub', text: 'Prove you know without giving it away' }),
              ]),
            ]),
            el('span', { class: 'picker-step-sep', 'aria-hidden': 'true' }),
            el('div', { class: 'picker-step' }, [
              el('span', { class: 'picker-step-num', text: '03' }),
              el('div', { class: 'picker-step-text' }, [
                el('div', { class: 'picker-step-title', text: 'Debate & Vote' }),
                el('div', { class: 'picker-step-sub', text: 'Spot the outlier together' }),
              ]),
            ]),
          ]),
          el('div', { class: 'picker-meta-row' }, [
            el('span', { class: 'picker-meta-item' }, [
              svgIcon('users', { class: 'g-icon xs', palette: 'blue' }),
              '3+ Players',
            ]),
            el('span', { class: 'picker-meta-dot', 'aria-hidden': 'true' }),
            el('span', { class: 'picker-meta-item' }, [
              svgIcon('grid', { class: 'g-icon xs', palette: 'emerald' }),
              Words.getCategoryNames('classic').length +
                ' Classic · ' +
                Words.getCategoryNames('girgit').length +
                ' Girgit Categories',
            ]),
            el('span', { class: 'picker-meta-dot', 'aria-hidden': 'true' }),
            el('span', { class: 'picker-meta-item' }, [
              svgIcon('shield', { class: 'g-icon xs', palette: 'violet' }),
              'Instant Voice Play',
            ]),
          ]),
        ]),
      ];
    }

    // STEP 2: Selected Edition Setup (only that edition's settings + back button)
    const editionBar = el('div', { class: 'card setup-edition-bar' + (s.mode === 'girgit' ? ' girgit' : '') }, [
        el('div', { class: 'setup-edition-left' }, [
          el(
            'button',
            {
              type: 'button',
              class: 'back-editions-btn',
              onClick: () => {
                openDropdownKey = null;
                draftSettings = {};
                lobbyStep = 'picker';
                render();
              },
            },
            [
              svgIcon('arrowLeft', {
                class: 'g-icon sm',
                palette: [['0%', '#cbd5e1'], ['100%', '#cbd5e1']],
              }),
              el('span', { text: 'All Editions' }),
            ]
          ),
        ]),
        el('div', { class: 'setup-edition-identity' }, [
          svgIcon(s.mode === 'girgit' ? 'girgitArt' : 'classicArt', { class: 'setup-edition-art' }),
          el('div', { class: 'setup-edition-text' }, [
            el('div', {
              class: 'setup-edition-title',
              text: s.mode === 'girgit' ? 'Modern Girgit' : 'Classic Chameleon',
            }),
            el('div', {
              class: 'setup-edition-sub',
              text:
                s.mode === 'girgit'
                  ? 'Separate secret vs decoy word · Sequential turns · Girgit allies'
                  : '3x3 grid arena · Simultaneous clues · 1 random hint peek',
            }),
          ]),
        ]),
        el('div', { class: 'setup-edition-right' }, [
          el('span', {
            class: 'badge ' + (owner ? 'accent' : ''),
            text: owner ? 'Host Control' : 'Waiting for Host',
          }),
        ]),
    ]);

    const girgitHint = el('div', { class: 'field-hint-row' }, [
      el('span', {
        text: 'Best: ' + recG + ' for ' + state.players.length + 'p (max ' + maxG + ')',
      }),
      owner && s.girgitCount !== recG
        ? el('button', {
            type: 'button',
            class: 'mini-link-btn',
            text: 'Use ' + recG,
            onClick: () => {
              delete draftSettings.girgitCount;
              engine.updateSettings({ girgitCount: recG });
            },
          })
        : null,
    ]);

    const settingsGrid = el('div', { class: 'settings-grid' }, [
      renderNumberField(
        'roundCount',
        'Rounds',
        s.roundCount,
        1,
        15,
        'rds',
        !owner,
        el('div', { class: 'field-hint-row' }, [el('span', { text: 'Type any: 1–15' })])
      ),
      renderNumberField(
        'clueTimerSeconds',
        s.mode === 'girgit' ? 'Turn Timer (Each)' : 'Clue Timer',
        s.clueTimerSeconds,
        10,
        300,
        'sec',
        !owner,
        el('div', { class: 'field-hint-row' }, [el('span', { text: 'Type any: 10–300s' })])
      ),
      renderNumberField(
        'discussionSeconds',
        'Discussion',
        s.discussionSeconds,
        15,
        600,
        'sec',
        !owner,
        el('div', { class: 'field-hint-row' }, [el('span', { text: 'Type any: 15–600s' })])
      ),
      s.mode === 'girgit'
        ? renderNumberField(
            'girgitCount',
            'Girgits',
            s.girgitCount,
            1,
            maxG,
            maxG === 1 ? 'max 1' : '1–' + maxG,
            !owner,
            girgitHint
          )
        : null,
      s.mode === 'girgit'
        ? el('div', { class: 'field' }, [
            el('label', { text: 'Word Bank' }),
            el('div', { class: 'pair-bank-badge' }, [
              svgIcon('grid', { class: 'g-icon xs', palette: pal }),
              el('span', {
                text:
                  (Words.getGirgitTotalPairs ? Words.getGirgitTotalPairs() : 0).toLocaleString() +
                  ' Curated Pairs',
              }),
            ]),
            el('div', { class: 'field-hint-row' }, [
              el('span', { text: 'Word 1: Agents · Word 2: Girgit' }),
            ]),
          ])
        : null,
      s.mode === 'girgit'
        ? renderDropdown(
            'tieVote',
            'Tie Breaker',
            s.tieVote,
            [
              { value: 'revote', label: '15s Sudden Revote' },
              { value: 'no_elimination', label: 'No Elimination' },
            ],
            !owner,
            (v) => engine.updateSettings({ tieVote: v }),
            pal
          )
        : null,
    ]);

    const catPills = el(
      'div',
      { class: 'cat-pills' },
      catMeta.map((c) => {
        const active = s.enabledCategories.includes(c.name);
        return el(
          'button',
          {
            class: 'cat-pill' + (active ? ' active' : ''),
            title: c.count + (s.mode === 'girgit' ? ' word pairs' : ' words'),
            disabled: !owner,
            onClick: () => {
              const set = new Set(s.enabledCategories);
              if (set.has(c.name)) set.delete(c.name);
              else set.add(c.name);
              engine.updateSettings({ enabledCategories: Array.from(set) });
            },
          },
          [
            el('span', { class: 'cat-pill-icon' }, [
              svgIcon(c.icon, { class: 'g-icon xs', palette: active ? pal : 'muted' }),
            ]),
            el('span', { class: 'cat-pill-label', text: c.name }),
          ]
        );
      })
    );

    const canStart = state.players.length >= 3;

    return [
      el('div', { class: 'setup-shell' }, [
        editionBar,
        el('div', { class: 'card setup-card' + (openDropdownKey ? ' dd-open-layer' : '') }, [
          el('div', { class: 'card-title' }, [
            el('span', { class: 'card-title-left' }, [
              svgIcon('grid', { class: 'g-icon sm', palette: 'blue' }),
              'Match Settings',
            ]),
          ]),
          settingsGrid,
        ]),
        el('div', { class: 'card setup-card' }, [
          el('div', { class: 'card-title' }, [
            el('span', { class: 'card-title-left' }, [
              svgIcon('target', { class: 'g-icon sm', palette: pal }),
              'Categories',
            ]),
            el('span', { class: 'row-wrap' }, [
              el('span', {
                class: 'badge ' + (s.enabledCategories.length > 0 ? 'accent' : ''),
                text:
                  s.enabledCategories.length === 0
                    ? 'All ' + catMeta.length + ' Active'
                    : s.enabledCategories.length + ' Selected',
              }),
              owner && s.enabledCategories.length > 0
                ? el('button', {
                    type: 'button',
                    class: 'mini-link-btn',
                    text: 'Use All',
                    onClick: () => engine.updateSettings({ enabledCategories: [] }),
                  })
                : null,
            ]),
          ]),
          catPills,
        ]),
        owner
          ? el(
              'button',
              {
                class: 'btn btn-primary btn-block setup-start-btn',
                disabled: !canStart,
                onClick: () => {
                  // Commit any pending typed numeric settings before starting!
                  const patch = {};
                  if (draftSettings.roundCount !== undefined) patch.roundCount = Number(draftSettings.roundCount);
                  if (draftSettings.clueTimerSeconds !== undefined) patch.clueTimerSeconds = Number(draftSettings.clueTimerSeconds);
                  if (draftSettings.discussionSeconds !== undefined) patch.discussionSeconds = Number(draftSettings.discussionSeconds);
                  if (draftSettings.girgitCount !== undefined) patch.girgitCount = Number(draftSettings.girgitCount);
                  draftSettings = {};
                  if (Object.keys(patch).length > 0) engine.updateSettings(patch);
                  AudioFX.unlock();
                  engine.startGame();
                },
              },
              [
                svgIcon('play', { class: 'g-icon sm', palette: s.mode === 'girgit' ? [['0%', '#ffffff'], ['100%', '#e0e7ff']] : [['0%', '#03150d'], ['100%', '#064e3b']] }),
                canStart
                  ? 'Start Match (' + state.players.length + ' Players)'
                  : 'Need 3+ Players (' + state.players.length + '/3)',
              ]
            )
          : el('div', { class: 'card empty-note', text: 'Waiting for the room OWNER to start the match...' }),
      ]),
    ];
  }

  // ── Role Banner & Board Arena ───────────────────────────────────────────

  function renderRoleBanner(state, compact) {
    const r = snapshot.myReveal;
    if (!r) return null;

    if (state.eliminatedIds.includes(getMyId())) {
      return el('div', { class: 'role-banner' + (compact ? ' compact' : '') }, [
        el('div', { class: 'role-left' }, [
          el('div', { class: 'role-emblem' }, [svgIcon('ghost', { class: compact ? 'g-icon md' : 'g-icon lg', palette: 'violet' })]),
          el('div', { class: compact ? 'role-inline' : '' }, [
            el('div', { class: 'badge info', text: 'Ghost Spectator' }),
            el('div', { class: 'subtext', text: 'Eliminated — watching the match.' }),
          ]),
        ]),
      ]);
    }

    if (r.mode === 'classic') {
      const isChamp = Boolean(r.isImpostor);
      return el('div', { class: 'role-banner' + (isChamp ? ' impostor' : '') + (compact ? ' compact' : '') }, [
        el('div', { class: 'role-left' }, [
          el('div', { class: 'role-emblem' }, [
            svgIcon(isChamp ? 'chameleon' : 'shield', {
              class: compact ? 'g-icon lg' : 'g-icon xl',
              palette: isChamp ? 'crimson' : 'emerald',
            }),
          ]),
          el('div', { class: compact ? 'role-inline' : '' }, [
            el('div', { class: 'role-pill-hero', text: isChamp ? 'THE CHAMELEON' : 'SECRET AGENT' }),
            el('div', {
              class: 'role-word',
              text: isChamp ? (compact ? 'No word — blend in!' : 'Blend in. No word given.') : r.word || '—',
            }),
          ]),
        ]),
        el('div', { class: 'role-meta' }, [
          el('span', { text: compact ? 'Category:' : 'Category' }),
          el('div', { class: 'role-meta-cat', text: r.category || state.category || '' }),
        ]),
      ]);
    }

    // Modern Girgit (shows fellow Girgit allies ONLY to aware Girgits!)
    const showImpostor = r.isImpostor && !r.blindMode;
    const myId = getMyId();
    const otherAllies =
      showImpostor && Array.isArray(r.allyIds)
        ? r.allyIds.filter((id) => id !== myId)
        : [];
    return el('div', { class: 'role-banner' + (showImpostor ? ' impostor' : '') + (compact ? ' compact' : '') }, [
      el('div', { class: 'role-left' }, [
        el('div', { class: 'role-emblem' }, [
          svgIcon(showImpostor ? 'flame' : 'eye', {
            class: compact ? 'g-icon lg' : 'g-icon xl',
            palette: showImpostor ? 'crimson' : 'girgit',
          }),
        ]),
        el('div', { class: compact ? 'role-inline' : '' }, [
          el('div', {
            class: 'role-pill-hero' + (r.blindMode ? ' blind' : ''),
            text: r.blindMode ? 'BLIND MODE' : showImpostor ? 'THE GIRGIT' : 'SECRET AGENT',
          }),
          el('div', { class: 'role-word', text: r.word || '—' }),
          otherAllies.length > 0
            ? el(
                'div',
                { class: 'ally-strip' },
                [
                  el('span', { class: 'subtext', style: 'font-size:11px;', text: 'Allies:' }),
                  ...otherAllies.map((aid) =>
                    el('span', { class: 'ally-chip' }, [
                      svgIcon('flame', { class: 'g-icon xs', palette: 'girgit' }),
                      renderProfileChip(aid, { size: 'sm', avatar: false }),
                    ])
                  ),
                ]
              )
            : null,
        ]),
      ]),
      el('div', { class: 'role-meta' }, [
        el('span', { text: compact ? 'Category:' : 'Category' }),
        el('div', { class: 'role-meta-cat', text: r.category || state.category || '' }),
      ]),
    ]);
  }

  function renderWordBoard(state, guessMode) {
    // Modern Girgit has NO word board / 3x3 grid — only Classic Chameleon uses the board!
    if (state.mode === 'girgit') return null;
    if (!state.boardWords || state.boardWords.length === 0) return null;
    const myWord = snapshot.myReveal && !snapshot.myReveal.isImpostor ? snapshot.myReveal.word : null;
    const girgitMyWord = snapshot.myReveal && state.mode === 'girgit' ? snapshot.myReveal.word : null;
    const highlight = state.mode === 'classic' ? myWord : girgitMyWord;
    const pal = activePalette(state);

    return el('div', { class: 'board-arena' }, [
      el('div', { class: 'card-title' }, [
        el('span', { class: 'card-title-left' }, [
          svgIcon('grid', { class: 'g-icon sm', palette: guessMode ? 'amber' : 'blue' }),
          (state.category || 'Category') + (state.mode === 'classic' ? ' — 3x3 Arena' : ' Board'),
        ]),
        guessMode
          ? el('span', { class: 'badge warn' }, [
              svgIcon('target', { class: 'g-icon xs', palette: 'amber' }),
              'Tap a word to guess',
            ])
          : el('span', { class: 'badge', text: state.boardWords.length + ' words' }),
      ]),
      el(
        'div',
        { class: 'word-board' + (state.mode === 'girgit' ? ' girgit' : '') },
        state.boardWords.map((word) => {
          const isMine =
            state.phase !== 'CHAMELEON_GUESS' &&
            highlight &&
            word.toLowerCase() === highlight.toLowerCase();
          return el(
            'button',
            {
              class: 'word-cell' + (isMine ? ' secret' : '') + (guessMode ? ' guessable' : ''),
              disabled: !guessMode,
              onClick: guessMode ? () => engine.submitGuess(word) : null,
            },
            [
              isMine ? el('span', { class: 'target-tag', text: state.mode === 'classic' ? 'Target' : 'Yours' }) : null,
              word,
            ]
          );
        })
      ),
    ]);
  }

  function renderClueList(state, overrideClues) {
    const list = Array.isArray(overrideClues) ? overrideClues : state.clues;
    if (!list || list.length === 0) {
      return el('div', { class: 'empty-note', text: 'No clues submitted yet.' });
    }
    const myId = getMyId();
    const allowReactions = state.mode === 'girgit' && ['CLUE_TURNS', 'DISCUSSION', 'VOTING'].includes(state.phase);
    const REACT_META = [
      { type: 'sus', icon: 'reactSus', pal: 'crimson', label: 'Sus' },
      { type: 'vague', icon: 'reactVague', pal: 'amber', label: 'Vague' },
      { type: 'agree', icon: 'reactAgree', pal: 'emerald', label: 'Agree' },
    ];

    return el(
      'div',
      { class: 'clue-list' },
      list.map((clue) => {
        const reactions = Array.isArray(clue.reactions) ? clue.reactions : [];
        return el('div', { class: 'clue-item' }, [
          el('div', { class: 'clue-item-head' }, [
            renderProfileChip(clue.userId, { size: 'sm' }),
          ]),
          el('div', { class: 'clue-text', text: clue.text }),
          allowReactions
            ? el(
                'div',
                { class: 'clue-reactions' },
                REACT_META.map((m) => {
                  const count = reactions.filter((r) => r.type === m.type).length;
                  const mine = reactions.some((r) => r.userId === myId && r.type === m.type);
                  return el(
                    'button',
                    {
                      class: 'react-btn' + (mine ? ' active' : ''),
                      title: m.label,
                      onClick: () => engine.reactClue(clue.userId, m.type),
                    },
                    [
                      svgIcon(m.icon, { class: 'g-icon xs', palette: mine ? m.pal : 'muted' }),
                      count > 0 ? String(count) : null,
                    ]
                  );
                })
              )
            : null,
        ]);
      })
    );
  }

  // ── Active Phases ───────────────────────────────────────────────────────

  function renderPastCluesCard(state) {
    if (state.mode !== 'girgit' || !Array.isArray(state.pastClues) || state.pastClues.length === 0) {
      return null;
    }
    return el('div', { class: 'card' }, [
      el('div', { class: 'card-title' }, [
        el('span', { class: 'card-title-left' }, [
          svgIcon('clock', { class: 'g-icon sm', palette: 'indigo' }),
          'Previous Round Clues (Same Word)',
        ]),
        el('span', { class: 'badge info', text: state.pastClues.length + (state.pastClues.length === 1 ? ' Round' : ' Rounds') }),
      ]),
      el(
        'div',
        { class: 'past-rounds-stack' },
        state.pastClues
          .slice()
          .reverse()
          .map((pr) =>
            el('div', { class: 'past-round-group' }, [
              el('span', { class: 'recap-round', text: 'R' + pr.round }),
              el(
                'div',
                { class: 'past-round-pills' },
                pr.clues.map((c) => {
                  const isOut = state.eliminatedIds.includes(c.userId);
                  return el('span', { class: 'past-clue-chip' + (isOut ? ' eliminated-out' : '') }, [
                    isOut
                      ? renderEliminatedChip(c.userId, { size: 'sm', avatar: false })
                      : renderProfileChip(c.userId, { size: 'sm', avatar: false }),
                    isOut ? el('span', { class: 'out-badge-mini', text: 'Out' }) : null,
                    el('span', { class: 'past-clue-word', text: c.text }),
                  ]);
                })
              ),
            ])
          )
      ),
    ]);
  }

  function renderActiveStage(state) {
    const myId = getMyId();
    const owner = amIOwner();
    const isElim = state.eliminatedIds.includes(myId);
    const pal = activePalette(state);
    const nodes = [];

    if (
      state.phase !== 'GAME_OVER' &&
      state.phase !== 'REVEAL' &&
      state.phase !== 'CHAMELEON_GUESS' &&
      !(state.mode === 'girgit' && (state.phase === 'ROLE_REVEAL' || state.phase === 'ELIMINATION'))
    ) {
      const useCompactRole = ['CLUE_TURNS', 'DISCUSSION', 'VOTING'].includes(state.phase);
      nodes.push(renderRoleBanner(state, useCompactRole));
    }

    if (state.phase === 'ROLE_REVEAL') {
      const amReady = state.readyIds.includes(myId);
      const aliveTotal = state.players.filter(
        (p) => !state.eliminatedIds.includes(p.id) && p.online
      ).length;
      const readyLabel =
        aliveTotal > 0
          ? state.readyIds.length + ' / ' + aliveTotal + ' ready'
          : state.readyIds.length + ' ready';

      if (state.mode === 'girgit') {
        const girgitStudy = el('div', { class: 'card study-card-girgit' }, [
          el('div', { class: 'study-card-head' }, [
            el('div', { class: 'section-heading study-heading', text: 'Study your card' }),
            el('p', {
              class: 'subtext study-sub',
              text: 'Everyone receives a word, but Girgits secretly hold a close decoy word.',
            }),
          ]),
          el('div', { class: 'study-actions' }, [
            !isElim
              ? el(
                  'button',
                  {
                    class: 'btn btn-primary study-ready-btn',
                    disabled: amReady,
                    onClick: () => {
                      AudioFX.unlock();
                      engine.sendReady();
                    },
                  },
                  [
                    svgIcon('check', {
                      class: 'g-icon sm',
                      palette: [['0%', '#ffffff'], ['100%', '#e0e7ff']],
                    }),
                    amReady ? 'Ready' : "I'm Ready",
                  ]
                )
              : null,
            owner
              ? el(
                  'button',
                  { class: 'btn study-skip-btn', onClick: () => engine.forceEndPhase() },
                  [
                    svgIcon('arrowRight', { class: 'g-icon sm', palette: pal }),
                    'Start Clues Now',
                  ]
                )
              : null,
          ]),
          el('div', { class: 'study-meta-strip' }, [
            el('span', { class: 'badge accent', text: readyLabel }),
            el('span', { class: 'badge', text: state.settings.clueTimerSeconds + 's per turn' }),
            el('span', { class: 'badge', text: 'Round ' + state.round + ' of ' + state.totalRounds }),
          ]),
        ]);

        const shellNodes = [renderRoleBanner(state, false), girgitStudy];
        const pastDiscuss = renderPastCluesCard(state);
        if (pastDiscuss) shellNodes.push(pastDiscuss);
        nodes.push(el('div', { class: 'girgit-reveal-shell' }, shellNodes));
        return nodes;
      }

      nodes.push(
        el('div', { class: 'card' }, [
          el('div', { class: 'section-heading', text: 'Study your card' }),
          el('p', {
            class: 'subtext',
            text: 'Agents share the secret Target on the 3x3 board. The Chameleon receives no word and must blend in.',
          }),
          el('div', { class: 'row-wrap', style: 'margin-top:11px;' }, [
            !isElim
              ? el(
                  'button',
                  {
                    class: 'btn btn-primary',
                    disabled: amReady,
                    onClick: () => {
                      AudioFX.unlock();
                      engine.sendReady();
                    },
                  },
                  [
                    svgIcon('check', { class: 'g-icon sm', palette: [['0%', '#03150d'], ['100%', '#064e3b']] }),
                    amReady ? 'Ready' : "I'm Ready",
                  ]
                )
              : null,
            owner
              ? el(
                  'button',
                  { class: 'btn', onClick: () => engine.forceEndPhase() },
                  [
                    svgIcon('arrowRight', { class: 'g-icon sm', palette: pal }),
                    'Start Clues Now',
                  ]
                )
              : null,
            el('span', { class: 'badge', text: readyLabel }),
          ]),
        ])
      );
      nodes.push(renderWordBoard(state, false));
      const pastDiscuss = renderPastCluesCard(state);
      if (pastDiscuss) nodes.push(pastDiscuss);
      return nodes;
    }

    if (state.phase === 'CLUE_TURNS') {
      const sequential = state.mode === 'girgit';
      const isChameleonClassic = state.mode === 'classic' && Boolean(snapshot.myReveal && snapshot.myReveal.isImpostor);
      const submittedIds = Array.isArray(state.submittedClueIds)
        ? state.submittedClueIds
        : state.clues.map((c) => c.userId);
      const myClue =
        (isChameleonClassic ? null : (state.mode === 'classic' ? snapshot.agentClueFeed : state.clues).find((c) => c.userId === myId)) ||
        (state.clues.find((c) => c.userId === myId) || null);
      const already = submittedIds.includes(myId);
      const isMyTurn = !isElim && !already && (!sequential || state.currentClueUserId === myId);
      const totalSec = Math.max(1, Number(state.settings.clueTimerSeconds) || 45);
      const left = getTimeLeft();
      const pct = Math.max(0, Math.min(100, (left / totalSec) * 100));
      const barState = left > 0 && left <= 10 ? ' urgent' : left > 10 && left <= Math.min(20, totalSec * 0.4) ? ' warn' : '';

      const arenaClass = 'turn-arena' + (isMyTurn ? ' my-turn' : already ? ' done' : '');
      const headlineNode = isChameleonClassic && !already
        ? el('div', { class: 'turn-headline', text: 'Deduce & blend in' })
        : isMyTurn
        ? el('div', { class: 'turn-headline', text: sequential ? 'Your turn — drop a clue' : 'Write your clue now' })
        : sequential && state.currentClueUserId
        ? el('div', { class: 'turn-headline' }, [
            el('span', { text: 'Waiting for' }),
            renderProfileChip(state.currentClueUserId, { size: 'lg' }),
          ])
        : el('div', { class: 'turn-headline', text: already ? 'Clue locked in' : 'Waiting for remaining clues' });

      const heroHead = el('div', { class: 'turn-hero-head' }, [
        el('div', { class: 'turn-hero-left' }, [
          el('div', { class: 'turn-emblem' }, [
            svgIcon(isMyTurn ? (isChameleonClassic ? 'chameleon' : 'send') : already ? 'check' : 'clock', {
              class: 'g-icon lg',
              palette: isChameleonClassic && !already ? 'amber' : isMyTurn || already ? pal : 'blue',
            }),
          ]),
          el('div', {}, [
            el('div', { class: 'turn-eyebrow' }, [
              el('span', { class: 'turn-eyebrow-dot' }),
              sequential ? 'Sequential Clue Turn' : 'Simultaneous Clue Phase',
            ]),
            headlineNode,
          ]),
        ]),
        state.deadlineTs
          ? el(
              'div',
              {
                class: 'turn-timer-badge' + (left > 0 && left <= 10 ? ' urgent' : ''),
                'data-timer-pill': '1',
              },
              [
                svgIcon('clock', { class: 'g-icon sm', palette: left > 0 && left <= 10 ? 'crimson' : pal }),
                el('span', { 'data-timer-text': '1', text: formatTimer(left) }),
              ]
            )
          : null,
      ]);

      const progressBar = el('div', { class: 'turn-progress-track' }, [
        el('div', {
          class: 'turn-progress-fill' + barState,
          'data-timer-bar': '1',
          'data-total-sec': String(totalSec),
          style: 'width:' + pct.toFixed(1) + '%;',
        }),
      ]);

      // Dedicated Intercepted Hint Dossier right inside the Chameleon's card beside the 3x3 board
      let chameleonHintBox = null;
      if (isChameleonClassic && state.settings.cluePeek) {
        if (snapshot.cluePeek) {
          chameleonHintBox = el('div', { class: 'peek-hero' }, [
            el('div', { class: 'peek-hero-head' }, [
              svgIcon('eye', { class: 'g-icon sm', palette: 'amber' }),
              'Clue Peek — 1 Random Agent',
            ]),
            el('div', { class: 'peek-hero-word', text: snapshot.cluePeek.text }),
            el('div', {
              class: 'peek-hero-sub',
              text: already
                ? 'Waiting for Discussion to reveal all clues.'
                : 'Match this hint to the 3x3 board and write a believable clue.',
            }),
          ]);
        } else if (!already) {
          chameleonHintBox = el('div', { class: 'peek-hero waiting' }, [
            el('div', { class: 'peek-hero-head' }, [
              svgIcon('eye', { class: 'g-icon sm', palette: 'amber' }),
              'Clue Peek — Intercepting',
            ]),
            el('div', {
              class: 'peek-hero-sub',
              text: 'Waiting for 1 random Agent to submit a hint...',
            }),
          ]);
        }
      }

      let actionBody = null;
      if (isMyTurn) {
        const clueInput = el('input', {
          class: 'turn-clue-input',
          type: 'text',
          maxlength: '28',
          autocomplete: 'off',
          placeholder: isChameleonClassic ? 'Blend in with a convincing clue...' : 'Type one word or short clue...',
          value: draftClue,
          onInput: (e) => {
            draftClue = e.target.value;
          },
          onKeydown: (e) => {
            if (e.key === 'Enter' && !e.isComposing) {
              e.preventDefault();
              submitClueNow();
            }
          },
        });

        const submitClueNow = () => {
          const val = (clueInput.value || draftClue || '').trim();
          if (!val) {
            clueInput.focus();
            return;
          }
          draftClue = '';
          clueInput.value = '';
          AudioFX.unlock();
          engine.submitClue(val);
        };

        actionBody = el(
          'form',
          {
            class: 'turn-clue-form',
            onSubmit: (e) => {
              e.preventDefault();
              submitClueNow();
            },
          },
          [
            clueInput,
            el(
              'button',
              {
                class: 'btn btn-primary',
                type: 'submit',
                style: 'padding: 12px 20px; font-size: 13.5px;',
                onMousedown: (e) => {
                  // Submit immediately before any incoming re-render can destroy the button mid-click
                  if ((clueInput.value || draftClue || '').trim()) {
                    e.preventDefault();
                    submitClueNow();
                  }
                },
              },
              [
                svgIcon('send', { class: 'g-icon sm', palette: state.mode === 'girgit' ? [['0%', '#ffffff'], ['100%', '#e0e7ff']] : [['0%', '#03150d'], ['100%', '#064e3b']] }),
                'Submit Clue',
              ]
            ),
          ]
        );
      } else if (already) {
        draftClue = '';
        actionBody = el('div', { class: 'turn-locked-bar' }, [
          el('span', { class: 'card-title-left' }, [
            svgIcon('check', { class: 'g-icon sm', palette: 'emerald' }),
            'Clue locked in',
          ]),
          myClue ? el('span', { class: 'turn-locked-word', text: myClue.text }) : null,
        ]);
      } else if (isElim) {
        actionBody = el('p', { class: 'subtext', text: 'You are spectating this round.' });
      } else {
        actionBody = el('p', {
          class: 'subtext',
          text: sequential
            ? 'Listen closely and plan your hint while they decide.'
            : 'Anyone can submit at any time before the timer ends.',
        });
      }

      // Queue (Girgit sequential) OR Submission Tracker (Classic simultaneous)
      let queueWrap = null;
      if (sequential && state.clueOrder && state.clueOrder.length > 0) {
        const items = state.clueOrder.map((uid, idx) => {
          const isDone = submittedIds.includes(uid);
          const isCurrent = state.currentClueUserId === uid;
          return el(
            'div',
            { class: 'turn-step' + (isCurrent ? ' current' : isDone ? ' done' : '') },
            [
              el(
                'span',
                { class: 'turn-step-num' },
                isDone && !isCurrent
                  ? [svgIcon('check', { class: 'g-icon xs', palette: 'emerald' })]
                  : [String(idx + 1)]
              ),
              renderProfileChip(uid, { size: 'sm', avatar: false }),
              isCurrent ? el('span', { class: 'turn-now-tag', text: 'Now' }) : null,
            ]
          );
        });

        // Keep eliminated players visible with strikethrough + OUT badge
        const elimList = state.players.filter((p) => state.eliminatedIds.includes(p.id));
        elimList.forEach((p) => {
          items.push(
            el('div', { class: 'turn-step eliminated-out', title: 'Eliminated — skipped this round' }, [
              el('span', { class: 'turn-step-num out' }, [
                svgIcon('ghost', { class: 'g-icon xs', palette: 'muted' }),
              ]),
              renderEliminatedChip(p.id, { size: 'sm', avatar: false }),
              el('span', { class: 'out-badge-mini', text: 'Out' }),
            ])
          );
        });

        queueWrap = el('div', { class: 'turn-queue-wrap' }, [
          el('div', { class: 'turn-queue-label' }, [
            el('span', { text: 'Turn Order' }),
            el('span', { text: submittedIds.length + ' / ' + state.clueOrder.length + ' done' }),
          ]),
          el('div', { class: 'turn-queue' }, items),
        ]);
      } else {
        const activeList = state.players.filter((p) => !state.eliminatedIds.includes(p.id));
        const items = activeList.map((p) => {
          const isDone = submittedIds.includes(p.id);
          return el(
            'div',
            { class: 'turn-step' + (isDone ? ' done' : '') },
            [
              el(
                'span',
                { class: 'turn-step-num' },
                isDone
                  ? [svgIcon('check', { class: 'g-icon xs', palette: 'emerald' })]
                  : [el('span', { class: 'status-dot turn' })]
              ),
              renderProfileChip(p.id, { size: 'sm', avatar: false }),
            ]
          );
        });

        queueWrap = el('div', { class: 'turn-queue-wrap' }, [
          el('div', { class: 'turn-queue-label' }, [
            el('span', { text: 'Submissions (Everyone at once)' }),
            el('span', { text: submittedIds.length + ' / ' + activeList.length + ' ready' }),
          ]),
          el('div', { class: 'turn-queue' }, items),
        ]);
      }

      // Classic: Side-by-Side 3x3 Arena + Clue Card. Girgit: Full-width Turn Spotlight (NO word board!)
      if (state.mode === 'girgit') {
        nodes.push(el('div', { class: arenaClass }, [heroHead, progressBar, chameleonHintBox, actionBody, queueWrap]));
      } else {
        nodes.push(
          el('div', { class: 'clue-workspace' }, [
            renderWordBoard(state, false),
            el('div', { class: arenaClass }, [heroHead, progressBar, chameleonHintBox, actionBody, queueWrap]),
          ])
        );
      }

      // Clue feed below: in Classic, Agents see live feed while Chameleon sees ONLY their single peek!
      if (isChameleonClassic) {
        nodes.push(
          el('div', { class: 'card' }, [
            el('div', { class: 'card-title' }, [
              el('span', { class: 'card-title-left' }, [
                svgIcon('lock', { class: 'g-icon sm', palette: 'amber' }),
                'Other Agents Clues Hidden',
              ]),
              el('span', { class: 'badge warn', text: '1-Hint Peek Only' }),
            ]),
            el('p', {
              class: 'subtext',
              text: 'As the Chameleon, you only receive 1 random Agent hint during the clue phase. All clues reveal once Discussion begins.',
            }),
          ])
        );
      } else {
        const feedList = state.mode === 'classic' ? snapshot.agentClueFeed : state.clues;
        nodes.push(
          el('div', { class: 'card' }, [
            el('div', { class: 'card-title' }, [
              el('span', { class: 'card-title-left' }, [
                svgIcon('chat', { class: 'g-icon sm', palette: 'blue' }),
                state.mode === 'classic' ? 'Live Agent Clue Feed' : 'Round ' + state.round + ' Clues (Live)',
              ]),
              el('span', { class: 'badge', text: submittedIds.length + '/' + state.clueOrder.length }),
            ]),
            renderClueList(state, feedList),
          ])
        );
        const pastCard = renderPastCluesCard(state);
        if (pastCard) nodes.push(pastCard);
      }
      return nodes;
    }

    if (state.phase === 'DISCUSSION') {
      const amReady = state.discussionReadyIds.includes(myId);
      const aliveOnline = state.players.filter(
        (p) => !state.eliminatedIds.includes(p.id) && p.online
      );
      const readyCount = aliveOnline.filter((p) =>
        state.discussionReadyIds.includes(p.id)
      ).length;
      const totalAlive = aliveOnline.length;
      const allWaitLabel =
        totalAlive > 0 ? readyCount + ' / ' + totalAlive + ' Ready' : '0 Ready';

      nodes.push(
        el('div', { class: 'card' }, [
          el('div', { class: 'card-title' }, [
            el('span', { class: 'card-title-left' }, [
              svgIcon('users', { class: 'g-icon sm', palette: 'blue' }),
              'Discussion Phase',
            ]),
            el('span', { class: 'badge info', text: 'Debate clues' }),
          ]),
          renderClueList(state),
          el('div', { class: 'vote-ready-panel' }, [
            el('div', { class: 'vote-ready-head' }, [
              el('div', { class: 'vote-ready-action' }, [
                !isElim
                  ? el(
                      'button',
                      {
                        type: 'button',
                        class: 'btn ' + (amReady ? 'btn-ready-done' : 'btn-primary'),
                        disabled: amReady,
                        onClick: () => engine.markDiscussionReady(),
                      },
                      [
                        svgIcon('check', {
                          class: 'g-icon sm',
                          palette: amReady
                            ? pal
                            : state.mode === 'girgit'
                              ? [['0%', '#ffffff'], ['100%', '#e0e7ff']]
                              : [['0%', '#03150d'], ['100%', '#064e3b']],
                        }),
                        amReady ? 'Ready (Waiting for others)' : 'Ready to Vote',
                      ]
                    )
                  : el('span', { class: 'subtext', text: 'Waiting for alive players to vote...' }),
              ]),
              el('span', {
                class: 'badge ' + (readyCount > 0 ? 'accent' : ''),
                text: allWaitLabel,
              }),
            ]),
            el(
              'div',
              { class: 'vote-ready-list' },
              aliveOnline
                .map((p) => {
                  const isReady = state.discussionReadyIds.includes(p.id);
                  return el(
                    'div',
                    { class: 'vote-ready-chip' + (isReady ? ' ready' : '') },
                    [
                      renderProfileChip(p.id, { size: 'sm' }),
                      isReady
                        ? svgIcon('check', { class: 'g-icon xs', palette: pal })
                        : el('span', { class: 'vote-wait-dot', title: 'Still discussing' }),
                    ]
                  );
                })
                .concat(
                  state.players
                    .filter((p) => state.eliminatedIds.includes(p.id))
                    .map((p) =>
                      el('div', { class: 'vote-ready-chip eliminated-out', title: 'Eliminated' }, [
                        renderEliminatedChip(p.id, { size: 'sm' }),
                        el('span', { class: 'out-badge-mini', text: 'Out' }),
                      ])
                    )
                )
            ),
          ]),
        ])
      );
      nodes.push(renderWordBoard(state, false));
      const pastDiscuss = renderPastCluesCard(state);
      if (pastDiscuss) nodes.push(pastDiscuss);
      return nodes;
    }

    if (state.phase === 'VOTING') {
      const myVote = state.votes.find((v) => v.voterId === myId);
      const alive = state.players.filter((p) => !state.eliminatedIds.includes(p.id));
      nodes.push(
        el('div', { class: 'card' }, [
          el('div', { class: 'card-title' }, [
            el('span', { class: 'card-title-left' }, [
              svgIcon('alert', { class: 'g-icon sm', palette: 'crimson' }),
              state.isRevote ? 'Sudden-Death Revote (15s)' : 'Vote Out the Impostor',
            ]),
            el('span', { class: 'badge danger', text: state.votes.length + '/' + alive.filter((p) => p.online).length + ' voted' }),
          ]),
          el(
            'div',
            { class: 'vote-grid' },
            alive
              .map((p) => {
                const selected = myVote && myVote.targetId === p.id;
                const votesFor = state.votes.filter((v) => v.targetId === p.id).length;
                return el(
                  'button',
                  {
                    class: 'vote-btn' + (selected ? ' selected' : ''),
                    disabled: isElim,
                    onClick: () => engine.submitVote(p.id),
                  },
                  [
                    renderProfileChip(p.id, { size: 'sm' }),
                    el('span', {
                      class: 'badge ' + (selected ? 'danger' : ''),
                      text: votesFor > 0 ? votesFor + ' vote' + (votesFor > 1 ? 's' : '') : selected ? 'Picked' : 'Vote',
                    }),
                  ]
                );
              })
              .concat(
                state.players
                  .filter((p) => state.eliminatedIds.includes(p.id))
                  .map((p) =>
                    el(
                      'button',
                      {
                        type: 'button',
                        class: 'vote-btn eliminated-out',
                        disabled: true,
                        title: 'Already eliminated',
                      },
                      [
                        renderEliminatedChip(p.id, { size: 'sm' }),
                        el('span', { class: 'out-badge-mini', text: 'Out' }),
                      ]
                    )
                  )
              )
          ),
          state.mode === 'girgit' && !isElim
            ? el('div', { class: 'row-wrap', style: 'margin-top:9px;' }, [
                el('button', {
                  class: 'btn btn-sm' + (myVote && myVote.targetId === 'skip' ? ' btn-danger' : ''),
                  text: 'Skip Vote',
                  onClick: () => engine.submitVote('skip'),
                }),
              ])
            : null,
          owner
            ? el('div', { class: 'row-wrap', style: 'margin-top:9px;' }, [
                el('button', { class: 'btn btn-sm', text: 'Tally Votes Now', onClick: () => engine.forceEndPhase() }),
              ])
            : null,
        ])
      );
      nodes.push(
        el('div', { class: 'card' }, [
          el('div', { class: 'card-title', text: 'Clues Recap' }),
          renderClueList(state),
        ])
      );
      return nodes;
    }

    if (state.phase === 'CHAMELEON_GUESS') {
      const iAmChameleon = Boolean(snapshot.myReveal && snapshot.myReveal.isImpostor);
      const chamId =
        Array.isArray(state.revealedImpostorIds) && state.revealedImpostorIds.length > 0
          ? state.revealedImpostorIds[0]
          : state.lastEliminatedId;
      const timeLeft = getTimeLeft();
      const urgent = timeLeft > 0 && timeLeft <= 10;

      const timerBlock = el('div', { class: 'guess-timer-wrap' }, [
        el('div', { class: 'guess-timer-head' }, [
          el('span', {
            class: 'guess-timer-label',
            text: iAmChameleon ? 'Final chance countdown' : 'Chameleon guessing countdown',
          }),
          el(
            'span',
            {
              class: 'turn-timer-badge' + (urgent ? ' urgent' : ''),
              'data-timer-pill': '1',
            },
            [
              svgIcon('clock', { class: 'g-icon xs', palette: urgent ? 'crimson' : 'amber' }),
              el('span', { 'data-timer-text': '1', text: formatTimer(timeLeft) }),
            ]
          ),
        ]),
        el('div', { class: 'turn-progress-track' }, [
          el('div', {
            class: 'turn-progress-fill' + (urgent ? ' urgent' : timeLeft <= 20 ? ' warn' : ''),
            'data-timer-bar': '1',
            'data-total-sec': '30',
            style: 'width:' + Math.max(0, Math.min(100, (timeLeft / 30) * 100)).toFixed(1) + '%',
          }),
        ]),
      ]);

      let guessBody = null;
      if (iAmChameleon) {
        const guessInput = el('input', {
          class: 'turn-clue-input guess-input',
          type: 'text',
          maxlength: '40',
          autocomplete: 'off',
          placeholder: 'Type the secret word to win...',
          value: draftGuess,
          onInput: (e) => {
            draftGuess = e.target.value;
          },
          onKeydown: (e) => {
            if (e.key === 'Enter' && !e.isComposing) {
              e.preventDefault();
              submitGuessNow();
            }
          },
        });

        const submitGuessNow = (overrideWord) => {
          const val = String(
            overrideWord !== undefined ? overrideWord : guessInput.value || draftGuess || ''
          ).trim();
          if (!val) {
            guessInput.focus();
            return;
          }
          draftGuess = '';
          guessInput.value = '';
          AudioFX.unlock();
          engine.submitGuess(val);
        };

        const quickPicks =
          Array.isArray(state.boardWords) && state.boardWords.length > 0
            ? el('div', { class: 'guess-picks-wrap' }, [
                el('div', { class: 'guess-picks-label', text: 'Or tap a word from the 3x3 board' }),
                el(
                  'div',
                  { class: 'guess-picks-grid' },
                  state.boardWords.map((w) =>
                    el(
                      'button',
                      {
                        type: 'button',
                        class: 'guess-pick-btn',
                        onClick: () => submitGuessNow(w),
                      },
                      [w]
                    )
                  )
                ),
              ])
            : null;

        guessBody = el('div', { class: 'guess-action-wrap' }, [
          el(
            'form',
            {
              class: 'turn-clue-form guess-form',
              onSubmit: (e) => {
                e.preventDefault();
                submitGuessNow();
              },
            },
            [
              guessInput,
              el(
                'button',
                {
                  class: 'btn btn-danger guess-submit-btn',
                  type: 'submit',
                  onMousedown: (e) => {
                    if ((guessInput.value || draftGuess || '').trim()) {
                      e.preventDefault();
                      submitGuessNow();
                    }
                  },
                },
                [
                  svgIcon('target', {
                    class: 'g-icon sm',
                    palette: [['0%', '#ffffff'], ['100%', '#fecdd3']],
                  }),
                  'Submit Guess',
                ]
              ),
            ]
          ),
          quickPicks,
        ]);
      } else {
        guessBody = el('div', { class: 'guess-wait-block' }, [
          chamId
            ? el('div', { class: 'elim-cham-spotlight' }, [
                el('span', { class: 'elim-cham-label' }, [
                  svgIcon('chameleon', { class: 'g-icon sm', palette: 'crimson' }),
                  'Caught Chameleon',
                ]),
                el('span', { class: 'elim-cham-chip' }, [
                  renderProfileChip(chamId, { size: 'sm' }),
                ]),
              ])
            : null,
          el('p', {
            class: 'subtext study-sub',
            text: 'If they guess the secret word, the Chameleon wins (+100 pts). If they miss or time runs out, every Agent wins (+50 pts)!',
          }),
        ]);
      }

      const guessCard = el('div', { class: 'card study-card-girgit guess-card-classic' }, [
        el('div', { class: 'elim-emblem guess-emblem' }, [
          svgIcon('target', { class: 'g-icon lg', palette: 'amber' }),
        ]),
        el('div', { class: 'study-card-head' }, [
          el('div', {
            class: 'section-heading study-heading',
            text: iAmChameleon ? 'You Were Caught — Guess the Secret Word!' : 'Chameleon Caught!',
          }),
          el('p', {
            class: 'subtext study-sub',
            text: iAmChameleon
              ? 'Write the exact secret word below (or tap it from the board) to steal the round and win +100 pts.'
              : 'The Chameleon has one final chance to guess the secret word.',
          }),
        ]),
        timerBlock,
        guessBody,
        el('div', { class: 'study-meta-strip' }, [
          el('span', { class: 'badge warn', text: 'Final Word Guess' }),
          state.category ? el('span', { class: 'badge info', text: state.category }) : null,
          el('span', { class: 'badge', text: 'Round ' + state.round + ' of ' + state.totalRounds }),
        ]),
      ]);

      const cluesCard = el('div', { class: 'card' }, [
        el('div', { class: 'card-title' }, [
          el('span', { class: 'card-title-left' }, [
            svgIcon('chat', { class: 'g-icon sm', palette: 'blue' }),
            'Round Clues Recap',
          ]),
          el('span', { class: 'badge', text: state.clues.length + ' clues' }),
        ]),
        renderClueList(state),
      ]);

      nodes.push(
        el('div', { class: 'girgit-reveal-shell guess-shell' }, [
          renderRoleBanner(state, true),
          guessCard,
          cluesCard,
        ])
      );
      return nodes;
    }

    if (state.phase === 'REVEAL' || state.phase === 'ELIMINATION') {
      if (state.mode === 'girgit' && state.phase === 'ELIMINATION') {
        const aliveCount = state.players.filter(
          (p) => !state.eliminatedIds.includes(p.id) && p.online
        ).length;
        const totalPlayers = state.players.filter((p) => p.online).length;
        const isBad = Boolean(state.lastEliminatedId && !state.lastEliminatedWasImpostor);

        const elimCard = el('div', { class: 'card study-card-girgit elim-card-girgit' }, [
          el('div', { class: 'elim-emblem' + (isBad ? ' bad' : '') }, [
            svgIcon(
              state.lastEliminatedWasImpostor ? 'shield' : isBad ? 'alert' : 'clock',
              {
                class: 'g-icon lg',
                palette: state.lastEliminatedWasImpostor ? 'emerald' : isBad ? 'crimson' : 'blue',
              }
            ),
          ]),
          el('div', { class: 'study-card-head' }, [
            el('div', { class: 'section-heading study-heading', text: outcomeLabel(state) }),
            el('p', {
              class: 'subtext study-sub',
              text: 'The same category, secret word, and decoy word carry into the next round.',
            }),
          ]),
          state.lastEliminatedId
            ? el('div', { class: 'elim-voted-row' }, [
                el('span', { class: 'subtext', text: 'Voted out:' }),
                el('span', { class: 'elim-voted-chip' }, [
                  renderProfileChip(state.lastEliminatedId, { size: 'sm' }),
                ]),
              ])
            : null,
          el('div', { class: 'study-actions' }, [
            owner
              ? el(
                  'button',
                  {
                    class: 'btn btn-primary study-ready-btn',
                    onClick: () => engine.nextRound(),
                  },
                  [
                    svgIcon('arrowRight', {
                      class: 'g-icon sm',
                      palette: [['0%', '#ffffff'], ['100%', '#e0e7ff']],
                    }),
                    'Next Round',
                  ]
                )
              : el('span', {
                  class: 'subtext',
                  text: 'Waiting for the Host to start the next round...',
                }),
          ]),
          el('div', { class: 'study-meta-strip' }, [
            el('span', { class: 'badge accent', text: 'Same word continues' }),
            el('span', { class: 'badge', text: aliveCount + ' / ' + totalPlayers + ' alive' }),
            el('span', { class: 'badge', text: 'Round ' + state.round + ' of ' + state.totalRounds }),
          ]),
        ]);

        const shellNodes = [renderRoleBanner(state, true), elimCard];
        const pastDiscuss = renderPastCluesCard(state);
        if (pastDiscuss) shellNodes.push(pastDiscuss);
        nodes.push(el('div', { class: 'girgit-reveal-shell' }, shellNodes));
        return nodes;
      }

      // Classic Chameleon REVEAL — centered card spotlighting WHO the Chameleon was
      const impostorWon = state.winner === 'impostors';
      const innocentOut =
        state.outcome === 'chameleon_escaped' && Boolean(state.lastEliminatedId);
      const revealedChamId =
        Array.isArray(state.revealedImpostorIds) && state.revealedImpostorIds.length > 0
          ? state.revealedImpostorIds[0]
          : null;
      const classicSub = innocentOut
        ? 'Wrong suspect! The real Chameleon escaped — all players return for the next round.'
        : state.outcome === 'tie_chameleon_escaped'
          ? 'Vote tied! The Chameleon escaped — all players return for the next round.'
          : state.outcome === 'chameleon_caught_but_guessed'
            ? 'Caught, but guessed the secret word! All players return for the next round.'
            : 'Agents unmasked the Chameleon! All players return for the next round.';

      const revealCard = el(
        'div',
        {
          class:
            'card study-card-girgit elim-card-girgit elim-card-classic' +
            (impostorWon ? ' impostor-win' : ' agents-win'),
        },
        [
          el('div', { class: 'elim-emblem' + (impostorWon ? ' bad' : ' good') }, [
            svgIcon(impostorWon ? 'chameleon' : 'shield', {
              class: 'g-icon lg',
              palette: impostorWon ? 'crimson' : 'emerald',
            }),
          ]),
          el('div', { class: 'study-card-head' }, [
            el('div', { class: 'section-heading study-heading', text: outcomeLabel(state) }),
            el('p', {
              class: 'subtext study-sub',
              text: classicSub,
            }),
          ]),
          revealedChamId
            ? el('div', { class: 'elim-cham-spotlight' }, [
                el('span', { class: 'elim-cham-label' }, [
                  svgIcon('chameleon', { class: 'g-icon sm', palette: 'crimson' }),
                  'The Chameleon was',
                ]),
                el('span', { class: 'elim-cham-chip' }, [
                  renderProfileChip(revealedChamId, { size: 'sm' }),
                ]),
              ])
            : null,
          innocentOut
            ? el('div', { class: 'elim-voted-row' }, [
                el('span', { class: 'subtext', text: 'Wrongly voted:' }),
                el('span', { class: 'elim-wrong-chip' }, [
                  renderProfileChip(state.lastEliminatedId, { size: 'sm' }),
                  el('span', { class: 'badge', text: 'Innocent' }),
                ]),
              ])
            : null,
          state.revealedSecretWord
            ? el('div', { class: 'elim-words-row' }, [
                el('span', { class: 'badge accent', text: 'Secret: ' + state.revealedSecretWord }),
                state.chameleonGuess
                  ? el('span', { class: 'badge warn', text: 'Guess: ' + state.chameleonGuess })
                  : null,
              ])
            : null,
          el('div', { class: 'study-actions' }, [
            owner
              ? el(
                  'button',
                  {
                    class: 'btn btn-primary study-ready-btn',
                    onClick: () => engine.nextRound(),
                  },
                  [
                    svgIcon('arrowRight', {
                      class: 'g-icon sm',
                      palette: [['0%', '#03150d'], ['100%', '#064e3b']],
                    }),
                    'Next Round',
                  ]
                )
              : el('span', {
                  class: 'subtext',
                  text: 'Waiting for the Host to start the next round...',
                }),
          ]),
          el('div', { class: 'study-meta-strip' }, [
            el('span', {
              class: 'badge ' + (impostorWon ? 'danger' : 'accent'),
              text: impostorWon ? '+100 pts to Chameleon' : '+50 pts to all Agents',
            }),
            el('span', { class: 'badge', text: 'All players continue' }),
            el('span', { class: 'badge', text: 'Round ' + state.round + ' of ' + state.totalRounds }),
          ]),
        ]
      );

      const shellNodes = [renderRoleBanner(state, true), revealCard];
      const pastDiscuss = renderPastCluesCard(state);
      if (pastDiscuss) shellNodes.push(pastDiscuss);
      nodes.push(el('div', { class: 'girgit-reveal-shell' }, shellNodes));
      return nodes;
    }

    if (state.phase === 'GAME_OVER') {
      const sorted = state.players.slice().sort((a, b) => b.score - a.score);
      const maxScore = sorted.length > 0 ? sorted[0].score : 0;
      const topScore = Math.max(1, maxScore);
      const winners = sorted.filter((p) => p.score === maxScore && maxScore > 0);
      const isClassic = state.mode === 'classic';
      const isTieMatch = isClassic && winners.length > 1;
      const impostorWin = !isClassic && state.winner === 'impostors';

      // Competition ranking (1, 1, 3) so tied leaders share rank #1 and crown
      const ranks = [];
      for (let i = 0; i < sorted.length; i++) {
        if (i > 0 && sorted[i].score === sorted[i - 1].score) {
          ranks.push(ranks[i - 1]);
        } else {
          ranks.push(i + 1);
        }
      }

      // Compute exact round tally & per-player Classic stats from state.history
      const historyList = Array.isArray(state.history) ? state.history : [];
      let agentRoundWins = 0;
      let chamRoundWins = 0;
      const playerStats = {};
      state.players.forEach((p) => {
        playerStats[p.id] = { chamRounds: 0, chamWins: 0, agentWins: 0 };
      });
      historyList.forEach((h) => {
        const impIds = Array.isArray(h.impostorIds) ? h.impostorIds : [];
        const agentsWonRound =
          h.winner === 'agents' ||
          h.outcome === 'chameleon_caught' ||
          h.outcome === 'girgit_eliminated';
        if (agentsWonRound) agentRoundWins += 1;
        else chamRoundWins += 1;
        if (isClassic) {
          state.players.forEach((p) => {
            const st = playerStats[p.id];
            if (!st) return;
            if (impIds.includes(p.id)) {
              st.chamRounds += 1;
              if (!agentsWonRound) st.chamWins += 1;
            } else if (agentsWonRound) {
              st.agentWins += 1;
            }
          });
        }
      });

      function recapBadge(outcome) {
        switch (outcome) {
          case 'chameleon_caught':
          case 'girgit_eliminated':
            return { cls: 'caught', text: 'Caught' };
          case 'chameleon_caught_but_guessed':
          case 'girgit_guessed_word':
            return { cls: 'guessed', text: 'Guessed' };
          case 'girgit_instant_win':
            return { cls: 'escaped', text: 'Instant Win' };
          case 'tie_no_elimination':
            return { cls: 'tie', text: 'Tie' };
          case 'tie_chameleon_escaped':
          case 'chameleon_escaped':
          case 'agent_eliminated':
            return { cls: 'escaped', text: 'Escaped' };
          default:
            return { cls: 'tie', text: 'Done' };
        }
      }

      const roundsLabel =
        historyList.length + (historyList.length === 1 ? ' Round' : ' Rounds');

      // ── Classic Chameleon: Clean, Simple, Centered Leaderboard ──────────
      if (isClassic) {
        const subParts = [
          winners.length > 0
            ? maxScore + (isTieMatch ? ' pts each' : ' pts')
            : 'Match complete',
          'Agents ' + agentRoundWins + ' – ' + chamRoundWins + ' Chameleon',
        ];

        const hero = el('div', { class: 'cl-lb-hero' }, [
          el('div', { class: 'cl-lb-emblem' }, [
            svgIcon(isTieMatch ? 'users' : 'crown', {
              class: 'g-icon md',
              palette: 'gold',
            }),
          ]),
          el('div', { class: 'cl-lb-eyebrow', text: 'Classic · ' + roundsLabel }),
          el('h2', {
            class: 'cl-lb-title',
            text:
              winners.length === 0
                ? 'Game Over'
                : isTieMatch
                ? 'Tie for 1st Place'
                : 'Champion',
          }),
          winners.length > 0
            ? el(
                'div',
                { class: 'cl-lb-winners' },
                winners.map((w) =>
                  el('span', { class: 'cl-lb-winner-item' }, [
                    renderProfileChip(w.id, { size: 'lg' }),
                  ])
                )
              )
            : null,
          el('p', { class: 'cl-lb-summary', text: subParts.join('  ·  ') }),
        ]);

        const standingsCard = el('div', { class: 'cl-lb-card' }, [
          el('div', { class: 'cl-lb-card-head' }, [
            el('span', { text: 'Standings' }),
            el('span', { text: sorted.length + ' players' }),
          ]),
          el(
            'div',
            { class: 'cl-lb-list' },
            sorted.map((p, idx) => {
              const rank = ranks[idx];
              const isLeader = rank === 1 && maxScore > 0;
              const st = playerStats[p.id];
              const noteParts = [];
              if (st) {
                if (st.chamWins > 0) noteParts.push(st.chamWins + ' Cham');
                if (st.agentWins > 0) noteParts.push(st.agentWins + ' Agent');
              }
              const totalWins = st ? st.chamWins + st.agentWins : 0;
              const noteText =
                noteParts.length > 0
                  ? noteParts.join(' · ') + (totalWins === 1 ? ' win' : ' wins')
                  : '0 wins';

              return el('div', { class: 'cl-lb-row rank-' + rank + (isLeader ? ' leader' : '') }, [
                el('span', { class: 'cl-lb-rank', text: String(rank) }),
                el('div', { class: 'cl-lb-player' }, [
                  renderProfileChip(p.id, { size: isLeader ? 'lg' : 'sm' }),
                  isLeader
                    ? el('span', { class: 'cl-lb-crown', title: isTieMatch ? 'Tied 1st' : '1st place' }, [
                        svgIcon('crown', { class: 'g-icon xs', palette: 'gold' }),
                      ])
                    : null,
                ]),
                el('span', { class: 'cl-lb-note', text: noteText }),
                el('div', { class: 'cl-lb-score' }, [
                  el('strong', { text: String(p.score) }),
                  el('span', { text: 'pts' }),
                ]),
              ]);
            })
          ),
        ]);

        const recapCard =
          historyList.length > 0
            ? el('div', { class: 'cl-lb-card' }, [
                el('div', { class: 'cl-lb-card-head' }, [
                  el('span', { text: 'Rounds' }),
                  el('span', { text: roundsLabel }),
                ]),
                el(
                  'div',
                  { class: 'cl-lb-list' },
                  historyList.map((h) => {
                    const badge = recapBadge(h.outcome);
                    const impIds = Array.isArray(h.impostorIds) ? h.impostorIds : [];
                    const isTimeoutGuess = h.chameleonGuess === '(timed out)';
                    const metaBits = [];
                    if (h.category) metaBits.push(h.category);
                    if (h.chameleonGuess) {
                      metaBits.push(
                        isTimeoutGuess
                          ? 'Timed out'
                          : h.outcome === 'chameleon_caught'
                          ? 'Missed ' + h.chameleonGuess
                          : 'Guessed ' + h.chameleonGuess
                      );
                    }
                    return el('div', { class: 'cl-recap-row' }, [
                      el('span', { class: 'cl-recap-num', text: 'R' + h.round }),
                      el('div', { class: 'cl-recap-word' }, [
                        el('strong', { text: h.secretWord || '—' }),
                        metaBits.length > 0
                          ? el('span', { class: 'cl-recap-meta', text: metaBits.join(' · ') })
                          : null,
                      ]),
                      el(
                        'div',
                        { class: 'cl-recap-cham' },
                        impIds.length > 0
                          ? [
                              el('span', { class: 'cl-recap-tag', text: 'Cham' }),
                              ...impIds.map((id) =>
                                renderProfileChip(id, { size: 'sm', avatar: false })
                              ),
                            ]
                          : []
                      ),
                      el('span', { class: 'cl-recap-status ' + badge.cls, text: badge.text }),
                    ]);
                  })
                ),
              ])
            : null;

        const footerAction = el('div', { class: 'cl-lb-actions' }, [
          owner
            ? el(
                'button',
                { class: 'btn btn-primary cl-lb-play-btn', onClick: () => engine.playAgain() },
                [
                  svgIcon('refresh', {
                    class: 'g-icon sm',
                    palette: [['0%', '#03150d'], ['100%', '#064e3b']],
                  }),
                  'Play Again',
                ]
              )
            : el('span', { class: 'cl-lb-waiting', text: 'Waiting for Host to start a new game' }),
        ]);

        nodes.push(
          el('div', { class: 'cl-lb-shell' }, [
            hero,
            standingsCard,
            footerAction,
            recapCard,
          ])
        );
        return nodes;
      }

      // ── Modern Girgit Word-Guess / Instant Win: Centered Spotlight ──────
      if (
        state.mode === 'girgit' &&
        (state.outcome === 'girgit_instant_win' || state.outcome === 'girgit_guessed_word')
      ) {
        const isInstant = state.outcome === 'girgit_instant_win';
        const guesserId =
          state.winnerClueUserId ||
          state.lastEliminatedId ||
          (Array.isArray(state.revealedImpostorIds) ? state.revealedImpostorIds[0] : null);
        const girgitTeamIds = Array.isArray(state.revealedImpostorIds)
          ? state.revealedImpostorIds
          : guesserId
          ? [guesserId]
          : [];
        const hasAllies = girgitTeamIds.length > 1;
        const secretWord = state.revealedSecretWord || '—';
        const decoyWord = state.revealedDecoyWord || '';

        const spotlightCard = el('div', { class: 'gw-card' }, [
          el('div', { class: 'gw-emblem' }, [
            svgIcon('target', { class: 'g-icon lg', palette: 'crimson' }),
          ]),
          el('div', {
            class: 'gw-eyebrow',
            text: isInstant ? 'Modern Girgit · Instant Win' : 'Modern Girgit · Word Guessed',
          }),
          el('h2', {
            class: 'gw-title',
            text: hasAllies ? 'Girgits Win!' : 'Girgit Wins!',
          }),
          el('p', {
            class: 'gw-sub',
            text: isInstant
              ? 'Typed the exact secret word as a clue and ended the game instantly.'
              : 'Guessed the exact secret word to steal the victory.',
          }),
          guesserId
            ? el('div', { class: 'gw-guesser-row' }, [
                el('span', { class: 'gw-guesser-chip' }, [
                  renderProfileChip(guesserId, { size: 'lg' }),
                ]),
                el('span', { class: 'gw-guesser-verb', text: 'guessed the secret word' }),
              ])
            : null,
          el('div', { class: 'gw-words-grid' + (decoyWord ? '' : ' single') }, [
            el('div', { class: 'gw-word-box secret' }, [
              el('span', { class: 'gw-word-label', text: 'Secret Word' }),
              el('strong', { class: 'gw-word-value', text: secretWord }),
            ]),
            decoyWord
              ? el('div', { class: 'gw-word-box decoy' }, [
                  el('span', { class: 'gw-word-label', text: 'Decoy Word' }),
                  el('strong', { class: 'gw-word-value', text: decoyWord }),
                ])
              : null,
          ]),
          hasAllies
            ? el('div', { class: 'gw-allies-row' }, [
                el('span', { class: 'gw-allies-label', text: 'Girgit Team' }),
                ...girgitTeamIds.map((id) =>
                  el('span', { class: 'gw-ally-chip' }, [
                    renderProfileChip(id, { size: 'sm' }),
                  ])
                ),
              ])
            : null,
          el('div', {
            class: 'gw-foot-meta',
            text:
              '+100 pts to ' +
              (hasAllies ? 'all Girgits' : 'Girgit') +
              '  ·  Round ' +
              state.round +
              ' of ' +
              state.totalRounds +
              (state.category ? '  ·  ' + state.category : ''),
          }),
        ]);

        const standingsCard = el('div', { class: 'cl-lb-card gw-lb-card' }, [
          el('div', { class: 'cl-lb-card-head' }, [
            el('span', { text: 'Standings' }),
            el('span', { text: sorted.length + ' players' }),
          ]),
          el(
            'div',
            { class: 'cl-lb-list' },
            sorted.map((p, idx) => {
              const rank = ranks[idx];
              const isGirgit = girgitTeamIds.includes(p.id);
              const isOut =
                Array.isArray(state.eliminatedIds) && state.eliminatedIds.includes(p.id);
              return el(
                'div',
                { class: 'cl-lb-row gw-lb-row rank-' + rank + (isGirgit ? ' gw-win-row' : '') },
                [
                  el('span', { class: 'cl-lb-rank', text: String(rank) }),
                  el('div', { class: 'cl-lb-player' }, [
                    isOut
                      ? renderEliminatedChip(p.id, { size: 'sm' })
                      : renderProfileChip(p.id, { size: isGirgit ? 'lg' : 'sm' }),
                    isGirgit
                      ? el('span', { class: 'gw-role-tag', text: 'Girgit' })
                      : null,
                  ]),
                  el('span', {
                    class: 'cl-lb-note',
                    text: isGirgit
                      ? p.id === guesserId
                        ? 'Guessed word'
                        : 'Girgit win'
                      : isOut
                      ? 'Eliminated'
                      : 'Agent',
                  }),
                  el('div', { class: 'cl-lb-score' }, [
                    el('strong', { text: String(p.score) }),
                    el('span', { text: 'pts' }),
                  ]),
                ]
              );
            })
          ),
        ]);

        const actionsBar = el('div', { class: 'cl-lb-actions' }, [
          owner
            ? el(
                'button',
                { class: 'btn btn-primary cl-lb-play-btn', onClick: () => engine.playAgain() },
                [
                  svgIcon('refresh', {
                    class: 'g-icon sm',
                    palette: [['0%', '#ffffff'], ['100%', '#e0e7ff']],
                  }),
                  'Play Again',
                ]
              )
            : el('span', { class: 'cl-lb-waiting', text: 'Waiting for Host to start a new game' }),
        ]);

        const recapCard =
          historyList.length > 0
            ? el('div', { class: 'cl-lb-card gw-lb-card' }, [
                el('div', { class: 'cl-lb-card-head' }, [
                  el('span', { text: 'Rounds' }),
                  el('span', { text: roundsLabel }),
                ]),
                el(
                  'div',
                  { class: 'cl-lb-list' },
                  historyList.map((h) => {
                    const badge = recapBadge(h.outcome);
                    const impIds = Array.isArray(h.impostorIds) ? h.impostorIds : [];
                    const metaBits = [];
                    if (h.category) metaBits.push(h.category);
                    if (h.decoyWord) metaBits.push('Decoy ' + h.decoyWord);
                    return el('div', { class: 'cl-recap-row' }, [
                      el('span', { class: 'cl-recap-num', text: 'R' + h.round }),
                      el('div', { class: 'cl-recap-word' }, [
                        el('strong', { text: h.secretWord || '—' }),
                        metaBits.length > 0
                          ? el('span', { class: 'cl-recap-meta gw-recap-meta', text: metaBits.join(' · ') })
                          : null,
                      ]),
                      el(
                        'div',
                        { class: 'cl-recap-cham' },
                        impIds.length > 0
                          ? [
                              el('span', { class: 'cl-recap-tag', text: 'Girgit' }),
                              ...impIds.map((id) =>
                                renderProfileChip(id, { size: 'sm', avatar: false })
                              ),
                            ]
                          : []
                      ),
                      el('span', { class: 'cl-recap-status ' + badge.cls, text: badge.text }),
                    ]);
                  })
                ),
              ])
            : null;

        nodes.push(
          el('div', { class: 'cl-lb-shell gw-shell' }, [
            spotlightCard,
            standingsCard,
            actionsBar,
            recapCard,
          ])
        );
        return nodes;
      }

      // ── Modern Girgit: Keep existing layout intact ──────────────────────
      const summaryHeaderLeft = el('div', { class: 'summary-header-left' }, [
        el('div', { class: 'summary-icon-badge' }, [
          svgIcon(impostorWin ? 'chameleon' : 'trophy', {
            class: 'g-icon lg',
            palette: impostorWin ? 'crimson' : 'gold',
          }),
        ]),
        el('div', { class: 'summary-meta-col' }, [
          el('div', {
            class: 'summary-kicker',
            text: 'Match Complete — ' + roundsLabel,
          }),
          el('h2', {
            class: 'summary-title',
            text: state.winner === 'agents' ? 'Agents Win' : 'Girgits Win',
          }),
          el('p', {
            class: 'summary-sub',
            text: sorted[0]
              ? (winners.length > 1
                  ? 'Top score tied: ' + maxScore + ' pts each'
                  : 'Top score: ' + maxScore + ' pts')
              : outcomeLabel(state),
          }),
        ]),
      ]);

      nodes.push(
        el('div', { class: 'summary-header' + (impostorWin ? ' impostor-win' : '') }, [
          summaryHeaderLeft,
          el('div', { class: 'summary-actions' }, [
            owner
              ? el(
                  'button',
                  { class: 'btn btn-primary', onClick: () => engine.playAgain() },
                  [
                    svgIcon('refresh', {
                      class: 'g-icon sm',
                      palette: [['0%', '#ffffff'], ['100%', '#e0e7ff']],
                    }),
                    'Play Again',
                  ]
                )
              : el('span', { class: 'badge', text: 'Waiting for Host' }),
          ]),
        ])
      );

      nodes.push(
        el('div', { class: 'lb-card' }, [
          el('div', { class: 'lb-card-head' }, [
            el('span', { class: 'card-title-left' }, [
              svgIcon('trophy', { class: 'g-icon sm', palette: 'gold' }),
              'Final Standings',
            ]),
            el('span', { text: sorted.length + ' Players' }),
          ]),
          el(
            'div',
            { class: 'lb-rows' },
            sorted.map((p, idx) => {
              const rank = ranks[idx];
              const isLeader = rank === 1 && maxScore > 0;
              const barPct = p.score > 0 ? Math.max(8, Math.round((p.score / topScore) * 100)) : 0;

              return el('div', { class: 'lb-row rank-' + rank + (isLeader ? ' is-leader' : '') }, [
                el('span', { class: 'lb-rank', text: String(rank) }),
                el('div', { class: 'lb-player-col' }, [
                  el('div', { class: 'lb-player' }, [
                    renderProfileChip(p.id, { size: isLeader ? 'lg' : 'sm' }),
                    isLeader
                      ? el('span', { class: 'lb-winner-tag' }, [
                          svgIcon('crown', { class: 'g-icon xs', palette: 'gold' }),
                          '1st',
                        ])
                      : null,
                  ]),
                ]),
                el('div', { class: 'lb-bar-track' }, [
                  el('div', { class: 'lb-bar-fill', style: 'width:' + barPct + '%;' }),
                ]),
                el('div', { class: 'lb-score' }, [
                  String(p.score),
                  el('span', { text: 'pts' }),
                ]),
              ]);
            })
          ),
        ])
      );

      if (historyList.length > 0) {
        nodes.push(
          el('div', { class: 'lb-card' }, [
            el('div', { class: 'lb-card-head' }, [
              el('span', { class: 'card-title-left' }, [
                svgIcon('grid', { class: 'g-icon sm', palette: 'blue' }),
                'Match Recap',
              ]),
              el('span', { text: 'Round by round' }),
            ]),
            el(
              'div',
              { class: 'lb-rows' },
              historyList.map((h) => {
                const badge = recapBadge(h.outcome);
                const impIds = Array.isArray(h.impostorIds) ? h.impostorIds : [];
                return el('div', { class: 'recap-row' }, [
                  el('span', { class: 'recap-round', text: 'R' + h.round }),
                  el('div', { class: 'recap-word-col' }, [
                    el('span', { class: 'recap-word', text: h.secretWord || '—' }),
                    el('div', { class: 'recap-cat' }, [
                      el('span', { text: h.category || '' }),
                      h.decoyWord
                        ? el('span', { class: 'recap-cat-dot', text: '•' })
                        : null,
                      h.decoyWord
                        ? el('span', { class: 'recap-decoy', text: 'Decoy: ' + h.decoyWord })
                        : null,
                    ]),
                  ]),
                  el(
                    'div',
                    { class: 'recap-impostor' },
                    impIds.length > 0
                      ? [
                          el('span', { class: 'recap-role-lbl', text: 'Girgit' }),
                          ...impIds.map((id) => renderProfileChip(id, { size: 'sm', avatar: false })),
                        ]
                      : [el('span', { class: 'recap-cat', text: '—' })]
                  ),
                  el('span', { class: 'recap-pill ' + badge.cls, text: badge.text }),
                ]);
              })
            ),
          ])
        );
      }

      return nodes;
    }

    return nodes;
  }

  // ── Navbar Players Pill + Popover (replaces right sidebar in BOTH editions) ──

  function getGirgitAllyIds(state) {
    if (
      !state ||
      state.mode !== 'girgit' ||
      state.settings.girgitAwareness !== 'aware' ||
      !snapshot.myReveal ||
      !snapshot.myReveal.isImpostor ||
      state.phase === 'LOBBY'
    ) {
      return [];
    }
    const myId = getMyId();
    const list = Array.isArray(snapshot.myReveal.allyIds)
      ? snapshot.myReveal.allyIds
      : [];
    return list.filter((id) => id !== myId);
  }

  function isGirgitFactionActive(state) {
    return getGirgitAllyIds(state).length > 0;
  }

  function renderNavbarPlayers(state, pal) {
    const rawPlayers = state && Array.isArray(state.players) ? state.players : [];
    const ownerId = (state && state.ownerId) || bridge.getOwnerId() || '';
    const me = previewMode ? { id: 'you', role: 'OWNER' } : bridge.getMe();
    const players = rawPlayers.slice();
    // Ensure the room Host always appears in the list (and first)
    const ensureHostId = ownerId || (me && me.role === 'OWNER' ? me.id : '');
    if (ensureHostId && !players.some((p) => p.id === ensureHostId)) {
      players.unshift({ id: ensureHostId, role: 'OWNER', score: 0, online: true });
    }
    players.sort((a, b) => {
      const aHost = a.role === 'OWNER' || (ensureHostId && a.id === ensureHostId) ? 0 : 1;
      const bHost = b.role === 'OWNER' || (ensureHostId && b.id === ensureHostId) ? 0 : 1;
      return aHost - bHost;
    });
    const count = players.length;
    const canSeeAllies = isGirgitFactionActive(state);
    const myId = getMyId();
    const allyList =
      canSeeAllies && snapshot.myReveal && Array.isArray(snapshot.myReveal.allyIds)
        ? snapshot.myReveal.allyIds
        : [];

    const trigger = el(
      'button',
      {
        type: 'button',
        class: 'nav-players-btn' + (playersOpen ? ' open' : ''),
        title: count + ' joined — click to view players',
        'aria-expanded': playersOpen ? 'true' : 'false',
        'aria-label': count + ' players joined',
        onClick: (e) => {
          e.stopPropagation();
          openDropdownKey = null;
          playersOpen = !playersOpen;
          render();
        },
      },
      [
        svgIcon('users', { class: 'g-icon sm', palette: playersOpen ? pal : 'blue' }),
        el('span', { class: 'nav-players-count', text: String(count) }),
      ]
    );

    if (!playersOpen) {
      return el('div', { class: 'nav-players-wrap' }, [trigger]);
    }

    const popover = el(
      'div',
      {
        class: 'nav-players-popover',
        role: 'dialog',
        'aria-label': 'Joined players',
        onClick: (e) => e.stopPropagation(),
      },
      [
        el('div', { class: 'nav-players-pop-head' }, [
          el('span', { class: 'card-title-left' }, [
            svgIcon('users', { class: 'g-icon xs', palette: pal }),
            'Players',
          ]),
          el('span', {
            class: 'badge accent',
            text: count + ' joined',
          }),
        ]),
        el(
          'div',
          { class: 'player-list nav-players-pop-list' },
          players.length === 0
            ? el('div', { class: 'empty-note', text: 'No players yet.' })
            : players.map((p) => {
                const isTurn = state.phase === 'CLUE_TURNS' && state.currentClueUserId === p.id;
                const isElim = state.eliminatedIds.includes(p.id);
                const isKnownAlly = p.id !== myId && allyList.includes(p.id);
                const hasClue =
                  state.phase === 'CLUE_TURNS' &&
                  (Array.isArray(state.submittedClueIds)
                    ? state.submittedClueIds.includes(p.id)
                    : state.clues.some((c) => c.userId === p.id));
                const isDiscReady =
                  state.phase === 'DISCUSSION' &&
                  Array.isArray(state.discussionReadyIds) &&
                  state.discussionReadyIds.includes(p.id);
                const delta = state.scoreDeltas ? state.scoreDeltas[p.id] : 0;
                const isHost =
                  p.role === 'OWNER' || (ensureHostId && p.id === ensureHostId);
                return el(
                  'div',
                  {
                    class:
                      'player-row' +
                      (isTurn ? ' active-turn' : hasClue || isDiscReady ? ' submitted' : '') +
                      (isElim ? ' eliminated' : ''),
                  },
                  [
                    el('div', { class: 'player-row-left' }, [
                      el('span', {
                        class: 'status-dot' + (!p.online ? ' offline' : isTurn ? ' turn' : ''),
                        title: !p.online ? 'Left app' : isTurn ? 'Active turn' : 'In room',
                      }),
                      isElim
                        ? renderEliminatedChip(p.id, { size: 'sm' })
                        : renderProfileChip(p.id, { size: 'sm' }),
                    ]),
                    el('div', { class: 'player-row-right' }, [
                      isKnownAlly ? el('span', { class: 'ally-badge-mini', text: 'Ally' }) : null,
                      isHost
                        ? el('span', { class: 'host-badge-mini', title: 'Room Host' }, [
                            svgIcon('crown', { class: 'g-icon xs', palette: 'gold' }),
                            'Host',
                          ])
                        : null,
                      isElim ? el('span', { class: 'out-badge-mini', text: 'Out' }) : null,
                      isDiscReady ? el('span', { class: 'ready-badge-mini', text: 'Ready' }) : null,
                      hasClue ? svgIcon('check', { class: 'g-icon xs', palette: 'emerald' }) : null,
                      delta > 0 ? el('span', { class: 'score-delta', text: '+' + delta }) : null,
                      el('span', { class: 'score-val', text: p.score }),
                    ]),
                  ]
                );
              })
        ),
      ]
    );

    return el('div', { class: 'nav-players-wrap' }, [trigger, popover]);
  }

  // ── Floating Encrypted Girgit Faction Chat (STRICTLY 2+ Girgits only) ──

  function renderFloatingGirgitChat(state) {
    const allyIds = getGirgitAllyIds(state);
    if (allyIds.length === 0) return null;

    const myId = getMyId();
    const messages = Array.isArray(snapshot.girgitChat) ? snapshot.girgitChat : [];
    if (girgitChatOpen) {
      girgitChatSeenCount = messages.length;
    }
    const unread = girgitChatOpen ? 0 : Math.max(0, messages.length - girgitChatSeenCount);
    const unreadLabel = unread > 9 ? '9+' : String(unread);

    const toggleChat = () => {
      girgitChatOpen = !girgitChatOpen;
      if (girgitChatOpen) {
        girgitChatSeenCount = messages.length;
        playersOpen = false;
        openDropdownKey = null;
      }
      render();
    };

    const fab = el(
      'button',
      {
        type: 'button',
        class: 'faction-fab' + (girgitChatOpen ? ' open' : ''),
        title: girgitChatOpen ? 'Close Girgit Faction Chat' : 'Girgit Faction Chat (Encrypted)',
        'aria-label': girgitChatOpen ? 'Close Girgit Faction Chat' : 'Open Girgit Faction Chat',
        'aria-expanded': girgitChatOpen ? 'true' : 'false',
        onClick: (e) => {
          e.stopPropagation();
          toggleChat();
        },
      },
      [
        svgIcon(girgitChatOpen ? 'close' : 'chat', {
          class: 'g-icon md',
          palette: [['0%', '#ffffff'], ['100%', '#ffffff']],
        }),
        unread > 0
          ? el('span', { class: 'faction-fab-badge', text: unreadLabel })
          : null,
      ]
    );

    if (!girgitChatOpen) {
      return el('div', { class: 'faction-float-root' }, [fab]);
    }

    const allyChips = el(
      'div',
      { class: 'faction-allies-bar' },
      [
        el('span', { class: 'faction-allies-label', text: 'Allies' }),
        el(
          'div',
          { class: 'faction-allies-chips' },
          allyIds.map((id) =>
            el('span', { class: 'ally-chip' }, [renderProfileChip(id, { size: 'sm' })])
          )
        ),
      ]
    );

    const chatMessages = el(
      'div',
      { class: 'faction-messages' },
      messages.length === 0
        ? el('div', { class: 'faction-empty' }, [
            svgIcon('lock', { class: 'g-icon md', palette: 'crimson' }),
            el('div', { class: 'faction-empty-title', text: 'Encrypted Channel Ready' }),
            el('div', {
              class: 'faction-empty-sub',
              text: 'Only you and your Girgit allies can see messages here.',
            }),
          ])
        : messages.map((m) => {
            const isMine = m.from === myId;
            return el('div', { class: 'faction-msg' + (isMine ? ' mine' : ' ally') }, [
              !isMine
                ? el('div', { class: 'faction-msg-sender' }, [
                    renderProfileChip(m.from, { size: 'sm', avatar: false }),
                  ])
                : null,
              el('div', { class: 'faction-msg-bubble', text: m.text }),
            ]);
          })
    );

    const drawer = el(
      'div',
      {
        class: 'faction-drawer',
        role: 'dialog',
        'aria-label': 'Girgit Faction Chat',
        onClick: (e) => e.stopPropagation(),
      },
      [
        el('div', { class: 'faction-drawer-head' }, [
          el('span', { class: 'faction-drawer-title' }, [
            svgIcon('lock', { class: 'g-icon sm', palette: 'crimson' }),
            el('span', { text: 'Girgit Chat' }),
          ]),
          el('div', { class: 'faction-drawer-head-right' }, [
            el('span', { class: 'badge danger', text: 'Encrypted' }),
            el(
              'button',
              {
                type: 'button',
                class: 'faction-close-btn',
                title: 'Minimize chat',
                'aria-label': 'Minimize chat',
                onClick: toggleChat,
              },
              [svgIcon('close', { class: 'g-icon sm' })]
            ),
          ]),
        ]),
        allyChips,
        chatMessages,
        el(
          'form',
          {
            class: 'faction-form',
            onSubmit: (e) => {
              e.preventDefault();
              const val = draftGirgitChat.trim();
              if (!val) return;
              engine.sendGirgitChat(val);
              draftGirgitChat = '';
            },
          },
          [
            el('input', {
              class: 'text-input faction-input',
              type: 'text',
              maxlength: '160',
              placeholder: 'Whisper to Girgit allies...',
              value: draftGirgitChat,
              onInput: (e) => {
                draftGirgitChat = e.target.value;
              },
            }),
            el(
              'button',
              {
                class: 'faction-send-btn',
                type: 'submit',
                title: 'Send to Girgit allies',
                'aria-label': 'Send',
              },
              [svgIcon('send', { class: 'g-icon sm', palette: [['0%', '#ffffff'], ['100%', '#ffffff']] })]
            ),
          ]
        ),
      ]
    );

    return el('div', { class: 'faction-float-root' }, [drawer, fab]);
  }

  function renderStandaloneGate() {
    appRoot.innerHTML = '';
    appRoot.appendChild(
      el('div', { class: 'boot-screen' }, [
        el('div', { class: 'boot-favicon-wrap' }, [
          svgIcon('faviconMark', { class: 'boot-favicon' }),
        ]),
        el('div', { class: 'boot-title', text: 'CHAMELEONS' }),
        el('div', {
          class: 'boot-sub',
          text: 'Designed for Free4Talk voice rooms. Open inside Free4Talk Developer Mode (?app-store-dev=true), or launch a local preview with bots below.',
        }),
        el('div', { class: 'boot-actions' }, [
          el(
            'button',
            {
              class: 'btn btn-primary',
              onClick: () => startSoloPreview(),
            },
            [
              svgIcon('play', { class: 'g-icon sm', palette: [['0%', '#03150d'], ['100%', '#064e3b']] }),
              'Launch Solo Preview',
            ]
          ),
        ]),
      ])
    );
  }

  function render() {
    const state = snapshot.state;
    const rawMode = state ? state.mode : 'classic';
    const isLobbyPicker = Boolean(state && state.phase === 'LOBBY' && lobbyStep === 'picker');
    const mode = isLobbyPicker ? 'classic' : rawMode;
    if (document.body.getAttribute('data-mode') !== mode) {
      document.body.setAttribute('data-mode', mode);
    }
    const stepAttr = state && state.phase === 'LOBBY' ? lobbyStep : 'active';
    if (document.body.getAttribute('data-lobby-step') !== stepAttr) {
      document.body.setAttribute('data-lobby-step', stepAttr);
    }

    if (!previewMode && !bridge.inIframe) {
      renderStandaloneGate();
      return;
    }

    if (!state) {
      appRoot.innerHTML = '';
      appRoot.appendChild(
        el('div', { class: 'boot-screen' }, [
          el('div', { class: 'boot-favicon-wrap' }, [
            svgIcon('faviconMark', { class: 'boot-favicon' }),
          ]),
          el('div', { class: 'boot-title', text: 'CHAMELEONS' }),
          el('div', {
            class: 'boot-sub',
            text: snapshot.ownerConnected
              ? 'Waiting for the room OWNER to sync the lobby...'
              : 'The room OWNER has left the app. Ask them to reopen Chameleons to continue.',
          }),
        ])
      );
      return;
    }

    // Preserve active input focus, caret position, and stage scroll across updates (no blinking!)
    const activeEl = document.activeElement;
    const wasInput =
      activeEl &&
      activeEl.tagName === 'INPUT' &&
      (activeEl.placeholder || '');
    const selStart = wasInput ? activeEl.selectionStart : null;
    const selEnd = wasInput ? activeEl.selectionEnd : null;
    const prevStage = appRoot.querySelector('.stage');
    const prevScroll = prevStage ? prevStage.scrollTop : 0;

    // Reset lobby to two-card picker when returning from a finished match to LOBBY
    if (state.phase === 'LOBBY' && lastRenderedPhase && lastRenderedPhase !== 'LOBBY') {
      lobbyStep = 'picker';
    }

    // Only play entrance animation when phase, edition, or lobby step actually changes (eliminates flashing!)
    const phaseChanged =
      state.phase !== lastRenderedPhase ||
      mode !== lastRenderedMode ||
      (state.phase === 'LOBBY' && lobbyStep !== lastLobbyStep);
    lastRenderedPhase = state.phase;
    lastRenderedMode = mode;
    lastLobbyStep = lobbyStep;

    const frag = document.createDocumentFragment();

    if (bridge.getDisplayMode() === 'MINIMIZED') {
      frag.appendChild(renderMinimized(state));
      appRoot.replaceChildren(frag);
      return;
    }

    frag.appendChild(renderTopbar(state));

    if (!snapshot.ownerConnected && !amIOwner()) {
      frag.appendChild(
        el('div', { class: 'owner-alert' }, [
          svgIcon('alert', { class: 'g-icon sm', palette: 'amber' }),
          'Host closed the app. Waiting for them to reopen Chameleons in this room...',
        ])
      );
    }

    if (state.phase === 'LOBBY') {
      girgitChatOpen = false;
      girgitChatSeenCount = 0;
      draftClue = '';
      draftGuess = '';
    } else {
      if (state.phase !== 'CLUE_TURNS') draftClue = '';
      if (state.phase !== 'CHAMELEON_GUESS') draftGuess = '';
    }

    const stageContent =
      state.phase === 'LOBBY' ? renderLobby(state) : renderActiveStage(state);
    const stageNodes = Array.isArray(stageContent) ? stageContent.slice() : [stageContent];

    const stageEl = el(
      'main',
      { class: 'stage' + (phaseChanged ? ' phase-enter' : '') },
      stageNodes
    );

    frag.appendChild(el('div', { class: 'main-layout' }, [stageEl]));

    const floatingChat = renderFloatingGirgitChat(state);
    if (floatingChat) frag.appendChild(floatingChat);

    appRoot.replaceChildren(frag);

    // Restore scroll position within same phase so screen never jumps or flashes
    if (!phaseChanged && prevScroll > 0) {
      stageEl.scrollTop = prevScroll;
    }

    const chatBox = appRoot.querySelector('.faction-messages');
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

    if (wasInput) {
      const inputs = appRoot.querySelectorAll('input.text-input, input.turn-clue-input, input.guess-input');
      for (let i = 0; i < inputs.length; i++) {
        if (inputs[i].placeholder === wasInput) {
          inputs[i].focus();
          if (selStart !== null && inputs[i].setSelectionRange) {
            try { inputs[i].setSelectionRange(selStart, selEnd); } catch (_) {}
          }
          break;
        }
      }
    }
  }

  // ── Bootstrap ───────────────────────────────────────────────────────────

  if (!bridge.inIframe) {
    if (new URLSearchParams(window.location.search).get('preview') === '1') {
      startSoloPreview();
    } else {
      renderStandaloneGate();
    }
    return;
  }

  engine = EngineMod.createEngine({
    getMe: () => bridge.getMe(),
    getOwnerId: () => bridge.getOwnerId(),
    getParticipants: () => bridge.getParticipants(),
    isOwner: (id) => bridge.isOwner(id),
    sendTcp: (to, data) => bridge.sendTcp(to, data),
    broadcastTcp: (data) => bridge.broadcastTcp(data),
    onChange: (next) => {
      snapshot = next;
      handlePhaseSound(next.state);
      render();
    },
  });

  bridge.on('displayMode', (mode) => {
    AudioFX.setMinimized(mode === SDK.DISPLAY_MODE.MINIMIZED);
    render();
  });

  bridge.on('me', () => {
    if (bridge.isInitialized()) {
      engine.handleParticipantsChanged(bridge.getParticipants());
    }
  });

  bridge.on('participantList', (list) => {
    if (bridge.isInitialized()) {
      engine.handleParticipantsChanged(list);
    }
  });

  bridge.on('message', ({ from, data }) => {
    engine.handleIncoming(from, data);
  });

  bridge.on('ready', () => {
    AudioFX.setMinimized(bridge.getDisplayMode() === SDK.DISPLAY_MODE.MINIMIZED);
    ensureTicker();
    if (bridge.isOwner()) {
      engine.initOwner();
    } else {
      engine.requestSync();
    }
    render();
  });

  bridge.sendReady();
})();
