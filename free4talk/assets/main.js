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
  let tickTimer = null;
  let lastPhaseSeen = null;
  let lastRenderedPhase = null;
  let lastRenderedMode = null;
  let lastTickSecond = null;
  let previewMode = false;
  let previewParticipants = [];
  let draftClue = '';
  let draftGirgitChat = '';
  let draftGuess = '';

  // Close custom dropdowns when clicking outside or pressing Escape
  document.addEventListener('click', (e) => {
    if (!openDropdownKey) return;
    if (e.target && e.target.closest && e.target.closest('.dd-wrap')) return;
    openDropdownKey = null;
    render();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openDropdownKey) {
      openDropdownKey = null;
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

  // Profile iframe cache so state transitions avoid unnecessary allocations
  const profileCache = new Map();

  function svgIcon(name, opts) {
    return Icons.icon(name, opts);
  }

  function getProfileIframe(type, id, size) {
    const key = type + ':' + id + ':' + (size || 'sm');
    if (profileCache.has(key)) return profileCache.get(key);

    let iframe;
    if (type === 'avatar') {
      const px = size === 'lg' ? '32px' : '24px';
      iframe = bridge.createProfileIframe(
        'avatar',
        id,
        { width: px, height: px, overflow: 'hidden' },
        size === 'lg' ? 'f4t-avatar-frame lg' : 'f4t-avatar-frame'
      );
    } else {
      const fs = size === 'lg' ? '13px' : '12px';
      iframe = bridge.createProfileIframe(
        'name',
        id,
        {
          fontSize: fs,
          fontWeight: '700',
          color: '#f8fafc',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          lineHeight: size === 'lg' ? '18px' : '16px',
        },
        size === 'lg' ? 'f4t-name-frame' : 'f4t-name-frame sm'
      );
    }
    profileCache.set(key, iframe);
    return iframe;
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
        // Classic: simultaneous clues at staggered natural times
        bots.forEach((id, i) => {
          setTimeout(() => {
            const word = BOT_CLUES[Math.floor(Math.random() * BOT_CLUES.length)];
            engine.handleIncoming(id, { type: EngineMod.MSG.ACTION_CLUE, text: word });
          }, 900 + i * 1100);
        });
      }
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
    } else if (
      state.phase === 'ELIMINATION' &&
      state.settings.lastChanceGuess &&
      state.lastEliminatedWasImpostor &&
      state.lastEliminatedId &&
      state.lastEliminatedId.startsWith('bot-')
    ) {
      setTimeout(() => {
        engine.handleIncoming(state.lastEliminatedId, { type: EngineMod.MSG.ACTION_GUESS, guess: '__SKIP__' });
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
    if (previewMode) {
      right.appendChild(el('span', { class: 'badge warn', text: 'Preview' }));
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

    return el('header', { class: 'topbar' }, [
      el('div', { class: 'brand' }, [
        el('div', { class: 'brand-mark' }, [
          svgIcon('faviconMark', { class: 'brand-favicon' }),
        ]),
        el('div', { class: 'brand-text' }, [
          el('div', { class: 'brand-name', text: mode === 'girgit' ? 'MODERN GIRGIT' : 'CHAMELEONS' }),
          el('div', { class: 'brand-meta' }, [
            el('span', { text: phaseLabel(state) }),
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

  // ── Lobby (Classic & Girgit Edition Picker with Gradient SVGs) ──────────

  function renderLobby(state) {
    const s = state.settings;
    const owner = amIOwner();
    const maxG = EngineMod.maxGirgitsFor(Math.max(3, state.players.length));
    const catMeta = Words.getCategoryMeta();
    const pal = activePalette(state);

    const modeGrid = el('div', { class: 'mode-grid' }, [
      el(
        'button',
        {
          class: 'mode-card' + (s.mode === 'classic' ? ' active' : ''),
          disabled: !owner,
          onClick: () => {
            openDropdownKey = null;
            engine.updateSettings({ mode: 'classic' });
          },
        },
        [
          svgIcon('classicArt', { class: 'mode-art' }),
          el('div', { class: 'mode-card-head' }, [
            el('div', { class: 'mode-card-title', text: 'Classic Chameleon' }),
            s.mode === 'classic'
              ? el('span', { class: 'badge accent', text: 'Selected' })
              : el('span', { class: 'badge', text: 'Tabletop' }),
          ]),
          el('div', { class: 'mode-card-desc', text: '3x3 grid arena, simultaneous clues, 1 random hint peek for the Chameleon.' }),
        ]
      ),
      el(
        'button',
        {
          class: 'mode-card girgit' + (s.mode === 'girgit' ? ' active' : ''),
          disabled: !owner,
          onClick: () => {
            openDropdownKey = null;
            engine.updateSettings({ mode: 'girgit' });
          },
        },
        [
          svgIcon('girgitArt', { class: 'mode-art' }),
          el('div', { class: 'mode-card-head' }, [
            el('div', { class: 'mode-card-title', text: 'Modern Girgit' }),
            s.mode === 'girgit'
              ? el('span', { class: 'badge accent', text: 'Selected' })
              : el('span', { class: 'badge warn', text: 'Decoy' }),
          ]),
          el('div', { class: 'mode-card-desc', text: 'Decoy words, multi-Girgit chat, clue reactions, instant win & revote.' }),
        ]
      ),
    ]);

    const settingsGrid = el('div', { class: 'settings-grid' }, [
      renderDropdown(
        'rounds',
        'Rounds',
        s.roundCount,
        [1, 3, 5, 7].map((n) => ({ value: n, label: n + (n === 1 ? ' Round' : ' Rounds') })),
        !owner,
        (v) => engine.updateSettings({ roundCount: Number(v) }),
        pal
      ),
      renderDropdown(
        'clueTimer',
        'Clue Timer',
        s.clueTimerSeconds,
        [25, 45, 60, 90].map((n) => ({ value: n, label: n + ' seconds' })),
        !owner,
        (v) => engine.updateSettings({ clueTimerSeconds: Number(v) }),
        pal
      ),
      renderDropdown(
        'discussion',
        'Discussion',
        s.discussionSeconds,
        [45, 90, 120, 180].map((n) => ({ value: n, label: n + ' seconds' })),
        !owner,
        (v) => engine.updateSettings({ discussionSeconds: Number(v) }),
        pal
      ),
      s.mode === 'girgit'
        ? renderDropdown(
            'closeness',
            'Decoy Closeness',
            s.wordCloseness,
            [
              { value: 'easy', label: 'Easy (Very Close)' },
              { value: 'medium', label: 'Medium (Balanced)' },
              { value: 'hard', label: 'Hard (Distant)' },
            ],
            !owner,
            (v) => engine.updateSettings({ wordCloseness: v }),
            pal
          )
        : null,
      s.mode === 'girgit'
        ? renderDropdown(
            'girgits',
            'Girgits (max ' + maxG + ')',
            s.girgitCount,
            Array.from({ length: maxG }, (_, i) => ({ value: i + 1, label: i + 1 + (i === 0 ? ' Girgit' : ' Girgits') })),
            !owner,
            (v) => engine.updateSettings({ girgitCount: Number(v) }),
            pal
          )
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

    const toggles =
      s.mode === 'classic'
        ? el('div', { class: 'toggle-row' }, [
            el('label', { class: 'toggle-label' }, [
              el('input', {
                type: 'checkbox',
                checked: s.cluePeek,
                disabled: !owner,
                onChange: (e) => engine.updateSettings({ cluePeek: e.target.checked }),
              }),
              'Give Chameleon 1 random Agent hint peek',
            ]),
          ])
        : el('div', { class: 'toggle-row' }, [
            el('label', { class: 'toggle-label' }, [
              el('input', {
                type: 'checkbox',
                checked: s.girgitAwareness === 'aware',
                disabled: !owner,
                onChange: (e) =>
                  engine.updateSettings({ girgitAwareness: e.target.checked ? 'aware' : 'blind' }),
              }),
              'Aware Girgits (unlocks Girgit Chat)',
            ]),
            el('label', { class: 'toggle-label' }, [
              el('input', {
                type: 'checkbox',
                checked: s.lastChanceGuess,
                disabled: !owner,
                onChange: (e) => engine.updateSettings({ lastChanceGuess: e.target.checked }),
              }),
              'Last-chance guess',
            ]),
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
            disabled: !owner,
            onClick: () => {
              const set = new Set(s.enabledCategories);
              if (set.has(c.name)) set.delete(c.name);
              else set.add(c.name);
              engine.updateSettings({ enabledCategories: Array.from(set) });
            },
          },
          [
            svgIcon(c.icon, { class: 'g-icon xs', palette: active ? pal : 'muted' }),
            c.name,
          ]
        );
      })
    );

    const canStart = state.players.length >= 3;

    return [
      el('div', { class: 'card' }, [
        el('div', { class: 'card-title' }, [
          el('span', { class: 'card-title-left' }, [
            svgIcon('sparkles', { class: 'g-icon sm', palette: pal }),
            'Choose Edition',
          ]),
          el('span', { class: 'badge ' + (owner ? 'accent' : ''), text: owner ? 'Host Control' : 'Waiting for Host' }),
        ]),
        modeGrid,
      ]),
      el('div', { class: 'card' + (openDropdownKey ? ' dd-open-layer' : '') }, [
        el('div', { class: 'card-title' }, [
          el('span', { class: 'card-title-left' }, [
            svgIcon('grid', { class: 'g-icon sm', palette: 'blue' }),
            'Match Settings',
          ]),
        ]),
        settingsGrid,
        toggles,
      ]),
      el('div', { class: 'card' }, [
        el('div', { class: 'card-title' }, [
          el('span', { class: 'card-title-left' }, [
            svgIcon('target', { class: 'g-icon sm', palette: pal }),
            'Categories',
          ]),
          el('span', { class: 'row-wrap' }, [
            el('span', {
              class: 'subtext',
              text: s.enabledCategories.length === 0 ? 'All 12 active' : s.enabledCategories.length + ' selected',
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
              class: 'btn btn-primary btn-block',
              disabled: !canStart,
              onClick: () => {
                AudioFX.unlock();
                engine.startGame();
              },
            },
            [
              svgIcon('play', { class: 'g-icon sm', palette: [['0%', '#03150d'], ['100%', '#064e3b']] }),
              canStart
                ? 'Start Match (' + state.players.length + ' Players)'
                : 'Need 3+ Players in App (' + state.players.length + '/3)',
            ]
          )
        : el('div', { class: 'card empty-note', text: 'Waiting for the room OWNER to start the match...' }),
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

    // Modern Girgit
    const showImpostor = r.isImpostor && !r.blindMode;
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
        ]),
      ]),
      el('div', { class: 'role-meta' }, [
        el('span', { text: compact ? 'Category:' : 'Category' }),
        el('div', { class: 'role-meta-cat', text: r.category || state.category || '' }),
      ]),
    ]);
  }

  function renderWordBoard(state, guessMode) {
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

  function renderActiveStage(state) {
    const myId = getMyId();
    const owner = amIOwner();
    const isElim = state.eliminatedIds.includes(myId);
    const pal = activePalette(state);
    const nodes = [];

    if (state.phase !== 'GAME_OVER') {
      const useCompactRole = ['CLUE_TURNS', 'DISCUSSION', 'VOTING'].includes(state.phase);
      nodes.push(renderRoleBanner(state, useCompactRole));
    }

    if (state.phase === 'ROLE_REVEAL') {
      const amReady = state.readyIds.includes(myId);
      nodes.push(
        el('div', { class: 'card' }, [
          el('div', { class: 'section-heading', text: 'Study your card' }),
          el('p', {
            class: 'subtext',
            text:
              state.mode === 'classic'
                ? 'Agents share the secret Target on the 3x3 board. The Chameleon receives no word and must blend in.'
                : 'Everyone receives a word, but Girgits secretly hold a close decoy word.',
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
            el('span', { class: 'badge', text: state.readyIds.length + ' ready' }),
          ]),
        ])
      );
      nodes.push(renderWordBoard(state, false));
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
        actionBody = el(
          'form',
          {
            class: 'turn-clue-form',
            onSubmit: (e) => {
              e.preventDefault();
              const val = draftClue.trim();
              if (!val) return;
              AudioFX.unlock();
              engine.submitClue(val);
              draftClue = '';
            },
          },
          [
            el('input', {
              class: 'turn-clue-input',
              type: 'text',
              maxlength: '28',
              placeholder: isChameleonClassic ? 'Blend in with a convincing clue...' : 'Type one word or short clue...',
              value: draftClue,
              onInput: (e) => {
                draftClue = e.target.value;
              },
            }),
            el(
              'button',
              { class: 'btn btn-primary', type: 'submit', style: 'padding: 12px 20px; font-size: 13.5px;' },
              [
                svgIcon('send', { class: 'g-icon sm', palette: [['0%', '#03150d'], ['100%', '#064e3b']] }),
                'Submit Clue',
              ]
            ),
          ]
        );
      } else if (already) {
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
            ? 'Study the board and plan your hint while they decide.'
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

      // Unified Side-by-Side Workspace: 3x3 Arena + Clue Card ALWAYS visible together!
      nodes.push(
        el('div', { class: 'clue-workspace' }, [
          renderWordBoard(state, false),
          el('div', { class: arenaClass }, [heroHead, progressBar, chameleonHintBox, actionBody, queueWrap]),
        ])
      );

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
                state.mode === 'classic' ? 'Live Agent Clue Feed' : 'Submitted Clues',
              ]),
              el('span', { class: 'badge', text: submittedIds.length + '/' + state.clueOrder.length }),
            ]),
            renderClueList(state, feedList),
          ])
        );
      }
      return nodes;
    }

    if (state.phase === 'DISCUSSION') {
      const amReady = state.discussionReadyIds.includes(myId);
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
          el('div', { class: 'row-wrap', style: 'margin-top:12px;' }, [
            !isElim
              ? el(
                  'button',
                  {
                    class: 'btn',
                    disabled: amReady,
                    onClick: () => engine.markDiscussionReady(),
                  },
                  [
                    svgIcon('check', { class: 'g-icon sm', palette: pal }),
                    amReady ? 'Ready to Vote' : 'Ready to Vote',
                  ]
                )
              : null,
            !isElim
              ? el(
                  'button',
                  {
                    class: 'btn btn-danger',
                    onClick: () => engine.callVote(),
                  },
                  [
                    svgIcon('alert', { class: 'g-icon sm', palette: [['0%', '#ffe4e6'], ['100%', '#fda4af']] }),
                    'Call Vote Early',
                  ]
                )
              : null,
          ]),
        ])
      );
      nodes.push(renderWordBoard(state, false));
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
            alive.map((p) => {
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
      const iAmChameleon = snapshot.myReveal && snapshot.myReveal.isImpostor;
      nodes.push(
        el('div', { class: 'reveal-box impostor-win' }, [
          el('div', { class: 'row-wrap' }, [
            svgIcon('target', { class: 'g-icon lg', palette: 'amber' }),
            el('div', { class: 'section-heading', text: 'Chameleon Caught!' }),
          ]),
          el('p', {
            class: 'subtext',
            text: iAmChameleon
              ? 'Final chance to steal the round — tap the secret word on the 3x3 arena below!'
              : 'The Chameleon has 30 seconds to guess the secret word and escape.',
          }),
        ])
      );
      nodes.push(renderWordBoard(state, Boolean(iAmChameleon)));
      return nodes;
    }

    if (state.phase === 'REVEAL' || state.phase === 'ELIMINATION') {
      const canGirgitGuess =
        state.mode === 'girgit' &&
        state.phase === 'ELIMINATION' &&
        state.settings.lastChanceGuess &&
        state.lastEliminatedWasImpostor &&
        state.lastEliminatedId === myId;

      nodes.push(
        el('div', { class: 'reveal-box' + (state.winner === 'impostors' ? ' impostor-win' : '') }, [
          el('div', { class: 'row-wrap' }, [
            svgIcon(state.winner === 'agents' ? 'shield' : 'chameleon', {
              class: 'g-icon lg',
              palette: state.winner === 'agents' ? 'emerald' : 'crimson',
            }),
            el('div', { class: 'section-heading', text: outcomeLabel(state) }),
          ]),
          state.revealedSecretWord
            ? el('div', { class: 'row-wrap' }, [
                el('span', { class: 'badge accent', text: 'Secret: ' + state.revealedSecretWord }),
                state.revealedDecoyWord
                  ? el('span', { class: 'badge danger', text: 'Decoy: ' + state.revealedDecoyWord })
                  : null,
                state.chameleonGuess
                  ? el('span', { class: 'badge warn', text: 'Guess: ' + state.chameleonGuess })
                  : null,
              ])
            : null,
          state.lastEliminatedId
            ? el('div', { class: 'row-wrap' }, [
                el('span', { class: 'subtext', text: 'Voted out:' }),
                renderProfileChip(state.lastEliminatedId, { size: 'sm' }),
              ])
            : null,
          canGirgitGuess
            ? el(
                'form',
                {
                  class: 'inline-form',
                  onSubmit: (e) => {
                    e.preventDefault();
                    if (!draftGuess.trim()) return;
                    engine.submitGuess(draftGuess.trim());
                    draftGuess = '';
                  },
                },
                [
                  el('input', {
                    class: 'text-input',
                    placeholder: 'Last-chance guess for the secret word...',
                    value: draftGuess,
                    onInput: (e) => { draftGuess = e.target.value; },
                  }),
                  el('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: 'Guess' }),
                  el('button', {
                    class: 'btn btn-sm',
                    type: 'button',
                    text: 'Skip',
                    onClick: () => engine.submitGuess('__SKIP__'),
                  }),
                ]
              )
            : null,
          owner && !canGirgitGuess
            ? el(
                'button',
                { class: 'btn btn-primary', onClick: () => engine.nextRound() },
                [
                  svgIcon('arrowRight', { class: 'g-icon sm', palette: [['0%', '#03150d'], ['100%', '#064e3b']] }),
                  'Next Round',
                ]
              )
            : null,
        ])
      );
      nodes.push(renderWordBoard(state, false));
      return nodes;
    }

    if (state.phase === 'GAME_OVER') {
      const sorted = state.players.slice().sort((a, b) => b.score - a.score);
      const topScore = Math.max(1, sorted[0] ? sorted[0].score : 1);
      const impostorWin = state.winner === 'impostors';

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

      // 1. Clean Minimal Header (Victory + 1-line summary + Play Again button right up top!)
      nodes.push(
        el('div', { class: 'summary-header' + (impostorWin ? ' impostor-win' : '') }, [
          el('div', { class: 'summary-header-left' }, [
            el('div', { class: 'summary-icon-badge' }, [
              svgIcon(impostorWin ? 'chameleon' : 'trophy', {
                class: 'g-icon lg',
                palette: impostorWin ? 'crimson' : 'gold',
              }),
            ]),
            el('div', {}, [
              el('div', {
                class: 'summary-kicker',
                text: 'Match Complete — ' + state.history.length + (state.history.length === 1 ? ' Round' : ' Rounds'),
              }),
              el('h2', {
                class: 'summary-title',
                text:
                  state.winner === 'agents'
                    ? 'Agents Win'
                    : state.mode === 'girgit'
                    ? 'Girgits Win'
                    : 'Chameleon Wins',
              }),
              el('p', {
                class: 'summary-sub',
                text: sorted[0]
                  ? 'Top score: ' + sorted[0].score + ' pts'
                  : outcomeLabel(state),
              }),
            ]),
          ]),
          el('div', { class: 'summary-actions' }, [
            owner
              ? el(
                  'button',
                  { class: 'btn btn-primary', onClick: () => engine.playAgain() },
                  [
                    svgIcon('refresh', { class: 'g-icon sm', palette: [['0%', '#03150d'], ['100%', '#064e3b']] }),
                    'Play Again',
                  ]
                )
              : el('span', { class: 'badge', text: 'Waiting for Host' }),
          ]),
        ])
      );

      // 2. Single Crisp Final Leaderboard (no duplicate podium!)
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
              const rank = idx + 1;
              const barPct = p.score > 0 ? Math.max(8, Math.round((p.score / topScore) * 100)) : 0;
              return el('div', { class: 'lb-row rank-' + rank }, [
                el('span', { class: 'lb-rank', text: String(rank) }),
                el('div', { class: 'lb-player' }, [
                  renderProfileChip(p.id, { size: rank === 1 ? 'lg' : 'sm' }),
                  rank === 1
                    ? el('span', { class: 'lb-winner-tag' }, [
                        svgIcon('crown', { class: 'g-icon xs', palette: 'gold' }),
                        '1st',
                      ])
                    : null,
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

      // 3. Instant 5-Second Match Recap (one crisp line per round: Round | Word | Impostor | Outcome)
      if (Array.isArray(state.history) && state.history.length > 0) {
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
              state.history.map((h) => {
                const badge = recapBadge(h.outcome);
                const impIds = Array.isArray(h.impostorIds) ? h.impostorIds : [];
                return el('div', { class: 'recap-row' }, [
                  el('span', { class: 'recap-round', text: 'R' + h.round }),
                  el('div', { class: 'recap-word-col' }, [
                    el('span', { class: 'recap-word', text: h.secretWord || '—' }),
                    el('span', {
                      class: 'recap-cat',
                      text: (h.category || '') + (h.decoyWord ? '  •  Decoy: ' + h.decoyWord : ''),
                    }),
                  ]),
                  el(
                    'div',
                    { class: 'recap-impostor' },
                    impIds.length > 0
                      ? [
                          el('span', {
                            class: 'recap-role-lbl',
                            text: state.mode === 'girgit' ? 'Girgit' : 'Chameleon',
                          }),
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

  // ── Sidebar: Players (and Encrypted Girgit Chat ONLY for aware Girgits) ──

  function renderSidebar(state) {
    const canGirgitChat =
      state &&
      state.mode === 'girgit' &&
      state.settings.girgitAwareness === 'aware' &&
      snapshot.myReveal &&
      snapshot.myReveal.isImpostor &&
      state.phase !== 'LOBBY';

    const playersCard = el('div', { class: 'card players-card' + (canGirgitChat ? ' compact' : '') }, [
      el('div', { class: 'card-title' }, [
        el('span', { class: 'card-title-left' }, [
          svgIcon('users', { class: 'g-icon sm', palette: 'blue' }),
          'Players',
        ]),
        el('span', { class: 'badge', text: String(state ? state.players.length : 0) }),
      ]),
      el(
        'div',
        { class: 'player-list' },
        (state ? state.players : []).map((p) => {
          const isTurn = state && state.phase === 'CLUE_TURNS' && state.currentClueUserId === p.id;
          const isElim = state && state.eliminatedIds.includes(p.id);
          const hasClue =
            state &&
            state.phase === 'CLUE_TURNS' &&
            (Array.isArray(state.submittedClueIds)
              ? state.submittedClueIds.includes(p.id)
              : state.clues.some((c) => c.userId === p.id));
          const delta = state && state.scoreDeltas ? state.scoreDeltas[p.id] : 0;
          return el(
            'div',
            {
              class:
                'player-row' +
                (isTurn ? ' active-turn' : hasClue ? ' submitted' : '') +
                (isElim ? ' eliminated' : ''),
            },
            [
              el('div', { class: 'player-row-left' }, [
                el('span', {
                  class: 'status-dot' + (!p.online ? ' offline' : isTurn ? ' turn' : ''),
                  title: !p.online ? 'Left app' : isTurn ? 'Active turn' : 'In room',
                }),
                renderProfileChip(p.id, { size: 'sm' }),
              ]),
              el('div', { class: 'player-row-right' }, [
                p.role === 'OWNER' ? svgIcon('crown', { class: 'g-icon xs', palette: 'gold' }) : null,
                isElim ? svgIcon('ghost', { class: 'g-icon xs', palette: 'violet' }) : null,
                hasClue ? svgIcon('check', { class: 'g-icon xs', palette: 'emerald' }) : null,
                delta > 0 ? el('span', { class: 'score-delta', text: '+' + delta }) : null,
                el('span', { class: 'score-val', text: p.score }),
              ]),
            ]
          );
        })
      ),
      !canGirgitChat
        ? el('div', {
            class: 'sidebar-hint',
            text: 'Use Free4Talk voice and room chat to discuss clues.',
          })
        : null,
    ]);

    if (!canGirgitChat) {
      return el('aside', { class: 'sidebar' }, [playersCard]);
    }

    // Encrypted faction-only channel (Modern Girgit aware impostors only)
    const chatMessages = el(
      'div',
      { class: 'chat-messages' },
      snapshot.girgitChat.length === 0
        ? el('div', {
            class: 'empty-note',
            text: 'Private faction channel — only aware Girgits see this.',
          })
        : snapshot.girgitChat.map((m) =>
            el('div', { class: 'chat-msg' }, [
              el('div', { class: 'chat-msg-head' }, [
                renderProfileChip(m.from, { size: 'sm', avatar: false }),
              ]),
              el('div', { text: m.text }),
            ])
          )
    );

    const girgitPanel = el('div', { class: 'chat-panel' }, [
      el('div', { class: 'chat-header-girgit' }, [
        el('span', { class: 'card-title-left' }, [
          svgIcon('lock', { class: 'g-icon xs', palette: 'crimson' }),
          'Girgit Faction Chat',
        ]),
        el('span', { class: 'badge danger', text: 'Encrypted' }),
      ]),
      chatMessages,
      el(
        'form',
        {
          class: 'chat-form',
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
            class: 'text-input',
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
            { class: 'btn btn-sm', type: 'submit', title: 'Send to Girgit allies' },
            [svgIcon('send', { class: 'g-icon xs', palette: 'crimson' })]
          ),
        ]
      ),
    ]);

    return el('aside', { class: 'sidebar' }, [playersCard, girgitPanel]);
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
    const mode = state ? state.mode : 'classic';
    if (document.body.getAttribute('data-mode') !== mode) {
      document.body.setAttribute('data-mode', mode);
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

    // Only play entrance animation when phase or edition actually changes (eliminates flashing!)
    const phaseChanged = state.phase !== lastRenderedPhase || mode !== lastRenderedMode;
    lastRenderedPhase = state.phase;
    lastRenderedMode = mode;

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

    const stageContent =
      state.phase === 'LOBBY' ? renderLobby(state) : renderActiveStage(state);

    const stageEl = el(
      'main',
      { class: 'stage' + (phaseChanged ? ' phase-enter' : '') },
      stageContent
    );

    frag.appendChild(
      el('div', { class: 'main-layout' }, [
        stageEl,
        renderSidebar(state),
      ])
    );

    appRoot.replaceChildren(frag);

    // Restore scroll position within same phase so screen never jumps or flashes
    if (!phaseChanged && prevScroll > 0) {
      stageEl.scrollTop = prevScroll;
    }

    const chatBox = appRoot.querySelector('.chat-messages');
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

    if (wasInput) {
      const inputs = appRoot.querySelectorAll('input.text-input');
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
