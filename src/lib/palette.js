// The eight colours of the site, measured on the desktop wallpaper (willow-ascii-page-blue)
// and shared with its Caelestia scheme. global.css holds the same values as tokens.
// The light theme keeps each hue, dark enough to read on paper.
export const PALETTE = {
  dark: {
    blue: '#8094ae', sky: '#a3b6d0', frost: '#d5dff0', mist: '#929ba9',
    amber: '#dcae66', olive: '#a3a86f', green: '#a9cc93', cream: '#e6cfae',
  },
  light: {
    blue: '#465c7a', sky: '#2f6694', frost: '#37507f', mist: '#5b6472',
    amber: '#80540f', olive: '#575c22', green: '#35682d', cream: '#6c5230',
  },
};

// The tree and the sky are drawn with the tones of the wallpaper's own generator.
export const DRAWING = {
  dark: {
    shade: '#7a9cda', haze: '#8098c6', frost: '#c4cee8', blue: '#8fa9d3',
    green: '#7fc493', amber: '#e0ad62', core: '#e2e9ff', bark: '#e5cca7',
  },
  light: {
    shade: '#3f5f92', haze: '#4d6284', frost: '#37507f', blue: '#3f5f92',
    green: '#2c6b42', amber: '#855513', core: '#46536e', bark: '#6a4c2c',
  },
};
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
