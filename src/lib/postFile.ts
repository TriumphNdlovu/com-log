import frontMatter from "front-matter";
import { POST_TYPES, type PostType } from "./posts";

/** What the editor works with: every field as the form holds it. */
export interface EntryForm {
  slug: string;
  title: string;
  date: string;
  description: string;
  type: PostType;
  tags: string;
  draft: boolean;
  artist: string;
  work: string;
  medium: string;
  year: string;
  rating: string;
  /** One per line. */
  standouts: string;
  spotify: string;
  embed: string;
  cover: string;
  body: string;
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const blankEntry = (): EntryForm => ({
  slug: "",
  title: "",
  date: today(),
  description: "",
  type: "blog",
  tags: "",
  draft: false,
  artist: "",
  work: "",
  medium: "",
  year: "",
  rating: "",
  standouts: "",
  spotify: "",
  embed: "",
  cover: "",
  body: "",
});

/** "My Big Post!" -> "my_big_post", matching the existing file names. */
export const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);

export const isValidSlug = (slug: string) => /^[a-z0-9][a-z0-9_-]*$/.test(slug);

const splitList = (s: string, sep: RegExp) =>
  s
    .split(sep)
    .map((x) => x.trim())
    .filter(Boolean);

/**
 * JSON strings and arrays are valid YAML, so quoting through JSON.stringify
 * keeps colons, quotes and emoji in titles from breaking the frontmatter.
 */
export function toMarkdown(f: EntryForm): string {
  const critique = f.type === "review" || f.type === "media";
  const tags = splitList(f.tags, /,/).map((t) => t.toLowerCase().replace(/^#/, ""));
  const rating = parseFloat(f.rating);
  const lines: string[] = [
    `title: ${JSON.stringify(f.title.trim())}`,
    `date: ${f.date}`,
    `description: ${JSON.stringify(f.description.trim())}`,
    `type: ${f.type}`,
  ];
  if (tags.length) lines.push(`tags: ${JSON.stringify(tags)}`);
  if (f.draft) lines.push("draft: true");
  if (critique) {
    if (f.artist.trim()) lines.push(`artist: ${JSON.stringify(f.artist.trim())}`);
    if (f.work.trim()) lines.push(`work: ${JSON.stringify(f.work.trim())}`);
    if (f.medium.trim()) lines.push(`medium: ${JSON.stringify(f.medium.trim().toLowerCase())}`);
    if (f.year.trim()) lines.push(`year: ${JSON.stringify(f.year.trim())}`);
    if (Number.isFinite(rating)) lines.push(`rating: ${Math.max(0, Math.min(10, rating))}`);
    const standouts = splitList(f.standouts, /\r?\n/);
    if (standouts.length) lines.push(`standouts: ${JSON.stringify(standouts)}`);
    if (f.spotify.trim()) lines.push(`spotify: ${JSON.stringify(f.spotify.trim())}`);
    if (f.embed.trim()) lines.push(`embed: ${JSON.stringify(f.embed.trim())}`);
  }
  if (f.cover.trim()) lines.push(`cover: ${JSON.stringify(f.cover.trim())}`);
  return `---\n${lines.join("\n")}\n---\n\n${f.body.trim()}\n`;
}

interface Attributes {
  [key: string]: unknown;
}

const str = (v: unknown) => (v === undefined || v === null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v));
const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : v ? String(v).split(",").map((x) => x.trim()) : []);

export function fromMarkdown(slug: string, raw: string): EntryForm {
  const { attributes: a, body } = frontMatter<Attributes>(raw);
  const type = (POST_TYPES as readonly string[]).includes(str(a.type)) ? (str(a.type) as PostType) : "blog";
  return {
    ...blankEntry(),
    slug,
    title: str(a.title),
    date: str(a.date).slice(0, 10) || today(),
    description: str(a.description),
    type,
    tags: list(a.tags).join(", "),
    draft: a.draft === true,
    artist: str(a.artist),
    work: str(a.work),
    medium: str(a.medium),
    year: str(a.year),
    rating: str(a.rating),
    standouts: list(a.standouts).join("\n"),
    spotify: str(a.spotify),
    embed: str(a.embed),
    cover: str(a.cover),
    body: body.replace(/^\s+/, ""),
  };
}
