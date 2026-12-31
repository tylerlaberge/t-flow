/** The colors of the design by what they stand for, as a page draws them. */
const COLORS = new Map([
  ['the cyan of the agents', 'rgb(61, 224, 255)'],
  ['the amber of the human', 'rgb(255, 194, 61)'],
  ['the red of what went wrong', 'rgb(255, 93, 120)'],
  ['the grey of all else', 'rgb(138, 151, 173)'],
]);

/** The color that a scenario names, for `toHaveCSS`. */
export function colorCalled(name: string): string {
  const color = COLORS.get(name);
  if (color === undefined) throw new Error(`The design has no color "${name}".`);
  return color;
}
