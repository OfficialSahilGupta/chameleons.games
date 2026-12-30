/**
 * icons.js — Bespoke high-gradient SVG icon & illustration library.
 *
 * Strictly zero emojis: every icon uses multi-stop linear/radial SVG gradients
 * with collision-free generated IDs so multiple icons render cleanly together.
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  let seq = 0;

  function uid(prefix) {
    seq += 1;
    return 'ic-' + prefix + '-' + seq;
  }

  function el(tag, attrs, children) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (children) {
      children.forEach((c) => {
        if (c) node.appendChild(c);
      });
    }
    return node;
  }

  function linGrad(id, stops, x1, y1, x2, y2) {
    return el(
      'linearGradient',
      { id, x1: x1 || '0%', y1: y1 || '0%', x2: x2 || '100%', y2: y2 || '100%' },
      stops.map((s) =>
        el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] })
      )
    );
  }

  function radGrad(id, stops, cx, cy, r) {
    return el(
      'radialGradient',
      { id, cx: cx || '45%', cy: cy || '40%', r: r || '60%' },
      stops.map((s) =>
        el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] })
      )
    );
  }

  function makeSvg(viewBox, className, defsNodes, bodyNodes) {
    const svg = el(
      'svg',
      {
        viewBox,
        class: className || 'g-icon',
        fill: 'none',
        'aria-hidden': 'true',
      },
      [defsNodes && defsNodes.length ? el('defs', {}, defsNodes) : null].concat(bodyNodes)
    );
    return svg;
  }

  // Palette presets
  const PALETTES = {
    emerald: [['0%', '#6ee7b7'], ['50%', '#22c55e'], ['100%', '#0f766e']],
    blue: [['0%', '#7dd3fc'], ['50%', '#3b82f6'], ['100%', '#6366f1']],
    crimson: [['0%', '#fda4af'], ['50%', '#f43f5e'], ['100%', '#9f1239']],
    amber: [['0%', '#fde68a'], ['50%', '#f59e0b'], ['100%', '#ea580c']],
    girgit: [['0%', '#6366f1'], ['100%', '#6366f1']],
    indigo: [['0%', '#6366f1'], ['100%', '#6366f1']],
    gold: [['0%', '#fef08a'], ['50%', '#f59e0b'], ['100%', '#b45309']],
    silver: [['0%', '#f8fafc'], ['55%', '#cbd5e1'], ['100%', '#64748b']],
    bronze: [['0%', '#fed7aa'], ['55%', '#fb923c'], ['100%', '#9a3412']],
    violet: [['0%', '#c4b5fd'], ['55%', '#8b5cf6'], ['100%', '#4c1d95']],
    muted: [['0%', '#cbd5e1'], ['100%', '#64748b']],
  };

  function resolveStops(palette) {
    if (Array.isArray(palette)) return palette;
    return PALETTES[palette] || PALETTES.emerald;
  }

  function icon(name, opts) {
    const className = (opts && opts.class) || 'g-icon';
    const palette = (opts && opts.palette) || null;
    const g = uid(name);

    switch (name) {
      case 'faviconMark': {
        // Dual-edition fusion icon: Classic Chameleon (Emerald) + Modern Girgit (Indigo & Rose lens)
        const cCard = uid('fvc');
        const cLeft = uid('fvl');
        const cRight = uid('fvr');
        const gGreen = uid('fvg');
        const gIndigo = uid('fvi');
        const gRose = uid('fvrs');
        const gRim = uid('fvrm');
        return makeSvg(
          '0 0 64 64',
          className,
          [
            el('clipPath', { id: cCard }, [el('rect', { width: '64', height: '64', rx: '15' })]),
            el('clipPath', { id: cLeft }, [el('polygon', { points: '0,0 38,0 26,64 0,64' })]),
            el('clipPath', { id: cRight }, [el('polygon', { points: '38,0 64,0 64,64 26,64' })]),
            radGrad(gGreen, [['0%', '#4ade80'], ['60%', '#16a34a'], ['100%', '#0f5132']], '35%', '28%', '72%'),
            radGrad(gIndigo, [['0%', '#a5b4fc'], ['55%', '#6366f1'], ['100%', '#312e81']], '65%', '28%', '74%'),
            radGrad(gRose, [['0%', '#ffe4e6'], ['40%', '#fb7185'], ['100%', '#be123c']], '42%', '38%', '65%'),
            linGrad(gRim, [['0%', '#34d399', '0.78'], ['50%', '#94a3b8', '0.18'], ['100%', '#818cf8', '0.82']]),
          ],
          [
            el('g', { 'clip-path': 'url(#' + cCard + ')' }, [
              el('rect', { width: '64', height: '64', fill: '#071211', 'clip-path': 'url(#' + cLeft + ')' }),
              el('rect', { width: '64', height: '64', fill: '#0d1020', 'clip-path': 'url(#' + cRight + ')' }),
              el('circle', { cx: '14', cy: '14', r: '26', fill: '#22c55e', opacity: '0.18', 'clip-path': 'url(#' + cLeft + ')' }),
              el('circle', { cx: '52', cy: '16', r: '26', fill: '#6366f1', opacity: '0.24', 'clip-path': 'url(#' + cRight + ')' }),
              el('g', { 'clip-path': 'url(#' + cLeft + ')' }, [
                el('path', {
                  d: 'M 33 49 C 19 52 9 43 10 31 C 11 21 19 15 28 15 C 33 15 37 18 38 23',
                  fill: 'none',
                  stroke: 'url(#' + gGreen + ')',
                  'stroke-width': '8.8',
                  'stroke-linecap': 'round',
                }),
                el('circle', { cx: '32', cy: '30', r: '16.8', fill: 'url(#' + gGreen + ')' }),
                el('path', {
                  d: 'M 19 22.5 C 22.5 16.5 28.5 13.8 35.5 15',
                  fill: 'none',
                  stroke: '#86efac',
                  'stroke-width': '2.4',
                  'stroke-linecap': 'round',
                  opacity: '0.8',
                }),
                el('circle', { cx: '24', cy: '27', r: '7.4', fill: '#052e16' }),
                el('circle', { cx: '24', cy: '27', r: '5.1', fill: '#4ade80' }),
                el('circle', { cx: '24', cy: '27', r: '2.2', fill: '#052e16' }),
                el('circle', { cx: '25.7', cy: '25.1', r: '1.4', fill: '#ffffff', opacity: '0.94' }),
              ]),
              el('g', { 'clip-path': 'url(#' + cRight + ')' }, [
                el('path', { d: 'M 30 14 L 38 6.5 L 47.5 16 L 34 21 Z', fill: 'url(#' + gIndigo + ')' }),
                el('path', {
                  d: 'M 27 14 C 35 12 45 14 55 24 L 58 29 C 59 31 57 34 54 36 L 41 44 C 35 47 28 47 24 44 L 24 14 Z',
                  fill: 'url(#' + gIndigo + ')',
                }),
                el('path', {
                  d: 'M 24 41 C 32 45 43 44 50 38 L 46 51 C 39 54 30 54 23 51 Z',
                  fill: '#3730a3',
                }),
                el('path', { d: 'M 40 35 L 54 29', stroke: '#c7d2fe', 'stroke-width': '1.3', 'stroke-linecap': 'round', opacity: '0.62' }),
                el('path', { d: 'M 34 14 L 44 16 L 54 24', fill: 'none', stroke: '#e0e7ff', 'stroke-width': '1.9', 'stroke-linecap': 'round', opacity: '0.76' }),
                el('circle', { cx: '40.5', cy: '27', r: '7.5', fill: '#090b12' }),
                el('circle', { cx: '40.5', cy: '27', r: '6.3', fill: 'none', stroke: '#a5b4fc', 'stroke-width': '1', opacity: '0.72' }),
                el('circle', { cx: '40.5', cy: '27', r: '4.8', fill: 'url(#' + gRose + ')' }),
                el('circle', { cx: '41.1', cy: '27', r: '2.1', fill: '#090b12' }),
                el('circle', { cx: '42.4', cy: '25.1', r: '1.3', fill: '#ffffff', opacity: '0.95' }),
              ]),
              el('line', { x1: '38', y1: '0', x2: '26', y2: '64', stroke: '#090b12', 'stroke-width': '2.6' }),
              el('line', { x1: '38', y1: '0', x2: '26', y2: '64', stroke: '#e2e8f0', 'stroke-width': '0.9', opacity: '0.48' }),
            ]),
            el('rect', { x: '0.75', y: '0.75', width: '62.5', height: '62.5', rx: '14.25', fill: 'none', stroke: 'url(#' + gRim + ')', 'stroke-width': '1.5' }),
          ]
        );
      }

      case 'chevronDown': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M6 9l6 6 6-6',
              stroke: 'url(#' + g + ')',
              'stroke-width': '2.4',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),
          ]
        );
      }

      case 'chameleon': {
        const g1 = uid('ch1');
        const g2 = uid('ch2');
        return makeSvg(
          '0 0 64 64',
          className,
          [
            linGrad(g1, resolveStops(palette || 'emerald')),
            linGrad(g2, [['0%', '#c1f11d'], ['100%', '#2dd4bf']]),
          ],
          [
            el('path', {
              d: 'M48 35c0 8-6.5 14-14.5 14-6.8 0-12-4.6-12.7-11-.7-6.5 3.6-12 10-12.8 5.4-.7 10.6 1.5 12.6 5.8 1.6 3.4.5 7.4-2.4 8.5-2.1.8-4.1-.6-3.7-2.8.3-1.6 1.8-2 2.2-1.9',
              stroke: 'url(#' + g1 + ')',
              'stroke-width': '6.5',
              'stroke-linecap': 'round',
            }),
            el('circle', { cx: '22', cy: '26', r: '13.5', fill: 'url(#' + g1 + ')' }),
            el('circle', { cx: '18.5', cy: '23', r: '6.2', fill: '#0b141a' }),
            el('circle', { cx: '18.5', cy: '23', r: '3.9', fill: 'url(#' + g2 + ')' }),
            el('circle', { cx: '17', cy: '21.5', r: '1.3', fill: '#ffffff', opacity: '0.85' }),
          ]
        );
      }

      case 'classicArt': {
        // Large detailed Classic Chameleon illustration inspired by GameVersionPicker.tsx
        const bId = uid('cb');
        const hId = uid('ch');
        const sId = uid('cs');
        const eId = uid('ce');
        return makeSvg(
          '0 0 220 140',
          className,
          [
            radGrad(bId, [['0%', '#6ee7b7'], ['52%', '#16a34a'], ['100%', '#14532d']], '48%', '35%', '65%'),
            radGrad(hId, [['0%', '#86efac'], ['60%', '#22c55e'], ['100%', '#15803d']], '42%', '32%', '62%'),
            linGrad(sId, [['0%', '#2dd4bf', '0.5'], ['100%', '#22c55e', '0']]),
            linGrad(eId, [['0%', '#d9f99d'], ['100%', '#2dd4bf']]),
          ],
          [
            el('ellipse', { cx: '112', cy: '126', rx: '74', ry: '9', fill: '#052e16', opacity: '0.48' }),
            el('path', {
              d: 'M56 82c-20 0-34 11-34 25 0 11 9 18 19 16 8-2 11-10 8-16-2-4-7-5-10-2-2 2-1 6 2 6',
              stroke: 'url(#' + bId + ')',
              'stroke-width': '13',
              'stroke-linecap': 'round',
            }),
            el('ellipse', { cx: '112', cy: '80', rx: '54', ry: '34', fill: 'url(#' + bId + ')' }),
            el('ellipse', { cx: '112', cy: '86', rx: '38', ry: '20', fill: 'url(#' + sId + ')' }),
            el('path', {
              d: 'M68 50c18-10 42-12 66-8 16 3 26 8 34 12',
              stroke: '#86efac',
              'stroke-width': '3',
              'stroke-linecap': 'round',
              opacity: '0.7',
            }),
            el('ellipse', { cx: '90', cy: '74', rx: '8', ry: '5', fill: '#064e3b', opacity: '0.32' }),
            el('ellipse', { cx: '114', cy: '70', rx: '9', ry: '5.5', fill: '#064e3b', opacity: '0.32' }),
            el('ellipse', { cx: '136', cy: '75', rx: '7', ry: '5', fill: '#064e3b', opacity: '0.32' }),
            el('path', { d: 'M88 108c-4 10-7 15-10 18', stroke: 'url(#' + bId + ')', 'stroke-width': '8', 'stroke-linecap': 'round' }),
            el('path', { d: 'M128 110c-2 9-4 14-6 17', stroke: 'url(#' + bId + ')', 'stroke-width': '8', 'stroke-linecap': 'round' }),
            el('ellipse', { cx: '166', cy: '66', rx: '30', ry: '24', fill: 'url(#' + hId + ')' }),
            el('path', { d: 'M148 48c7-12 19-17 28-10 5-6 12-5 14 5', stroke: '#86efac', 'stroke-width': '3.5', 'stroke-linecap': 'round' }),
            el('ellipse', { cx: '196', cy: '71', rx: '12', ry: '9', fill: '#15803d' }),
            el('circle', { cx: '201', cy: '69', r: '1.8', fill: '#052e16' }),
            el('circle', { cx: '168', cy: '61', r: '13', fill: '#052e16' }),
            el('circle', { cx: '168', cy: '61', r: '9.5', fill: 'url(#' + eId + ')' }),
            el('circle', { cx: '168', cy: '61', r: '4.5', fill: '#052e16' }),
            el('circle', { cx: '171', cy: '57.5', r: '2.2', fill: '#ffffff', opacity: '0.85' }),
          ]
        );
      }

      case 'girgitArt': {
        // Sleek sculpted Modern Girgit — futuristic armored chameleon (Graphite + Cool Indigo + Rose lens)
        const bodyId = uid('mgb');
        const headId = uid('mgh');
        const tailId = uid('mgt');
        const wingId = uid('mgw');
        const crestId = uid('mgc');
        const eyeId = uid('mge');
        const rimId = uid('mgr');
        const shdId = uid('mgs');
        return makeSvg(
          '0 0 220 140',
          className,
          [
            radGrad(bodyId, [['0%', '#818cf8'], ['46%', '#4f46e5'], ['100%', '#1e1b4b']], '54%', '28%', '72%'),
            radGrad(headId, [['0%', '#a5b4fc'], ['52%', '#6366f1'], ['100%', '#312e81']], '44%', '26%', '68%'),
            linGrad(tailId, [['0%', '#312e81'], ['50%', '#6366f1'], ['100%', '#818cf8']]),
            linGrad(wingId, [['0%', '#a5b4fc', '0.32'], ['100%', '#312e81', '0.04']]),
            linGrad(crestId, [['0%', '#c7d2fe'], ['55%', '#6366f1'], ['100%', '#312e81']]),
            radGrad(eyeId, [['0%', '#ffe4e6'], ['38%', '#fb7185'], ['100%', '#be123c']], '42%', '38%', '64%'),
            linGrad(rimId, [['0%', '#e0e7ff', '0.88'], ['60%', '#818cf8', '0.45'], ['100%', '#6366f1', '0']]),
            radGrad(shdId, [['0%', '#4338ca', '0.42'], ['65%', '#1e1b4b', '0.18'], ['100%', '#090b12', '0']], '50%', '50%', '50%'),
          ],
          [
            // Soft indigo ambient ground shadow
            el('ellipse', { cx: '112', cy: '126', rx: '78', ry: '9.5', fill: 'url(#' + shdId + ')' }),

            // Far legs (depth layer behind body)
            el('path', {
              d: 'M98 102L92 117L99 122',
              stroke: '#1e1b4b',
              'stroke-width': '7',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),
            el('path', {
              d: 'M140 100L148 117L155 121',
              stroke: '#1e1b4b',
              'stroke-width': '7',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),

            // Sculpted sleek coiled spiral tail
            el('path', {
              d: 'M63 82C42 82 26 92 26 105C26 116 35 122 45 120C54 118 57 109 53 102C50 97 44 97 41 100C39 103 40 107 43 107',
              stroke: 'url(#' + tailId + ')',
              'stroke-width': '11.5',
              'stroke-linecap': 'round',
            }),
            // Tail inner spine highlight
            el('path', {
              d: 'M59 78C40 78 25 87 24 99',
              stroke: '#c7d2fe',
              'stroke-width': '2',
              'stroke-linecap': 'round',
              opacity: '0.52',
            }),

            // Sleek main chameleon torso (aerodynamic arch)
            el('path', {
              d: 'M57 82C62 56 91 40 123 41C144 42 158 51 164 64L160 95C148 106 126 110 99 109C75 108 61 98 57 82Z',
              fill: 'url(#' + bodyId + ')',
            }),

            // Modern lower flank stealth bevel
            el('path', {
              d: 'M66 88C84 99 116 102 154 91L152 80C122 86 92 84 68 78Z',
              fill: 'url(#' + wingId + ')',
            }),

            // Sleek dorsal crest fins (modern tactical ridge)
            el('path', {
              d: 'M82 47L94 37L102 42L116 33L126 40L140 36L150 47',
              fill: 'url(#' + crestId + ')',
              opacity: '0.92',
            }),

            // Crisp angled armor plates / subtle chevron vents on flank
            el('path', {
              d: 'M84 60L76 80L83 82L91 61Z',
              fill: '#0f172a',
              opacity: '0.32',
            }),
            el('path', {
              d: 'M105 56L96 81L103 83L113 57Z',
              fill: '#0f172a',
              opacity: '0.32',
            }),
            el('path', {
              d: 'M126 57L117 82L124 84L134 59Z',
              fill: '#0f172a',
              opacity: '0.28',
            }),
            // Subtle glowing cyber seam lines on armor plates
            el('path', {
              d: 'M90 61L82 81M112 57L103 82M133 59L124 83',
              stroke: '#a5b4fc',
              'stroke-width': '1.2',
              'stroke-linecap': 'round',
              opacity: '0.45',
            }),

            // Top body rim highlight
            el('path', {
              d: 'M64 68C76 50 101 41 129 43C141 44 150 48 157 54',
              stroke: 'url(#' + rimId + ')',
              'stroke-width': '2.4',
              'stroke-linecap': 'round',
            }),

            // Near legs (clean modern stance)
            el('path', {
              d: 'M84 99L78 119L86 123',
              stroke: 'url(#' + tailId + ')',
              'stroke-width': '8.2',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),
            el('path', {
              d: 'M126 101L133 119L141 123',
              stroke: 'url(#' + headId + ')',
              'stroke-width': '8.2',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),

            // Tall iconic modern casque (helmet crest)
            el('path', {
              d: 'M144 51C148 31 163 23 176 28L182 47L153 56Z',
              fill: 'url(#' + crestId + ')',
            }),
            // Casque sharp highlight edge
            el('path', {
              d: 'M149 48C153 33 163 27 173 29',
              stroke: '#e0e7ff',
              'stroke-width': '1.8',
              'stroke-linecap': 'round',
              opacity: '0.78',
            }),

            // Sleek sculpted angular head & tapered snout
            el('path', {
              d: 'M145 55C153 42 174 40 192 50L207 64C209 66 208 71 204 73L182 86C166 91 149 85 144 72Z',
              fill: 'url(#' + headId + ')',
            }),
            // Lower jaw shadow plane
            el('path', {
              d: 'M148 76C159 86 175 88 190 80L204 72L179 75C165 76 155 74 148 76Z',
              fill: '#1e1b4b',
              opacity: '0.6',
            }),
            // Crisp jaw/mouth seam
            el('path', {
              d: 'M160 76C174 79 190 76 204 69',
              stroke: '#c7d2fe',
              'stroke-width': '1.3',
              'stroke-linecap': 'round',
              opacity: '0.52',
            }),
            // Snout top rim highlight
            el('path', {
              d: 'M158 46C170 43 183 46 194 53',
              stroke: '#e0e7ff',
              'stroke-width': '2',
              'stroke-linecap': 'round',
              opacity: '0.7',
            }),
            // Subtle nostril slit
            el('path', {
              d: 'M197 62L201 64',
              stroke: '#090b12',
              'stroke-width': '2',
              'stroke-linecap': 'round',
            }),

            // Cyber-lens stealth eye turret
            el('circle', { cx: '170', cy: '60', r: '13.5', fill: '#090b12' }),
            el('circle', {
              cx: '170',
              cy: '60',
              r: '11.4',
              stroke: '#818cf8',
              'stroke-width': '1.4',
              opacity: '0.65',
            }),
            // Reticle arc around lens
            el('path', {
              d: 'M161 53.5A11 11 0 0 1 179 53.5',
              stroke: '#e0e7ff',
              'stroke-width': '1.6',
              'stroke-linecap': 'round',
              opacity: '0.85',
            }),
            // Glowing rose-crimson decoy iris
            el('circle', { cx: '170', cy: '60', r: '7.8', fill: 'url(#' + eyeId + ')' }),
            // Focused pupil
            el('circle', { cx: '171', cy: '60', r: '3.6', fill: '#090b12' }),
            // Crisp specular highlights
            el('circle', { cx: '173.4', cy: '56.8', r: '2.1', fill: '#ffffff', opacity: '0.94' }),
            el('circle', { cx: '167.2', cy: '63.2', r: '1', fill: '#ffe4e6', opacity: '0.75' }),

            // Tiny sleek glowing accent dot on shoulder
            el('circle', { cx: '140', cy: '72', r: '2.4', fill: '#fb7185' }),
          ]
        );
      }

      case 'eye':
      case 'agent': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z',
              stroke: 'url(#' + g + ')',
              'stroke-width': '2',
              'stroke-linejoin': 'round',
            }),
            el('circle', { cx: '12', cy: '12', r: '3.2', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'target': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('circle', { cx: '12', cy: '12', r: '9', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
            el('circle', { cx: '12', cy: '12', r: '5', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', opacity: '0.8' }),
            el('circle', { cx: '12', cy: '12', r: '2.1', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'shield': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M12 2.5l7.5 3.2v5.8c0 5-3.2 8.7-7.5 10-4.3-1.3-7.5-5-7.5-10V5.7L12 2.5Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.2',
              stroke: 'url(#' + g + ')',
              'stroke-width': '2',
              'stroke-linejoin': 'round',
            }),
            el('path', {
              d: 'M9 12.2l2 2 4.2-4.4',
              stroke: 'url(#' + g + ')',
              'stroke-width': '2.2',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),
          ]
        );
      }

      case 'alert': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'crimson'))],
          [
            el('path', {
              d: 'M12 3.2L21 19.5H3L12 3.2Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.18',
              stroke: 'url(#' + g + ')',
              'stroke-width': '2',
              'stroke-linejoin': 'round',
            }),
            el('path', { d: 'M12 9.5v4.5', stroke: 'url(#' + g + ')', 'stroke-width': '2.2', 'stroke-linecap': 'round' }),
            el('circle', { cx: '12', cy: '16.6', r: '1.1', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'clock': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'blue'))],
          [
            el('circle', { cx: '12', cy: '12', r: '9', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
            el('path', {
              d: 'M12 7v5.2l3.4 2',
              stroke: 'url(#' + g + ')',
              'stroke-width': '2',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),
          ]
        );
      }

      case 'soundOn': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', { d: 'M11 5L6.5 9H3v6h3.5L11 19V5Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.25', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linejoin': 'round' }),
            el('path', { d: 'M15.5 8.5a5 5 0 0 1 0 7', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round' }),
            el('path', { d: 'M18.5 5.8a8.8 8.8 0 0 1 0 12.4', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linecap': 'round', opacity: '0.75' }),
          ]
        );
      }

      case 'soundOff': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'crimson'))],
          [
            el('path', { d: 'M11 5L6.5 9H3v6h3.5L11 19V5Z', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linejoin': 'round' }),
            el('path', { d: 'M16 9l5 6M21 9l-5 6', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round' }),
          ]
        );
      }

      case 'crown': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'gold'))],
          [
            el('path', {
              d: 'M3 18L4.5 7l5 4.2L12 5l2.5 6.2 5-4.2L21 18H3Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.28',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.9',
              'stroke-linejoin': 'round',
            }),
            el('path', { d: 'M4 20.5h16', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round' }),
          ]
        );
      }

      case 'trophy': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'gold'))],
          [
            el('path', {
              d: 'M7 4h10v5a5 5 0 0 1-10 0V4Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.25',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.9',
            }),
            el('path', { d: 'M7 6H4.5v1.5A3 3 0 0 0 7 10.5M17 6h2.5v1.5a3 3 0 0 1-2.5 3', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
            el('path', { d: 'M12 14v4M8.5 20h7', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round' }),
          ]
        );
      }

      case 'lock': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'crimson'))],
          [
            el('rect', { x: '5', y: '10.5', width: '14', height: '10', rx: '2.5', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
            el('path', { d: 'M8 10.5V7.8a4 4 0 1 1 8 0v2.7', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linecap': 'round' }),
            el('circle', { cx: '12', cy: '15.5', r: '1.3', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'check': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', { d: 'M5 12.5l4.8 4.8L19.5 7.5', stroke: 'url(#' + g + ')', 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          ]
        );
      }

      case 'close': {
        return makeSvg('0 0 24 24', className, [], [
          el('path', {
            d: 'M18 6L6 18M6 6l12 12',
            stroke: 'currentColor',
            'stroke-width': '2.4',
            'stroke-linecap': 'round',
          }),
        ]);
      }

      case 'send': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M21 3L10 14M21 3l-6.8 18-4.2-7-7-4.2L21 3Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.22',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.9',
              'stroke-linejoin': 'round',
              'stroke-linecap': 'round',
            }),
          ]
        );
      }

      case 'users': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'blue'))],
          [
            el('circle', { cx: '9.5', cy: '8.5', r: '3.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
            el('path', { d: 'M3.5 19.2a6 6 0 0 1 12 0', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linecap': 'round' }),
            el('circle', { cx: '16.5', cy: '9.5', r: '2.4', stroke: 'url(#' + g + ')', 'stroke-width': '1.7', opacity: '0.8' }),
            el('path', { d: 'M17.2 14.5a4.5 4.5 0 0 1 3.3 4.4', stroke: 'url(#' + g + ')', 'stroke-width': '1.7', 'stroke-linecap': 'round', opacity: '0.8' }),
          ]
        );
      }

      case 'chat': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V16.5H6.5A2.5 2.5 0 0 1 4 14V6Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.18',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.9',
              'stroke-linejoin': 'round',
            }),
          ]
        );
      }

      case 'sparkles': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M12 2.5l2.2 6.3L20.5 11l-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2L12 2.5Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.35',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.6',
              'stroke-linejoin': 'round',
            }),
            el('circle', { cx: '19', cy: '5', r: '1.5', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'flame': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'girgit'))],
          [
            el('path', {
              d: 'M12 2.5c2 3.2 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.5 1.3-4.6 2.8-6.2.1 1.6.9 2.6 2.1 3 .2-2.6-.1-4.8.6-6.8Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.32',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.9',
              'stroke-linejoin': 'round',
            }),
          ]
        );
      }

      case 'ghost': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'violet'))],
          [
            el('path', {
              d: 'M5 20V11a7 7 0 1 1 14 0v9l-2.5-2-2.2 2-2.3-2-2.3 2L7.5 18 5 20Z',
              fill: 'url(#' + g + ')',
              'fill-opacity': '0.22',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.8',
              'stroke-linejoin': 'round',
            }),
            el('circle', { cx: '9.5', cy: '11', r: '1.2', fill: 'url(#' + g + ')' }),
            el('circle', { cx: '14.5', cy: '11', r: '1.2', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'play': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', {
              d: 'M7 4.8L19 12 7 19.2V4.8Z',
              fill: 'url(#' + g + ')',
              stroke: 'url(#' + g + ')',
              'stroke-width': '1.5',
              'stroke-linejoin': 'round',
            }),
          ]
        );
      }

      case 'arrowLeft': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', { d: 'M19 12H5M11 18l-6-6 6-6', stroke: 'url(#' + g + ')', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          ]
        );
      }

      case 'arrowRight': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', { d: 'M5 12h14M13 6l6 6-6 6', stroke: 'url(#' + g + ')', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          ]
        );
      }

      case 'refresh': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('path', { d: 'M20 11a8 8 0 1 0-2.1 5.4', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round' }),
            el('path', { d: 'M20 5v6h-6', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          ]
        );
      }

      case 'grid': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'blue'))],
          [
            el('rect', { x: '3.5', y: '3.5', width: '7', height: '7', rx: '1.8', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
            el('rect', { x: '13.5', y: '3.5', width: '7', height: '7', rx: '1.8', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
            el('rect', { x: '3.5', y: '13.5', width: '7', height: '7', rx: '1.8', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
            el('rect', { x: '13.5', y: '13.5', width: '7', height: '7', rx: '1.8', fill: 'url(#' + g + ')', 'fill-opacity': '0.28', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
          ]
        );
      }

      case 'reactSus': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'crimson'))],
          [
            el('path', { d: 'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
            el('circle', { cx: '12', cy: '12', r: '3', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'reactVague': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'amber'))],
          [
            el('circle', { cx: '12', cy: '12', r: '9', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
            el('path', { d: 'M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.7.3-1.2.9-1.2 1.7v.6', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round' }),
            el('circle', { cx: '12', cy: '16.9', r: '1', fill: 'url(#' + g + ')' }),
          ]
        );
      }

      case 'reactAgree': {
        return makeSvg(
          '0 0 24 24',
          className,
          [linGrad(g, resolveStops(palette || 'emerald'))],
          [
            el('circle', { cx: '12', cy: '12', r: '9', fill: 'url(#' + g + ')', 'fill-opacity': '0.18', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
            el('path', { d: 'M8.5 12.4l2.4 2.4 4.8-5', stroke: 'url(#' + g + ')', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          ]
        );
      }

      // ── 12 Category Gradient Icons (zero emojis) ──
      case 'coffee':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'amber'))], [
          el('path', { d: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.22', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
          el('path', { d: 'M16 10h2a2.5 2.5 0 1 1 0 5h-2M8 5.5v1.5M12 4.5v2.5', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linecap': 'round' }),
        ]);
      case 'paw':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'emerald'))], [
          el('circle', { cx: '7.5', cy: '9', r: '1.8', fill: 'url(#' + g + ')' }),
          el('circle', { cx: '11.2', cy: '6.8', r: '1.8', fill: 'url(#' + g + ')' }),
          el('circle', { cx: '15.2', cy: '7.6', r: '1.8', fill: 'url(#' + g + ')' }),
          el('circle', { cx: '17.6', cy: '11', r: '1.7', fill: 'url(#' + g + ')' }),
          el('path', { d: 'M12 12c-3.2 0-5.5 2.4-5.5 4.8 0 1.8 1.5 2.7 3.2 2.2 1.2-.3 3.4-.3 4.6 0 1.7.5 3.2-.4 3.2-2.2 0-2.4-2.3-4.8-5.5-4.8Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.85' }),
        ]);
      case 'pizza':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'amber'))], [
          el('path', { d: 'M12 3L3.5 19.5c5.5 2.2 11.5 2.2 17 0L12 3Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.22', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
          el('circle', { cx: '10.5', cy: '12.5', r: '1.4', fill: 'url(#' + g + ')' }),
          el('circle', { cx: '14.2', cy: '15.2', r: '1.4', fill: 'url(#' + g + ')' }),
        ]);
      case 'cpu':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'blue'))], [
          el('rect', { x: '6', y: '6', width: '12', height: '12', rx: '2.5', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
          el('rect', { x: '9.5', y: '9.5', width: '5', height: '5', rx: '1', fill: 'url(#' + g + ')' }),
          el('path', { d: 'M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
        ]);
      case 'plane':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'blue'))], [
          el('path', { d: 'M21 5L3 11.5l6.8 2.4L12.2 21 15 14l6-9Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.24', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
        ]);
      case 'film':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'violet'))], [
          el('rect', { x: '3', y: '5', width: '18', height: '14', rx: '2.5', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
          el('path', { d: 'M7.5 5v14M16.5 5v14M3 12h18', stroke: 'url(#' + g + ')', 'stroke-width': '1.6' }),
        ]);
      case 'bag':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'emerald'))], [
          el('rect', { x: '4.5', y: '8', width: '15', height: '12', rx: '2.5', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
          el('path', { d: 'M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linecap': 'round' }),
        ]);
      case 'cloud':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'blue'))], [
          el('path', { d: 'M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.5 4.2 4.2 0 0 0 6.5 18Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.24', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linejoin': 'round' }),
        ]);
      case 'rocket':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'violet'))], [
          el('path', { d: 'M14 4c3 0 6 0 6 0s0 3-1.5 6.5L13 16l-5-5 5.5-5.5C14 4.5 14 4 14 4Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.25', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
          el('path', { d: 'M8 11l-4 1 3 3M13 16l-1 4-3-3', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          el('circle', { cx: '14.5', cy: '9.5', r: '1.4', fill: 'url(#' + g + ')' }),
        ]);
      case 'bolt':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'crimson'))], [
          el('path', { d: 'M13.5 2.5L4.5 13h6l-1 8.5 10-11h-6l0-8Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.28', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
        ]);
      case 'music':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'emerald'))], [
          el('path', { d: 'M9 17.5V6l11-2v11.5', stroke: 'url(#' + g + ')', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
          el('circle', { cx: '6.5', cy: '17.5', r: '2.5', fill: 'url(#' + g + ')' }),
          el('circle', { cx: '17.5', cy: '15.5', r: '2.5', fill: 'url(#' + g + ')' }),
        ]);
      case 'home':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'girgit'))], [
          el('path', { d: 'M3.5 11L12 3.5 20.5 11v9a1.5 1.5 0 0 1-1.5 1.5h-4.5V15h-5v6.5H5A1.5 1.5 0 0 1 3.5 20v-9Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linejoin': 'round' }),
        ]);
      case 'heart':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'crimson'))], [
          el('path', { d: 'M12 20.5s-7.5-4.8-9-9.5A5.2 5.2 0 0 1 12 6.8a5.2 5.2 0 0 1 9 4.2c-1.5 4.7-9 9.5-9 9.5Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.26', stroke: 'url(#' + g + ')', 'stroke-width': '1.9', 'stroke-linejoin': 'round' }),
        ]);
      case 'brain':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'violet'))], [
          el('path', { d: 'M9.5 4A3.5 3.5 0 0 0 6 7.5a3 3 0 0 0-2 5.2 3.2 3.2 0 0 0 2 5.3A3.5 3.5 0 0 0 9.5 20H12V4H9.5Zm5 0A3.5 3.5 0 0 1 18 7.5a3 3 0 0 1 2 5.2 3.2 3.2 0 0 1-2 5.3A3.5 3.5 0 0 1 14.5 20H12V4h2.5Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
        ]);
      case 'briefcase':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'amber'))], [
          el('rect', { x: '3.5', y: '7', width: '17', height: '13', rx: '2.2', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.9' }),
          el('path', { d: 'M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M3.5 12.5h17', stroke: 'url(#' + g + ')', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
        ]);
      case 'shirt':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'blue'))], [
          el('path', { d: 'M8.5 4L4 7.5 6.5 11l2-1.2V20h7V9.8l2 1.2L20 7.5 15.5 4a3.5 3.5 0 0 1-7 0Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.85', 'stroke-linejoin': 'round' }),
        ]);
      case 'book':
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'emerald'))], [
          el('path', { d: 'M4.5 5.5A2 2 0 0 1 6.5 3.5H12v16H6.5a2 2 0 0 0-2 2v-16Zm15 0a2 2 0 0 0-2-2H12v16h5.5a2 2 0 0 1 2 2v-16Z', fill: 'url(#' + g + ')', 'fill-opacity': '0.2', stroke: 'url(#' + g + ')', 'stroke-width': '1.85', 'stroke-linejoin': 'round' }),
        ]);

      default:
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'emerald'))], [
          el('circle', { cx: '12', cy: '12', r: '8', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
        ]);
    }
  }

  global.ChameleonIcons = { icon, PALETTES };
})(window);
