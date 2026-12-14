import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Play, Power } from "lucide-react";
import Cover from "../Cover";
import { TYPE_LABEL, posts, youtubeEmbedUrl } from "../../lib/posts";
import { play } from "../../lib/sfx";

/** Media and reviews first: the TV is for things to watch and hear. */
const channels = [
  ...posts.filter((p) => p.type === "media" || p.type === "review"),
  ...posts.filter((p) => p.type !== "media" && p.type !== "review"),
].slice(0, 12);

function Static({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g || !active) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = g.createImageData(c.width, c.height);
    let raf = 0;
    let last = 0;
    const draw = (t: number) => {
      if (t - last > 60) {
        last = t;
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = (Math.random() * 255) | 0;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return <canvas ref={canvas} className="tv-static" width={160} height={120} aria-hidden="true" />;
}

export default function TV({ onOpenPost }: { onOpenPost: (slug: string) => void }) {
  const [on, setOn] = useState(true);
  const [ch, setCh] = useState(0);
  const [tuning, setTuning] = useState(true);
  const [watching, setWatching] = useState(false);
  const [hover, setHover] = useState(false);

  const post = channels[ch];
  const video = post?.embed ? youtubeEmbedUrl(post.embed) : undefined;

  const tune = (next: number) => {
    if (!channels.length) return;
    play("click");
    setWatching(false);
    setTuning(true);
    setCh((next + channels.length) % channels.length);
  };

  useEffect(() => {
    if (!tuning) return;
    const t = setTimeout(() => setTuning(false), 420);
    return () => clearTimeout(t);
  }, [tuning, ch]);

  // Channel surf on its own, unless someone's watching or hovering.
  useEffect(() => {
    if (!on || watching || hover || channels.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => tune(ch + 1), 7000);
    return () => clearTimeout(t);
  });

  return (
    <div className="tv" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <div className="tv-set">
        <div className={`tv-screen ${on ? "is-on" : "is-off"}`}>
          {on && (
            <>
              {watching && video ? (
                <iframe src={video} title={`Now playing: ${post.title}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              ) : post && !tuning ? (
                <button type="button" className="tv-channel" onClick={() => (video ? setWatching(true) : onOpenPost(post.slug))}>
                  <Cover post={post} className="tv-cover" />
                  <span className="tv-osd">
                    CH {String(ch + 1).padStart(2, "0")}
                    {video && <Play size={12} fill="currentColor" aria-hidden="true" />}
                  </span>
                  <span className="tv-caption">
                    <small>{TYPE_LABEL[post.type]}{post.artist ? ` · ${post.artist}` : ""}</small>
                    {post.title}
                  </span>
                </button>
              ) : (
                <>
                  <Static active />
                  <span className="tv-osd">{post ? `CH ${String(ch + 1).padStart(2, "0")}` : "NO SIGNAL"}</span>
                </>
              )}
              <span className="tv-scanlines" aria-hidden="true" />
            </>
          )}
        </div>
        <div className="tv-panel">
          <span className="tv-brand">TRIUMPH·TV</span>
          <div className="tv-knobs">
            <button type="button" aria-label="Previous channel" onClick={() => tune(ch - 1)} disabled={!on}>
              <ChevronDown size={16} />
            </button>
            <span className="tv-ch" aria-live="polite">
              {on ? String(ch + 1).padStart(2, "0") : "--"}
            </span>
            <button type="button" aria-label="Next channel" onClick={() => tune(ch + 1)} disabled={!on}>
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              className={`tv-power ${on ? "is-on" : ""}`}
              aria-label={on ? "Turn the TV off" : "Turn the TV on"}
              aria-pressed={on}
              onClick={() => {
                play(on ? "close" : "open");
                setOn(!on);
                setWatching(false);
                setTuning(true);
              }}
            >
              <Power size={15} />
            </button>
          </div>
        </div>
      </div>
      <p className="tv-hint">
        {post ? (
          <>
            {video ? "Click the screen to play." : "Click the screen to read."} Use ▲▼ to flip channels.
          </>
        ) : (
          "Nothing on yet."
        )}
      </p>
    </div>
  );
}
