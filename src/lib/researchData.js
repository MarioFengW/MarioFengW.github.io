// Results of the arena of "Who Leads?" shown in `/research/`.
// Success rates (%, mean and s.d.) from the README of github.com/MarioFengW/who-leads.

export const ARENA_AGENTS = [
  { id: 'A', label: 'A · both roles' },
  { id: 'B', label: 'B · many partners' },
  { id: 'C', label: 'C · passive partner' },
  { id: 'D', label: 'D · itself only' },
];

// Exact arena success rates (%) from MarioFengW/who-leads README (mean ± s.d., 64 fresh scenes/task).
export const ARENA_MATRICES = {
  1: [
    ['85 ± 5', '83 ± 4', '63 ± 3', '83 ± 3'],
    ['83 ± 1', '86 ± 2', '58 ± 6', '61 ± 21'],
    ['63 ± 3', '58 ± 8', '0 ± 0', '60 ± 4'],
    ['83 ± 5', '61 ± 6', '60 ± 6', '81 ± 4'],
  ],
  4: [
    ['75 ± 3', '66 ± 6', '55 ± 2', '66 ± 3'],
    ['66 ± 2', '62 ± 1', '50 ± 6', '43 ± 10'],
    ['55 ± 3', '50 ± 7', '0 ± 0', '50 ± 1'],
    ['66 ± 3', '43 ± 2', '50 ± 4', '54 ± 3'],
  ],
  8: [
    ['61 ± 3', '44 ± 2', '41 ± 4', '41 ± 4'],
    ['44 ± 3', '27 ± 1', '35 ± 4', '18 ± 5'],
    ['41 ± 1', '35 ± 2', '0 ± 0', '38 ± 1'],
    ['41 ± 4', '18 ± 1', '38 ± 6', '24 ± 2'],
  ],
};
