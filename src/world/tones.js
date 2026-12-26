// The whole site is black, white and one colour. A "tone" decides which of the
// three the floor is made of. Projects ask for `base`, `contrast` or `accent`;
// the light switch swaps base and contrast.
export const ACCENT = '#ff4716';

export const TONES = {
  //        floor (= page background), raised pin tops, pin sides, third colour
  paper: { floor: '#e6e7e8', raised: '#ffffff', side: ACCENT, spot: ACCENT, shadow: 0.34 },
  ink: { floor: '#0e0f11', raised: '#f3f3f1', side: ACCENT, spot: ACCENT, shadow: 0.62 },
  accent: { floor: ACCENT, raised: '#ffffff', side: '#17120f', spot: '#17120f', shadow: 0.3 },
};

export const resolveTone = (tone = 'base', dark = false) => {
  if (TONES[tone]) return tone; // 'paper', 'ink' and 'accent' ignore the light switch
  const isInk = tone === 'contrast' ? !dark : dark;
  return isInk ? 'ink' : 'paper';
};

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
