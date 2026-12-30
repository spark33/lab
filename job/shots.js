// What each store picture shows. lift: how far the scene moves down for the headline. view: another window size [w, h, dpr]; clip: the part of it that is kept.
const two = (rows, hi, more) => ({ rows, size: 52, y: 92, hi, play: { y: 66, size: 48 }, ...more });
module.exports = {
  // the finger is on its way: part is how far along the last stem it is (under 0.56, or the stem snaps on and the plant starts again)
  one: { level: 12, open: true, card: { A: { stems: [[0, 0, 0], [0, 1, 4], [0, 1, 0]], buds: { '-1,1': 'A', '0,2': 'A' } } }, stages: [3], stroke: [[0, 1], [1, 0]], part: 0.54, hand: { k: 1, turn: -0.45 }, lift: { iphone: 60, play: 40 }, head: two(['Paint one twig.', 'Grow a plant.'], 0) },
  oneB: { level: 4, open: true, card: { A: { stems: [[0, 0, 0], [0, 1, 5]], buds: { '-1,2': 'A' } } }, stages: [3], stroke: [[0, 1], [1, 1]], part: 0.54, hand: { k: 1, turn: -0.45 }, lift: { iphone: 60, play: 40 }, head: two(['Paint one twig.', 'Grow a plant.'], 0) },
  goals: { level: 7, open: true, card: { A: { stems: [[0, 0, 0], [0, 1, 0]], buds: { '0,2': 'A' } } }, stages: [4], lift: { iphone: 84, play: 62 }, head: two(['Reach the drops.', 'Spare the birds.'], 0) },
  // six solved plants as cards; zoom: how close the cut is
  plants: { grid: [{ level: 3 }, { level: 6 }, { level: 10, zoom: 1.2 }, { level: 12 }, { level: 13 }, { level: 15, zoom: 1.3 }], gridHead: { iphone: { rows: ['15 plants to grow'], size: 47, y: 74, top: 104, to: 0.875 }, play: { rows: ['15 plants to grow'], size: 44, y: 58, top: 84, to: 0.875 } } },
  daily: { day: '2027-01-27', solved: true, lift: { iphone: 60, play: 40 }, head: two(['A new pot', 'every day'], 1, { size: 58, play: { y: 66, size: 52 } }) },
  days: { level: 4, stages: [1, 2, 3], view: { iphone: [645, 962, 2], play: [720, 968, 1.5] }, panels: { iphone: { rows: ['Every bud', 'copies it.'], size: 56, y: 72, cuts: [0.525, 0.42, 0.335], bottom: 0.84 }, play: { rows: ['Every bud copies it.'], size: 43, y: 64, cuts: [0.535, 0.432, 0.345], bottom: 0.83 } } }, // three captures as three panels
  feature: { level: 12, view: { wide: [1400, 600, 1] }, clip: { wide: { x: 0, y: 35, width: 1024, height: 500 } }, head: { rows: ['One', 'Twig'], size: 170, y: 235, x: 90, align: 'left', hi: 1 } },
};
