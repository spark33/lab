// Every Bud: the levels, in play order. Verified by work/solver.js (exhaustive search); ../count.js counts the answers that fit on the pot.
// Hawthorn's twig, mirrored, is Rowan's tempting wrong answer, so Hawthorn comes before it and Rowan ends the game (two test players, 2026-12-29).
// The first four give exactly the stems they take (30 Dec 2026: a spare one made players plan for it, and the win came too early for them).
// Horsetail and Hawthorn have no stem to spare, so every answer needs what the level teaches: a tip without a bud, a bud on a joint. Coordinates are axial [q, r]; see Engine.toXY.
(function (root) {
  const spread = { stems: [[0, 0, 1], [0, 0, 5]], buds: { '1,0': 'B', '-1,1': 'B' } };
  const elder = { stems: [[0, 0, 0], [0, 1, 5], [0, 1, 1]], buds: { '-1,2': 'B', '1,1': 'B' } };
  const Levels = [
    { id: 'reed', name: 'Reed', days: 5, budget: 1, par: 1, text: 'Reach every drop.',
      drops: [[0, 3], [0, 5]], stones: [], nests: [], blooms: [],
      solution: { A: { stems: [[0, 0, 0]], buds: { '0,1': 'A' } } } },
    { id: 'arch', name: 'Bent Grass', days: 3, budget: 2, par: 2, text: 'Every bud grows your twig again.',
      drops: [[2, 1], [4, -1]], stones: [], nests: [], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 1]], buds: { '1,1': 'A' } } } },
    { id: 'arms', name: 'Clover', days: 4, budget: 2, par: 2, text: 'Draw from any joint to branch, even the soil.',
      drops: [[-3, 2], [-2, 4], [2, 2], [3, -1]], stones: [], nests: [], blooms: [],
      solution: { A: { stems: [[0, 0, 5], [0, 0, 1]], buds: { '-1,1': 'A', '1,0': 'A' } } } },
    { id: 'fork', name: 'Elder', days: 3, budget: 3, par: 3,
      drops: [[-5, 4], [-2, 5], [2, 3], [5, -1]], stones: [], nests: [], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 5], [0, 1, 1]], buds: { '-1,2': 'A', '1,1': 'A' } } } },
    { id: 'stair', name: 'Bamboo', days: 4, budget: 4, par: 3, text: 'Stems stop at stones.',
      drops: [[2, 4], [3, 7]], stones: [[0, 2], [2, 1]], nests: [], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 1], [1, 1, 0]], buds: { '1,2': 'A' } } } },
    { id: 'arches', name: 'Bramble', days: 4, budget: 4, par: 3,
      drops: [[6, -2]], stones: [], nests: [[2, 1], [4, -1]], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 0], [0, 2, 1]], buds: { '1,2': 'A' } } } },
    { id: 'larch', name: 'Larch', days: 4, budget: 3, par: 3, text: 'Stones can shield nests.',
      drops: [[0, 8], [-3, 8]], stones: [[-1, 2]], nests: [[-2, 3], [-5, 6]], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 5], [0, 1, 0]], buds: { '-1,2': 'A', '0,2': 'A' } } } },
    { id: 'lantern', name: 'Seed Pod', days: 4, budget: 6, par: 5,
      drops: [[-2, 11], [2, 9]], stones: [], nests: [[0, 8], [-4, 8], [4, 4]], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 1], [1, 1, 0], [0, 1, 5], [-1, 2, 0]], buds: { '1,2': 'A', '-1,3': 'A' } } } },
    { id: 'horsetail', name: 'Horsetail', days: 5, budget: 2, par: 2, text: 'Tap a bud to remove it.', hint: { tap: [1, 0] },
      drops: [[1, 0], [1, 4]], stones: [], nests: [[2, 1]], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 0, 1]], buds: { '0,1': 'A' } } } },
    { id: 'spruce', name: 'Spruce', days: 4, budget: 5, par: 4,
      drops: [[-1, 8], [1, 7]], stones: [], nests: [[-1, 7], [1, 6], [-2, 4], [2, 2]], blooms: [],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 1, 5]], buds: { '0,2': 'A' } } } },
    { id: 'hawthorn', name: 'Hawthorn', days: 4, budget: 3, par: 3, // no line: "Joints can hold buds too." gave it away
      drops: [], stones: [], nests: [], blooms: [[0, 8], [-5, 4]],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 0], [0, 2, 4]], buds: { '0,2': 'A', '-1,2': 'A' } } } },
    { id: 'yew', name: 'Yew', days: 3, budget: 5, par: 4,
      drops: [], stones: [], nests: [[-1, 4], [1, 3]], blooms: [[0, 6], [-2, 4], [2, 2]],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 4], [0, 1, 2], [0, 1, 0]], buds: { '-1,1': 'A', '1,0': 'A', '0,2': 'A' } } } },
    { id: 'dogwood', name: 'Dogwood', days: 4, budget: 2, par: 1, text: 'Tap the bud to turn it white. White uses its own twig.', hint: { tap: [0, 1] },
      drops: [[-5, 5], [-3, 7], [3, 4], [5, 0]], stones: [], nests: [], blooms: [], locked: { B: elder },
      solution: { A: { stems: [[0, 0, 0]], buds: { '0,1': 'B' } }, B: elder } },
    { id: 'thistle', name: 'Thistle', days: 4, budget: 5, par: 4, text: 'Any joint can hold a white bud.',
      drops: [[-4, 3], [4, -1]], stones: [], nests: [[-3, 7], [3, 4]], blooms: [[-1, 8], [1, 7]], locked: { B: spread },
      solution: { A: { stems: [[0, 0, 0], [0, 1, 0], [0, 1, 5], [0, 1, 1]], buds: { '0,2': 'A', '-1,2': 'B', '1,1': 'B' } }, B: spread } },
    { id: 'rowan', name: 'Rowan', days: 4, budget: 6, par: 5, text: 'Both twigs are yours.',
      drops: [[0, 8]], stones: [], nests: [[-1, 2], [1, 1]], blooms: [[-4, 3], [4, -1], [-5, 5], [5, 0]],
      solution: { A: { stems: [[0, 0, 0], [0, 1, 0]], buds: { '0,1': 'B', '0,2': 'A' } }, B: { stems: [[0, 0, 0], [0, 1, 5], [0, 1, 1]], buds: { '-1,2': 'B', '1,1': 'B' } } } },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(typeof self !== 'undefined' ? self : this);
