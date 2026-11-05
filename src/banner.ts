// The name at the top of `ny`, three lines tall so it stays out of the way.
// Each line is split before the last two letters: those are the command you
// type, so they get the colour.
const art: [string, string][] = [
  ["┌─┐┌─┐┌┬┐┌─┐┌┐┌", "┌┐┌┬ ┬"],
  ["│  │ │ ││├┤ │││", "│││└┬┘"],
  ["└─┘└─┘─┴┘└─┘┘└┘", "┘└┘ ┴"],
];

export function banner(color: boolean): string {
  const paint = (code: string, s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
  return art.map(([code, ny]) => paint("2", code) + paint("36", ny)).join("\n");
}
