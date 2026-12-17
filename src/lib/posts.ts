import frontMatter from "front-matter";

/**
 * Every entry is a markdown file in src/posts, read once at build time.
 * The frontmatter decides where it shows up on the desktop:
 *
 *   type: blog    -> Journal (the default)
 *   type: review  -> Listening Room (music) and the TV
 *   type: media   -> the TV (films, shows, videos, games, books...)
 *   type: note    -> Journal, as a short thought
 *
 * `draft: true` keeps an entry visible in `npm run dev` only.
 */
const postFiles = import.meta.glob("../posts/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

export const POST_TYPES = ["blog", "review", "media", "note"] as const;
export type PostType = (typeof POST_TYPES)[number];

export const TYPE_LABEL: Record<PostType, string> = {
  blog: "Blog",
  review: "Review",
  media: "Media",
  note: "Note",
};

export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  description: string;
  author: string;
  tags: string[];
  readingMinutes: number;
  type: PostType;
  draft: boolean;
  /** Image path for covers, e.g. /covers/album.jpg (put files in public/). */
  cover?: string;
  /** Reviews and media: who made the thing. */
  artist?: string;
  /** Reviews and media: the name of the thing (album, film, game...). */
  work?: string;
  /** album, ep, single, mixtape, film, show, video, game, book... */
  medium?: string;
  year?: string;
  /** Out of 10. Decimals are fine. */
  rating?: number;
  standouts: string[];
  /** An open.spotify.com link, embedded as a player. */
  spotify?: string;
  /** A YouTube link, played on the TV and in the reader. */
  embed?: string;
}

export interface Post extends PostMeta {
  body: string;
}

interface PostAttributes {
  title?: string;
  date?: string | Date;
  description?: string;
  author?: string;
  tags?: string[] | string;
  type?: string;
  draft?: boolean;
  cover?: string;
  artist?: string;
  work?: string;
  medium?: string;
  year?: string | number;
  rating?: number | string;
  standouts?: string[] | string;
  spotify?: string;
  embed?: string;
}

const toList = (raw: string[] | string | undefined): string[] => {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(",");
  return list.map((t) => String(t).trim()).filter(Boolean);
};

const normaliseTags = (raw: PostAttributes["tags"]) => [...new Set(toList(raw).map((t) => t.toLowerCase()))];

const toType = (raw: string | undefined): PostType =>
  (POST_TYPES as readonly string[]).includes(raw ?? "") ? (raw as PostType) : "blog";

const toRating = (raw: PostAttributes["rating"]): number | undefined => {
  const n = typeof raw === "number" ? raw : parseFloat(String(raw ?? ""));
  return Number.isFinite(n) ? Math.max(0, Math.min(10, n)) : undefined;
};

/** Strips code fences and markdown punctuation so the count reflects prose. */
export const readingMinutes = (text: string): number => {
  const words = text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~|-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
};

export const allPosts: Post[] = Object.entries(postFiles)
  .map(([path, raw]): Post => {
    const { attributes: a, body } = frontMatter<PostAttributes>(raw);
    // An unquoted YAML date parses to a Date, a quoted one stays a string.
    const date = a.date instanceof Date ? a.date.toISOString().slice(0, 10) : String(a.date ?? "");

    return {
      slug: path.split("/").pop()!.replace(/\.md$/, ""),
      title: a.title ?? "Untitled",
      date,
      description: a.description ?? "",
      author: a.author ?? "Triumph Ndlovu",
      tags: normaliseTags(a.tags),
      readingMinutes: readingMinutes(body),
      type: toType(a.type),
      draft: a.draft === true,
      cover: a.cover,
      artist: a.artist,
      work: a.work,
      medium: a.medium?.toLowerCase(),
      year: a.year === undefined ? undefined : String(a.year),
      rating: toRating(a.rating),
      standouts: toList(a.standouts),
      spotify: a.spotify,
      embed: a.embed,
      body,
    };
  })
  .filter((p) => import.meta.env.DEV || !p.draft)
  // Undated entries sink to the bottom instead of making the sort unstable (NaN).
  .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));

const toMeta = (post: Post): PostMeta => {
  const meta: Partial<Post> = { ...post };
  delete meta.body;
  return meta as PostMeta;
};

export const posts: PostMeta[] = allPosts.map(toMeta);

export const getPost = (slug: string): Post | undefined => allPosts.find((p) => p.slug === slug);

export const postsOfType = (type: PostType) => posts.filter((p) => p.type === type);

export const allTags: { tag: string; count: number }[] = Object.entries(
  posts.reduce<Record<string, number>>((acc, p) => {
    p.tags.forEach((t) => (acc[t] = (acc[t] ?? 0) + 1));
    return acc;
  }, {})
)
  .map(([tag, count]) => ({ tag, count }))
  .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

/** Title, description, tags, artist and body. The corpus is tiny; no index needed. */
export const searchPosts = (query: string): PostMeta[] => {
  const q = query.trim().toLowerCase();
  if (!q) return posts;
  return allPosts
    .filter((p) =>
      [p.title, p.description, p.tags.join(" "), p.artist, p.work, p.body]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    )
    .map(toMeta);
};

/** Previous/next in reverse-chronological order, for reader footers. */
export const adjacentPosts = (slug: string) => {
  const i = posts.findIndex((p) => p.slug === slug);
  return {
    newer: i > 0 ? posts[i - 1] : undefined,
    older: i >= 0 && i < posts.length - 1 ? posts[i + 1] : undefined,
  };
};

export const formatDate = (value: string, style: "short" | "long" = "short") => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Undated";
  // "2025-08-14" parses as UTC midnight; format in UTC too, or visitors west
  // of Greenwich see the day before.
  return d.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
  });
};

/** open.spotify.com/album/ID -> open.spotify.com/embed/album/ID */
export const spotifyEmbedUrl = (url: string): string | undefined => {
  const m = /open\.spotify\.com\/(?:embed\/)?(album|track|playlist|artist|episode|show)\/([A-Za-z0-9]+)/.exec(url);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0` : undefined;
};

/** Any common YouTube URL -> privacy-enhanced embed URL. */
export const youtubeEmbedUrl = (url: string): string | undefined => {
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(url);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` : undefined;
};
