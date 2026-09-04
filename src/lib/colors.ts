/**
 * Swatch fills for the colour facet. Values are deliberately muted so the
 * swatches sit inside the warm palette rather than shouting at it.
 */
const SWATCHES: Record<string, string> = {
  red: "#b3402f",
  black: "#22201e",
  white: "#f4f1ea",
  grey: "#9a9791",
  navy: "#2c3a56",
  blue: "#3d5a80",
  green: "#3d5943",
  olive: "#6b6f43",
  khaki: "#b8a887",
  tan: "#c3a380",
  yellow: "#e0b64a",
  orange: "#c2703a",
  burgundy: "#6d2f3c",
  cream: "#e8dcc8",
  charcoal: "#3a3835",
  indigo: "#3d4a6b",
  rust: "#9a5a32",
  camel: "#c19a6b",
  brown: "#5c4033",
  sand: "#d4c5a9",
};

/** Offered as suggestions in the admin form; the column itself is free text. */
export const KNOWN_COLORS = Object.keys(SWATCHES);

export function swatchFor(color: string): string {
  return SWATCHES[color.toLowerCase()] ?? "#b6b2ab";
}
