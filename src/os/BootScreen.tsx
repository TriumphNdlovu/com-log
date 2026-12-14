import { useEffect, useState } from "react";
import { posts } from "../lib/posts";
import { play } from "../lib/sfx";

const LINES = [
  "TRIUMPH_OS BIOS v26.12  (c) Triumph Ndlovu",
  "CPU: one (1) caffeinated engineer ............ OK",
  "Memory test: 640K, should be enough for anybody",
  "Detecting headphones ......................... FOUND",
  `Mounting /journal ............................ ${posts.length} entries`,
  "Loading opinions ............................. STRONG",
  "Waking the gopher ............................ yawn",
  "Starting desktop...",
];

export default function BootScreen({ onDone }: { onDone: () => void }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [shown, setShown] = useState(reduced ? LINES.length : 0);

  useEffect(() => {
    if (shown < LINES.length) {
      const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 250 : 170);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      play("boot");
      onDone();
    }, reduced ? 300 : 650);
    return () => clearTimeout(t);
  }, [shown, onDone, reduced]);

  useEffect(() => {
    const skip = () => onDone();
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [onDone]);

  return (
    <button type="button" className="boot" onClick={onDone} aria-label="Skip the boot screen">
      <pre className="boot-text">
        {LINES.slice(0, shown).join("\n")}
        <span className="boot-cursor">█</span>
      </pre>
      <span className="boot-skip">press any key to skip</span>
    </button>
  );
}
