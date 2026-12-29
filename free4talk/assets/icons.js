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
    girgit: [['0%', '#ff6b35'], ['55%', '#ffb347'], ['100%', '#f97316']],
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
        // Exact match of client/public/favicon.svg
        const fg = uid('fav');
        return makeSvg(
          '0 0 64 64',
          className,
          [
            linGrad(fg, [['0%', '#2DD4BF'], ['100%', '#F5B942']]),
          ],
          [
            el('rect', { width: '64', height: '64', rx: '14', fill: '#1D1428' }),
            el('g', { transform: 'translate(-7.875, -11.5) scale(1.45)' }, [
              el('path', {
                d: 'M 46 34 C 46 41 40 46 33 46 C 27 46 22 42 21 36 C 20 30 24 25 30 24 C 35 23 40 25 42 29 C 44 32 43 36 40 37 C 38 38 36 36 37 34 C 37 32 39 32 39 32',
                fill: 'none',
                stroke: 'url(#' + fg + ')',
                'stroke-width': '6.2',
                'stroke-linecap': 'round',
              }),
              el('circle', { cx: '22', cy: '27', r: '13', fill: 'url(#' + fg + ')' }),
              el('circle', { cx: '18', cy: '24', r: '6.4', fill: '#1D1428' }),
              el('circle', { cx: '18', cy: '24', r: '4.6', fill: '#C1F11D' }),
            ]),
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
        // Sleek geometric Modern Girgit illustration
        const g1 = uid('mg1');
        const g2 = uid('mg2');
        return makeSvg(
          '0 0 220 140',
          className,
          [
            linGrad(g1, [['0%', '#ff6b35'], ['55%', '#ffb347'], ['100%', '#7a4e40']]),
            linGrad(g2, [['0%', '#fde68a'], ['100%', '#ff6b35']]),
          ],
          [
            el('ellipse', { cx: '112', cy: '125', rx: '70', ry: '8', fill: '#ff6b35', opacity: '0.18' }),
            el('polygon', { points: '56,82 88,48 144,46 168,72 146,104 82,106', fill: 'url(#' + g1 + ')', opacity: '0.92' }),
            el('polyline', {
              points: '58,82 40,74 30,90 18,86 14,104 28,112 40,98 54,102',
              stroke: 'url(#' + g2 + ')',
              'stroke-width': '5',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            }),
            el('polygon', { points: '150,48 182,42 204,68 182,88 152,80', fill: 'url(#' + g2 + ')' }),
            el('polygon', { points: '88,48 116,32 144,46', fill: '#ffb347', opacity: '0.85' }),
            el('circle', { cx: '176', cy: '63', r: '10', fill: '#171311' }),
            el('circle', { cx: '176', cy: '63', r: '5.5', fill: 'url(#' + g2 + ')' }),
            el('circle', { cx: '176', cy: '63', r: '2.2', fill: '#171311' }),
            el('path', { d: 'M86 106L78 124M132 105L124 124', stroke: '#ffb347', 'stroke-width': '5', 'stroke-linecap': 'round' }),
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

      default:
        return makeSvg('0 0 24 24', className, [linGrad(g, resolveStops(palette || 'emerald'))], [
          el('circle', { cx: '12', cy: '12', r: '8', stroke: 'url(#' + g + ')', 'stroke-width': '2' }),
        ]);
    }
  }

  global.ChameleonIcons = { icon, PALETTES };
})(window);
