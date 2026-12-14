import { useEffect, useRef, useState } from "react";
import { gopherQuips } from "../content/site";
import { play } from "../lib/sfx";

/** The desktop pet. Its eyes follow the cursor; poke it and it talks. */
export default function Gopher() {
  const eyes = useRef<(HTMLSpanElement | null)[]>([]);
  const [quip, setQuip] = useState<string | null>(null);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      eyes.current.forEach((pupil) => {
        const eye = pupil?.parentElement;
        if (!pupil || !eye) return;
        const r = eye.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const angle = Math.atan2(dy, dx);
        const reach = Math.min(Math.hypot(dx, dy) / 100, 1) * r.width * 0.22;
        pupil.style.transform = `translate(calc(-50% + ${reach * Math.cos(angle)}px), calc(-50% + ${reach * Math.sin(angle)}px))`;
      });
    };
    window.addEventListener("pointermove", onMove);

    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        schedule();
      }, 2500 + Math.random() * 4000);
    };
    schedule();
    return () => {
      window.removeEventListener("pointermove", onMove);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!quip) return;
    const t = setTimeout(() => setQuip(null), 3200);
    return () => clearTimeout(t);
  }, [quip]);

  const poke = () => {
    play("click");
    setBlink(true);
    setTimeout(() => setBlink(false), 160);
    setQuip((prev) => {
      const pool = gopherQuips.filter((q) => q !== prev);
      return pool[Math.floor(Math.random() * pool.length)];
    });
  };

  return (
    <div className="gopher">
      {quip && (
        <p className="gopher-bubble" role="status">
          {quip}
        </p>
      )}
      <button type="button" className="gopher-body" onClick={poke} aria-label="Poke the gopher">
        <img src="/golanf.png" alt="" draggable={false} />
        {[0, 1].map((i) => (
          <span key={i} className={`gopher-eye gopher-eye-${i} ${blink ? "is-blink" : ""}`} aria-hidden="true">
            <span
              className="gopher-pupil"
              ref={(el) => {
                eyes.current[i] = el;
              }}
            />
          </span>
        ))}
      </button>
    </div>
  );
}
