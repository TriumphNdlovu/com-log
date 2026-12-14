import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link2, PenLine, Play } from "lucide-react";
import Markdown from "../../components/Markdown";
import Cover from "../Cover";
import { SITE_TITLE, SITE_URL } from "../../content/site";
import { TYPE_LABEL, adjacentPosts, formatDate, getPost, spotifyEmbedUrl, youtubeEmbedUrl } from "../../lib/posts";

export function Score({ rating, size = "lg" }: { rating: number; size?: "sm" | "lg" }) {
  const label = rating % 1 === 0 ? String(rating) : rating.toFixed(1);
  return (
    <span className={`score score-${size}`} aria-label={`Rated ${label} out of 10`}>
      <span className="score-num">{label}</span>
      <span className="score-of">/10</span>
      <span className="score-bar" aria-hidden="true">
        <span style={{ width: `${rating * 10}%` }} />
      </span>
    </span>
  );
}

interface ReaderProps {
  slug: string;
  onOpenPost: (slug: string) => void;
  /** Only passed when this browser can publish. */
  onEdit?: () => void;
}

export default function Reader({ slug, onOpenPost, onEdit }: ReaderProps) {
  const post = getPost(slug);
  const scroller = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    setPlaying(false);
    setProgress(0);
  }, [slug]);

  if (!post) {
    return (
      <div className="reader-missing" role="alert">
        <p className="empty-big">404</p>
        <p>This file has been moved, deleted, or never existed. Check the Journal.</p>
      </div>
    );
  }

  const url = `${SITE_URL}/posts/${post.slug}`;
  const { newer, older } = adjacentPosts(post.slug);
  // The title is already in the header; don't print it twice.
  const body = post.body.replace(/^\s*#\s+([^\r\n]+)\r?\n+/, (heading, title: string) =>
    title.replace(/\*/g, "").trim() === post.title ? "" : heading
  );
  const spotify = post.spotify ? spotifyEmbedUrl(post.spotify) : undefined;
  const video = post.embed ? youtubeEmbedUrl(post.embed) : undefined;
  const isCritique = post.type === "review" || post.type === "media";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const jsonLd = isCritique
    ? {
        "@context": "https://schema.org",
        "@type": "Review",
        name: post.title,
        datePublished: post.date,
        author: { "@type": "Person", name: post.author },
        itemReviewed: {
          "@type": post.medium && ["film", "movie"].includes(post.medium) ? "Movie" : "CreativeWork",
          name: post.work ?? post.title,
          ...(post.artist ? { author: { "@type": "Person", name: post.artist } } : {}),
        },
        ...(post.rating !== undefined
          ? { reviewRating: { "@type": "Rating", ratingValue: post.rating, bestRating: 10, worstRating: 0 } }
          : {}),
        url,
      }
    : {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        author: { "@type": "Person", name: post.author },
        keywords: post.tags.join(", "),
        mainEntityOfPage: url,
        url,
      };

  return (
    <div
      className="reader"
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget;
        const max = el.scrollHeight - el.clientHeight;
        setProgress(max > 0 ? el.scrollTop / max : 1);
      }}
    >
      <Helmet>
        <meta name="description" content={post.description} />
        <meta name="author" content={post.author} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={post.description} />
        <meta property="og:url" content={url} />
        <meta property="og:site_name" content={SITE_TITLE} />
        <meta property="article:published_time" content={post.date} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={post.title} />
        <meta name="twitter:description" content={post.description} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <div className="reader-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      <article className="reader-inner">
        {isCritique ? (
          <header className="review-head">
            <Cover post={post} className="review-cover" />
            <div className="review-meta">
              <p className="reader-kicker">
                <span className={`type-chip type-${post.type}`}>{TYPE_LABEL[post.type]}</span>
                {post.medium && <span>{post.medium}</span>}
                {post.year && <span>{post.year}</span>}
              </p>
              {post.work && (
                <p className="review-work">
                  {post.work}
                  {post.artist && <span> / {post.artist}</span>}
                </p>
              )}
              <h1 className="reader-title">{post.title}</h1>
              {post.rating !== undefined && <Score rating={post.rating} />}
            </div>
          </header>
        ) : (
          <header className="reader-head">
            <p className="reader-kicker">
              <span className={`type-chip type-${post.type}`}>{TYPE_LABEL[post.type]}</span>
              {post.tags.map((t) => (
                <span key={t}>#{t}</span>
              ))}
            </p>
            <h1 className="reader-title">{post.title}</h1>
            {post.description && <p className="reader-dek">{post.description}</p>}
          </header>
        )}

        <p className="reader-byline">
          <time dateTime={post.date}>{formatDate(post.date, "long")}</time>
          <span>{post.readingMinutes} min read</span>
          <button type="button" className="inline-link" onClick={copyLink}>
            <Link2 size={13} aria-hidden="true" /> {copied ? "copied!" : "copy link"}
          </button>
          {onEdit && (
            <button type="button" className="inline-link" onClick={onEdit}>
              <PenLine size={13} aria-hidden="true" /> edit
            </button>
          )}
        </p>

        {video && (
          <div className="reader-video">
            {playing ? (
              <iframe
                src={video}
                title={`Video: ${post.work ?? post.title}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button type="button" className="reader-video-poster" onClick={() => setPlaying(true)}>
                <Cover post={post} />
                <span className="play-badge">
                  <Play size={18} fill="currentColor" aria-hidden="true" /> Play
                </span>
              </button>
            )}
          </div>
        )}

        {post.standouts.length > 0 && (
          <aside className="standouts">
            <p>Standouts</p>
            <ol>
              {post.standouts.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </aside>
        )}

        <div className="prose">
          <Markdown>{body}</Markdown>
        </div>

        {spotify && (
          <iframe
            className="reader-spotify"
            src={spotify}
            title={`Listen to ${post.work ?? post.title} on Spotify`}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        )}

        <footer className="reader-foot">
          {older ? (
            <button type="button" onClick={() => onOpenPost(older.slug)}>
              <small>← older</small>
              {older.title}
            </button>
          ) : (
            <span />
          )}
          {newer && (
            <button type="button" className="is-next" onClick={() => onOpenPost(newer.slug)}>
              <small>newer →</small>
              {newer.title}
            </button>
          )}
        </footer>
      </article>
    </div>
  );
}
