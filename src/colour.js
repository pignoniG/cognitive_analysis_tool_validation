// sRGB colours and their nominal luminance. "Nominal Y" is the relative luminance of an sRGB colour on an ideal
// sRGB display: the BT.709 photopic weights on linearised RGB, as in cwtool's luminance model. A display profile
// (measured cd/m², later) replaces it with what the display actually emits.

export const PHOTOPIC = [0.2126, 0.7152, 0.0722];

/** The calibration sequence's gray levels (Eckert et al. 2022). */
export const GRAY_LEVELS = [0, 36, 73, 109, 146, 182, 219, 255];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** 0–255 sRGB value to linear light 0–1. */
export const toLinear = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

/** Linear light 0–1 to the nearest 0–255 sRGB value. */
export const toByte = (lin) => {
  const c = lin <= 0.0031308 ? 12.92 * lin : 1.055 * lin ** (1 / 2.4) - 0.055;
  return clamp(Math.round(c * 255), 0, 255);
};

export const gray = (v) => [v, v, v];

/** Nominal relative luminance (0–1) of an [r, g, b] colour. */
export const nominalY = ([r, g, b]) => PHOTOPIC[0] * toLinear(r) + PHOTOPIC[1] * toLinear(g) + PHOTOPIC[2] * toLinear(b);

/** The most saturated colour of a hue with luminance `Y`: the hue's `channels` (indices 0–2) at one level and the
 *  others at 0, or, when the hue alone cannot reach `Y` (blue alone stops at Y = 0.0722), its channels at full and the
 *  others raised together just enough (the hue mixed with white, so paler). Null only if `Y` is above white. */
export function equalLuminance(Y, channels) {
  const w = channels.reduce((s, c) => s + PHOTOPIC[c], 0);
  if (Y > 1 + 1e-9) return null;
  const [hue, rest] = Y <= w ? [Y / w, 0] : [1, (Y - w) / (1 - w)];
  return [0, 1, 2].map((c) => toByte(channels.includes(c) ? hue : rest));
}

/** Whether a hue reaches `Y` without being mixed with white. */
export const saturatedAt = (Y, channels) => Y <= channels.reduce((s, c) => s + PHOTOPIC[c], 0) + 1e-9;

export const HUES = { gray: [0, 1, 2], red: [0], green: [1], blue: [2], yellow: [0, 1], cyan: [1, 2], magenta: [0, 2] };

/** The equal-luminance colour sets: `dim` at the luminance of full blue (its gray is 76), `bright` at the nominal
 *  luminance of gray 182, where red, blue and magenta can only be reached mixed with white (paler). Each maps a hue
 *  to [r, g, b]; gray comes first. The luminances are nominal (sRGB), not measured on the headset. */
export const COLOUR_SETS = Object.fromEntries(Object.entries({ dim: PHOTOPIC[2], bright: nominalY(gray(182)) }).map(([name, Y]) => [
  name,
  { Y, colours: Object.fromEntries(Object.entries(HUES).map(([h, ch]) => [h, equalLuminance(Y, ch)])),
    paler: Object.keys(HUES).filter((h) => !saturatedAt(Y, HUES[h])) },
]));
