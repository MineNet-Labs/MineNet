/**
 * Visual placeholder derived from real data (ported from AgriHash).
 *
 * On-chain participants have no profile photo, so rather than show a stock
 * portrait (which reads as a real person) each wallet or name gets a
 * deterministic pattern: the same input always draws the same avatar.
 */

/** Stable 40-hex-digit seed: a wallet address as is, anything else hashed. */
function seed(input: string): string {
  const v = input.toLowerCase().trim();
  if (/^0x[0-9a-f]{40}$/.test(v)) return v.slice(2);
  let h = 0x811c9dc5;
  let out = "";
  for (let r = 0; r < 5; r++) {
    for (const ch of `${v}|${r}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out;
}

/** A 5×5 mirrored identicon as an SVG data URI. */
export function addressAvatar(input: string | null | undefined): string {
  const hex = seed(input || "0x0").padEnd(40, "0");
  const hue = parseInt(hex.slice(0, 6), 16) % 360;
  const fg = `hsl(${hue} 55% 38%)`;
  const bg = `hsl(${hue} 45% 92%)`;
  let cells = "";
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      const nibble = parseInt(hex[6 + y * 3 + x], 16);
      if (nibble % 2 === 0) continue;
      cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      if (x < 2) cells += `<rect x="${4 - x}" y="${y}" width="1" height="1"/>`;
    }
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.5 -0.5 6 6" shape-rendering="crispEdges">` +
    `<rect x="-0.5" y="-0.5" width="6" height="6" fill="${bg}"/><g fill="${fg}">${cells}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
