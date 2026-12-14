import { useMemo, useState } from "react";
import { Headphones } from "lucide-react";
import Cover from "../Cover";
import { Score } from "./Reader";
import { formatDate, posts } from "../../lib/posts";
import { nowPlaying } from "../../content/site";

const SCREEN_MEDIUMS = ["film", "movie", "show", "series", "tv", "video", "game", "book", "anime"];
const SOUND_TAGS = ["audio", "music", "sound", "dsp", "headphones"];

type Sort = "new" | "best";

export default function ListeningRoom({ onOpenPost }: { onOpenPost: (slug: string) => void }) {
  const [sort, setSort] = useState<Sort>("new");

  const reviews = useMemo(() => {
    const music = posts.filter((p) => p.type === "review" && !SCREEN_MEDIUMS.includes(p.medium ?? ""));
    return sort === "best" ? [...music].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1)) : music;
  }, [sort]);
  const soundReads = posts.filter((p) => p.type !== "review" && p.tags.some((t) => SOUND_TAGS.includes(t)));
  const spinning = nowPlaying.track ? nowPlaying : reviews[0] ? { track: reviews[0].work ?? reviews[0].title, artist: reviews[0].artist ?? "", href: "" } : null;

  return (
    <div className="listening">
      <section className="deck">
        <div className={`turntable ${spinning ? "is-spinning" : ""}`} aria-hidden="true">
          <div className="platter">
            <div className="vinyl">
              <span className="vinyl-label">T.N.</span>
            </div>
          </div>
          <div className="tonearm" />
        </div>
        <div className="deck-copy">
          <p className="deck-kicker">
            <Headphones size={14} aria-hidden="true" /> the listening room
          </p>
          <h1 className="deck-title">Albums, singles &amp; whatever's on repeat.</h1>
          <p className="deck-now">
            {spinning ? (
              <>
                <span>on the platter:</span> <b>{spinning.track}</b>
                {spinning.artist && <> by {spinning.artist}</>}
              </>
            ) : (
              <>Nothing on the platter yet. The crate is being filled.</>
            )}
          </p>
        </div>
      </section>

      <div className="crate-bar">
        <h2>
          The crate <small>{reviews.length}</small>
        </h2>
        <div className="seg" role="group" aria-label="Sort reviews">
          {(["new", "best"] as Sort[]).map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)}>
              {s === "new" ? "Newest" : "Highest rated"}
            </button>
          ))}
        </div>
      </div>

      {reviews.length ? (
        <ul className="crate">
          {reviews.map((p) => (
            <li key={p.slug}>
              <button type="button" className="jewel" onClick={() => onOpenPost(p.slug)}>
                <span className="jewel-case">
                  <Cover post={p} />
                  <span className="jewel-disc" aria-hidden="true" />
                </span>
                <span className="jewel-info">
                  <span className="jewel-work">{p.work ?? p.title}</span>
                  <span className="jewel-artist">
                    {p.artist ?? "Various"}
                    {p.medium && ` · ${p.medium}`}
                  </span>
                  {p.rating !== undefined && <Score rating={p.rating} size="sm" />}
                  {p.draft && <em className="draft-chip">draft</em>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p className="empty-big">♫</p>
          <p>No reviews yet. Reviews go here the moment they're written.</p>
        </div>
      )}

      {soundReads.length > 0 && (
        <section className="sound-reads">
          <h2>Sound, but make it nerdy</h2>
          <ul>
            {soundReads.map((p) => (
              <li key={p.slug}>
                <button type="button" onClick={() => onOpenPost(p.slug)}>
                  <span>{p.title}</span>
                  <small>{formatDate(p.date)}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
