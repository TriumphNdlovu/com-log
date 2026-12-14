import type { CSSProperties } from "react";

/**
 * Deterministic cover art for entries without a `cover` image: the same slug
 * always gets the same palette and pattern, so the crate never looks empty.
 */
const PALETTES: [string, string, string][] = [
  ["#d7f45b", "#111210", "#ff5a36"],
  ["#ff5a36", "#efeadb", "#111210"],
  ["#5b7cff", "#d7f45b", "#111210"],
  ["#111210", "#ff5a36", "#efeadb"],
  ["#efeadb", "#5b7cff", "#111210"],
  ["#c48cff", "#111210", "#d7f45b"],
  ["#2f6b4f", "#efeadb", "#ff5a36"],
];

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

export function coverStyle(seed: string): CSSProperties {
  const h = hash(seed);
  const [a, b, c] = PALETTES[h % PALETTES.length];
  const angle = (h >>> 4) % 360;
  const patterns = [
    `radial-gradient(circle at 50% 50%, ${c} 0 18%, ${b} 18.5% 30%, transparent 30.5%), repeating-radial-gradient(circle at 50% 50%, ${a} 0 6px, ${b} 6px 8px)`,
    `linear-gradient(${angle}deg, ${a} 0 45%, ${c} 45% 55%, ${b} 55%)`,
    `repeating-linear-gradient(${angle}deg, ${a} 0 14px, ${b} 14px 28px)`,
    `radial-gradient(circle at 30% 70%, ${c} 0 25%, transparent 25.5%), conic-gradient(from ${angle}deg, ${a}, ${b}, ${a})`,
    `radial-gradient(circle at 70% 30%, ${a} 0 35%, transparent 35.5%), linear-gradient(${angle}deg, ${b}, ${c})`,
  ];
  return { background: patterns[(h >>> 8) % patterns.length], color: b };
}
