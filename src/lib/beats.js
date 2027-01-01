// Each note told in a few short steps: [what happens, the state of the figure that shows it].
export const beats = {
  'gradient-descent': [['Too short: after 14 steps it is still on the way.', { rate: 0.05 }], ['Long enough: it crosses the valley and settles.', { rate: 1.5 }], ['Too long: every jump lands farther away.', { rate: 2.1 }]],
  ridge: [['A straight line is too stiff to follow the points.', { degree: 1, lambda: 0.0001 }], ['Degree 9 bends to follow the noise.', { degree: 9, lambda: 0.0001 }], ['A little λ calms it down.', { degree: 9, lambda: 0.03 }], ['Too much λ flattens it.', { degree: 9, lambda: 10 }]],
  neighbours: [['One neighbour: every odd point makes its own island.', { k: 1 }], ['Seven: the border follows the groups and not the exceptions.', { k: 7 }], ['Fifty-one: the border loses its shape.', { k: 51 }]],
  trees: [['One question cuts the plane in two.', { depth: 1 }], ['Three in a row draw the groups well.', { depth: 3 }], ['Nine: some boxes guard a single point.', { depth: 9 }]],
  'gmm-em': [['At first the three groups are a guess.', { round: 0 }], ['Each round they move towards their points.', { round: 5 }], ['After nine rounds they stop moving.', { round: 9 }]],
  components: [['This line mixes the points up: it keeps 7% of their spread.', { angle: -60 }], ['Turn it and it keeps more.', { angle: 0 }], ['Here it keeps 93%. This is the first component.', { angle: 30 }]],
  convolution: [['One window finds outlines.', { filter: 'outline' }], ['With other numbers, it finds sides.', { filter: 'sides' }], ['Or tops and bottoms.', { filter: 'tops and bottoms' }], ['Or it softens everything.', { filter: 'blur' }]],
  diffusion: [['A clean drawing.', { time: 0, schedule: 'cosine' }], ['Noise covers it little by little.', { time: 300, schedule: 'cosine' }], ['The linear way destroys it much earlier.', { time: 300, schedule: 'linear' }], ['In the end only noise is left.', { time: 1000, schedule: 'cosine' }]],
  bptt: [['Below 1, the signal from the past vanishes.', { rho: 0.8, clip: 'off' }], ['Above 1, it explodes.', { rho: 1.3, clip: 'off' }], ['Clipping cuts the explosion.', { rho: 1.3, clip: 'on' }]],
  attention: [['“sways” looks most at “wind”, and shares the rest.', { scaled: 'on', view: 'whole sentence' }], ['Without the scaling, one word takes 70% of it.', { scaled: 'off', view: 'whole sentence' }], ['When a model writes, each word sees only the past.', { scaled: 'on', view: 'only the past' }]],
  bits: [['One bit: two levels, and a rough copy.', { bits: 1 }], ['Three bits: eight levels, and already close.', { bits: 3 }], ['Eight bits: the difference is hard to see.', { bits: 8 }]],
  'break-even': [['A cheap copy pays off soon.', { C: 4, b: 3 }], ['An expensive one needs more steps.', { C: 24, b: 3 }], ['If each step without it is slow, it pays off sooner.', { C: 24, b: 6 }]],
  threshold: [['A low line catches all 20 attacks, with 66 false alarms.', { cut: 0.2 }], ['In the middle: 17 attacks and 11 false alarms.', { cut: 0.5 }], ['A high line is quiet, and misses 17 attacks.', { cut: 0.8 }]],
  reward: [['At first the robot knows nothing.', { rounds: 0, gamma: 0.95 }], ['The value spreads from the goal, one place at a time.', { rounds: 6, gamma: 0.95 }], ['When it reaches the start, there is a path.', { rounds: 12, gamma: 0.95 }]],
};
