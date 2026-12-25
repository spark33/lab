/* Atlas direction: the sky chart. One constellation per variant, one star per puzzle (pack order). */
(function (root) {
  'use strict';
  var GREEK = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ'];
  var C = [
    { key: 'tutorial', name: 'The Lantern', latin: 'Laterna', gen: 'Laternae', rule: 'First light',
      pts: [[0.50, 0.56], [0.32, 0.30], [0.68, 0.30], [0.50, 0.04], [0.22, 0.64], [0.78, 0.64], [0.34, 0.96], [0.66, 0.96]],
      edges: [[3, 1], [3, 2], [1, 2], [1, 4], [2, 5], [4, 6], [5, 7], [6, 7], [0, 6], [0, 7]] },
    { key: 'nearsight', name: 'The Compass', latin: 'Pyxis', gen: 'Pyxidis', rule: 'Nearsight',
      pts: [[0.50, 0.02], [0.50, 0.50], [0.94, 0.50], [0.50, 0.98], [0.06, 0.50], [0.66, 0.32], [0.34, 0.68], [0.70, 0.74]],
      edges: [[0, 1], [1, 3], [4, 1], [1, 2], [0, 5], [5, 2], [3, 6], [6, 4], [2, 7], [7, 3]] },
    { key: 'binary', name: 'The Scales', latin: 'Bilanx', gen: 'Bilancis', rule: 'Binary',
      pts: [[0.50, 0.06], [0.14, 0.28], [0.86, 0.28], [0.50, 0.56], [0.50, 0.96], [0.03, 0.70], [0.27, 0.70], [0.86, 0.74]],
      edges: [[1, 0], [0, 2], [0, 3], [3, 4], [1, 5], [1, 6], [5, 6], [2, 7]] },
    { key: 'wraparound', name: 'The Ring', latin: 'Anulus', gen: 'Anuli', rule: 'Wraparound',
      pts: [[0.50, 0.02], [0.84, 0.16], [0.97, 0.52], [0.80, 0.88], [0.46, 0.98], [0.14, 0.84], [0.03, 0.48], [0.18, 0.14]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
    { key: 'starlight', name: 'The Lighthouse', latin: 'Pharus', gen: 'Phari', rule: 'Starlight',
      pts: [[0.48, 0.10], [0.33, 0.28], [0.63, 0.28], [0.38, 0.60], [0.60, 0.60], [0.26, 0.96], [0.72, 0.96], [0.96, 0.02]],
      edges: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6], [0, 7]] },
    { key: 'doubles', name: 'The Twins', latin: 'Gemelli', gen: 'Gemellorum', rule: 'Doubles',
      pts: [[0.26, 0.04], [0.74, 0.08], [0.30, 0.48], [0.70, 0.50], [0.50, 0.28], [0.14, 0.94], [0.84, 0.94], [0.42, 0.92]],
      edges: [[0, 2], [1, 3], [2, 4], [4, 3], [2, 5], [2, 7], [3, 6]] },
    { key: 'gravity', name: 'The Anchor', latin: 'Ancora', gen: 'Ancorae', rule: 'Gravity',
      pts: [[0.50, 0.00], [0.18, 0.22], [0.82, 0.22], [0.50, 0.54], [0.50, 0.94], [0.08, 0.66], [0.92, 0.66], [0.50, 0.22]],
      edges: [[0, 7], [1, 7], [7, 2], [7, 3], [3, 4], [4, 5], [4, 6]] }
  ];
  var api = { GREEK: GREEK, C: C };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FSSky = api;
})(this);
