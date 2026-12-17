import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Bold,
  FilePlus2,
  FolderOpen,
  Heading2,
  ImagePlus,
  Italic,
  KeyRound,
  Link2,
  LogOut,
  Quote,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import Markdown from "../../components/Markdown";
import { repo } from "../../content/site";
import { POST_TYPES, TYPE_LABEL } from "../../lib/posts";
import {
  bytesToBase64,
  deleteFile,
  listPosts,
  readFile,
  setToken,
  useIsWriter,
  utf8ToBase64,
  verifyToken,
  writeFile,
} from "../../lib/github";
import { blankEntry, fromMarkdown, isValidSlug, slugify, toMarkdown, type EntryForm } from "../../lib/postFile";
import { play } from "../../lib/sfx";

const AUTOSAVE = "tos:write:autosave";
const MAX_IMAGE = 5 * 1024 * 1024;
const MEDIUMS = ["album", "ep", "single", "mixtape", "film", "show", "anime", "video", "game", "book", "podcast"];

type Status = { kind: "idle" | "busy" | "ok" | "err"; text: string };
type View = "write" | "split" | "preview";

interface Saved {
  form: EntryForm;
  sha?: string;
  originalSlug?: string;
}

const postPath = (slug: string) => `${repo.postsDir}/${slug}.md`;

// ---------- login ----------

function Login() {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  const submit = async () => {
    const t = value.trim();
    if (!t) return;
    setStatus({ kind: "busy", text: "Checking the token with GitHub..." });
    try {
      await verifyToken(t);
      setToken(t);
      play("open");
    } catch (e) {
      play("error");
      setStatus({ kind: "err", text: (e as Error).message });
    }
  };

  return (
    <div className="write-login">
      <KeyRound size={34} aria-hidden="true" />
      <h1>Owner access only</h1>
      <p>
        Notepad.exe publishes straight to <code>{repo.owner}/{repo.name}</code>. Paste a GitHub token to unlock
        it on this browser.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label htmlFor="gh-token" className="sr-only">
          GitHub token
        </label>
        <input
          id="gh-token"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="github_pat_..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="submit" className="btn" disabled={status.kind === "busy"}>
          Unlock
        </button>
      </form>
      {status.text && <p className={`write-msg is-${status.kind}`}>{status.text}</p>}
      <details className="write-help">
        <summary>How do I get a token?</summary>
        <ol>
          <li>
            Open{" "}
            <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">
              GitHub → Fine-grained tokens → Generate new token
            </a>
            .
          </li>
          <li>
            Repository access: <b>Only select repositories</b> → <code>{repo.name}</code>.
          </li>
          <li>
            Permissions → Repository → <b>Contents: Read and write</b>. Nothing else.
          </li>
          <li>Pick an expiry, generate, paste it here.</li>
        </ol>
        <p>The token is kept in this browser only. Use "Lock" in the editor to remove it.</p>
      </details>
    </div>
  );
}

// ---------- editor ----------

function readAutosave(): Saved | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

interface EditorProps {
  editRequest: { slug: string; n: number } | null;
  onOpenPost: (slug: string) => void;
}

function Editor({ editRequest }: EditorProps) {
  const restored = useMemo(readAutosave, []);
  const [form, setForm] = useState<EntryForm>(restored?.form ?? blankEntry());
  const [sha, setSha] = useState<string | undefined>(restored?.sha);
  const [originalSlug, setOriginalSlug] = useState<string | undefined>(restored?.originalSlug);
  const [slugTouched, setSlugTouched] = useState(Boolean(restored?.form.slug));
  const [status, setStatus] = useState<Status>(
    restored ? { kind: "idle", text: "Restored your unsaved work." } : { kind: "idle", text: "" }
  );
  const [view, setView] = useState<View>("split");
  const [remote, setRemote] = useState<string[] | null>(null);
  const [showOpen, setShowOpen] = useState(false);
  /** Images uploaded this session, shown from memory until the site rebuilds. */
  const [localImages, setLocalImages] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const body = useRef<HTMLTextAreaElement>(null);
  const busy = status.kind === "busy";

  // Autosave everything typed, so a closed tab doesn't lose a post.
  const pending = useRef<Saved | null>(null);
  const flush = () => {
    if (!pending.current) return;
    try {
      localStorage.setItem(AUTOSAVE, JSON.stringify(pending.current));
    } catch {
      /* storage full */
    }
    pending.current = null;
  };
  useEffect(() => {
    if (!dirty) {
      pending.current = null;
      return;
    }
    pending.current = { form, sha, originalSlug };
    const t = setTimeout(flush, 400);
    return () => clearTimeout(t);
  }, [form, sha, originalSlug, dirty]);
  // Closing the window before the debounce fires would otherwise drop the last edits.
  useEffect(() => flush, []);

  const clearAutosave = () => {
    pending.current = null;
    try {
      localStorage.removeItem(AUTOSAVE);
    } catch {
      /* ignore */
    }
  };

  const set = <K extends keyof EntryForm>(key: K, value: EntryForm[K]) => {
    setDirty(true);
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "title" && !slugTouched && !originalSlug) next.slug = slugify(String(value));
      return next;
    });
  };

  const confirmDiscard = () => !dirty || window.confirm("Discard the changes you haven't published?");

  const load = async (slug: string) => {
    setStatus({ kind: "busy", text: `Opening ${slug}...` });
    setShowOpen(false);
    try {
      const file = await readFile(postPath(slug));
      if (!file) throw new Error(`${slug}.md isn't on ${repo.branch}. It may not be pushed yet.`);
      setForm(fromMarkdown(slug, file.text));
      setSha(file.sha);
      setOriginalSlug(slug);
      setSlugTouched(true);
      setDirty(false);
      clearAutosave();
      setStatus({ kind: "idle", text: `Editing ${slug}.md` });
    } catch (e) {
      setStatus({ kind: "err", text: (e as Error).message });
    }
  };

  // "Edit" from the reader, or /write opened for a specific post.
  const lastRequest = useRef(0);
  useEffect(() => {
    if (!editRequest || editRequest.n === lastRequest.current) return;
    lastRequest.current = editRequest.n;
    if (editRequest.slug === originalSlug && !dirty) return;
    if (confirmDiscard()) void load(editRequest.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRequest]);

  const newEntry = () => {
    if (!confirmDiscard()) return;
    setForm(blankEntry());
    setSha(undefined);
    setOriginalSlug(undefined);
    setSlugTouched(false);
    setDirty(false);
    clearAutosave();
    setStatus({ kind: "idle", text: "New entry." });
  };

  const openList = async () => {
    setShowOpen((s) => !s);
    if (remote) return;
    try {
      setRemote(await listPosts());
    } catch (e) {
      setShowOpen(false);
      setStatus({ kind: "err", text: (e as Error).message });
    }
  };

  const publish = async () => {
    const slug = form.slug.trim();
    if (!form.title.trim()) return setStatus({ kind: "err", text: "Give it a title first." });
    if (!isValidSlug(slug)) return setStatus({ kind: "err", text: "The file name can only use a-z, 0-9, _ and -." });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return setStatus({ kind: "err", text: "The date needs to be YYYY-MM-DD." });
    if (!form.body.trim()) return setStatus({ kind: "err", text: "The post is empty." });

    const renaming = originalSlug !== undefined && originalSlug !== slug;
    setStatus({ kind: "busy", text: "Publishing to GitHub..." });
    try {
      const targetSha = renaming ? undefined : sha;
      if (!targetSha) {
        const existing = await readFile(postPath(slug));
        if (existing) throw new Error(`${slug}.md already exists. Pick another file name or open that post.`);
      }
      const verb = targetSha ? "update" : "add";
      const newSha = await writeFile(
        postPath(slug),
        utf8ToBase64(toMarkdown({ ...form, slug })),
        `${form.draft ? "draft" : "post"}: ${verb} "${form.title.trim()}" (via Notepad.exe)`,
        targetSha
      );
      if (renaming && sha) await deleteFile(postPath(originalSlug), sha, `post: rename ${originalSlug} -> ${slug} (via Notepad.exe)`);

      setSha(newSha);
      setOriginalSlug(slug);
      setSlugTouched(true);
      setDirty(false);
      setRemote(null);
      clearAutosave();
      play("open");
      setStatus({
        kind: "ok",
        text: form.draft
          ? `Saved ${slug}.md as a draft. It stays hidden on the live site.`
          : `Published ${slug}.md. It goes live at /posts/${slug} once the site rebuilds (about a minute).`,
      });
    } catch (e) {
      play("error");
      setStatus({ kind: "err", text: (e as Error).message });
    }
  };

  const remove = async () => {
    if (!originalSlug || !sha) return;
    if (!window.confirm(`Delete ${originalSlug}.md from the site? This makes a commit you can revert on GitHub.`)) return;
    setStatus({ kind: "busy", text: "Deleting..." });
    try {
      await deleteFile(postPath(originalSlug), sha, `post: delete ${originalSlug} (via Notepad.exe)`);
      setForm(blankEntry());
      setSha(undefined);
      setOriginalSlug(undefined);
      setSlugTouched(false);
      setDirty(false);
      setRemote(null);
      clearAutosave();
      play("close");
      setStatus({ kind: "ok", text: `Deleted ${originalSlug}.md. It disappears after the next rebuild.` });
    } catch (e) {
      play("error");
      setStatus({ kind: "err", text: (e as Error).message });
    }
  };

  /** Commits an image to public/media and returns its site path. */
  const uploadImage = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith("image/")) {
      setStatus({ kind: "err", text: "That isn't an image." });
      return null;
    }
    if (file.size > MAX_IMAGE) {
      setStatus({ kind: "err", text: "Images need to be under 5 MB. Try compressing it first." });
      return null;
    }
    const ext = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "image";
    const name = `${form.slug || "entry"}-${base}-${Date.now().toString(36)}.${ext}`;
    const repoPath = `${repo.mediaDir}/${name}`;
    const sitePath = `/${repo.mediaDir.replace(/^public\//, "")}/${name}`;
    setStatus({ kind: "busy", text: `Uploading ${file.name}...` });
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      await writeFile(repoPath, bytesToBase64(bytes), `media: add ${name} (via Notepad.exe)`);
      setLocalImages((m) => ({ ...m, [sitePath]: URL.createObjectURL(file) }));
      setStatus({ kind: "ok", text: `Uploaded ${name}.` });
      return sitePath;
    } catch (e) {
      play("error");
      setStatus({ kind: "err", text: (e as Error).message });
      return null;
    }
  };

  const insert = (before: string, after = "", placeholder = "") => {
    const el = body.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selected = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  };

  const onBodyImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const path = await uploadImage(file);
    if (path) insert(`![`, `](${path})`, "describe the image");
  };

  const onCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const path = await uploadImage(file);
    if (path) set("cover", path);
  };

  const withLocalImages = (md: string) =>
    Object.entries(localImages).reduce((acc, [path, url]) => acc.split(path).join(url), md);

  const critique = form.type === "review" || form.type === "media";
  const field = (key: keyof EntryForm, label: string, props: Record<string, unknown> = {}) => (
    <label className="wf">
      <span>{label}</span>
      <input value={String(form[key])} onChange={(e) => set(key, e.target.value as never)} {...props} />
    </label>
  );

  return (
    <div className="write">
      <div className="write-bar">
        <button type="button" onClick={newEntry} disabled={busy}>
          <FilePlus2 size={15} aria-hidden="true" /> New
        </button>
        <div className="write-open">
          <button type="button" onClick={() => void openList()} disabled={busy} aria-expanded={showOpen}>
            <FolderOpen size={15} aria-hidden="true" /> Open
          </button>
          {showOpen && (
            <ul className="write-open-list">
              {remote === null ? (
                <li className="write-open-empty">Loading from GitHub...</li>
              ) : remote.length ? (
                remote.map((slug) => (
                  <li key={slug}>
                    <button type="button" onClick={() => confirmDiscard() && void load(slug)}>
                      {slug}.md
                    </button>
                  </li>
                ))
              ) : (
                <li className="write-open-empty">No posts yet.</li>
              )}
            </ul>
          )}
        </div>
        <span className="write-sep" />
        <div className="seg" role="group" aria-label="Editor view">
          {(["write", "split", "preview"] as View[]).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
              {v}
            </button>
          ))}
        </div>
        <span className="write-spacer" />
        {originalSlug && (
          <button type="button" className="write-danger" onClick={() => void remove()} disabled={busy}>
            <Trash2 size={15} aria-hidden="true" /> Delete
          </button>
        )}
        <button type="button" className="write-publish" onClick={() => void publish()} disabled={busy}>
          {busy ? <RefreshCw size={15} className="spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
          {form.draft ? "Save draft" : originalSlug ? "Update" : "Publish"}
        </button>
      </div>

      <div className="write-main">
        <aside className="write-meta">
          <label className="wf">
            <span>Type</span>
            <select value={form.type} onChange={(e) => set("type", e.target.value as EntryForm["type"])}>
              {POST_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </label>
          {field("title", "Title", { placeholder: "Something worth reading" })}
          <label className="wf">
            <span>File name</span>
            <input
              value={form.slug}
              placeholder="auto_from_title"
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "_"));
              }}
            />
            <small>/posts/{form.slug || "..."}</small>
          </label>
          {field("date", "Date", { type: "date" })}
          <label className="wf">
            <span>One-liner</span>
            <textarea
              rows={2}
              value={form.description}
              placeholder="Shows in the list, link previews and RSS"
              onChange={(e) => set("description", e.target.value)}
            />
          </label>
          {field("tags", "Tags", { placeholder: "music, design, rant" })}

          {critique && (
            <fieldset className="write-critique">
              <legend>{form.type === "review" ? "The review" : "On screen"}</legend>
              {field("work", form.type === "review" ? "Album / track" : "Title of the thing", { placeholder: "e.g. the album name" })}
              {field("artist", form.type === "review" ? "Artist" : "Creator", { placeholder: "who made it" })}
              <div className="wf-row">
                <label className="wf">
                  <span>Medium</span>
                  <input list="mediums" value={form.medium} onChange={(e) => set("medium", e.target.value)} />
                  <datalist id="mediums">
                    {MEDIUMS.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </label>
                {field("year", "Year", { inputMode: "numeric", placeholder: "2026" })}
              </div>
              <label className="wf">
                <span>
                  Rating <b>{form.rating ? `${form.rating}/10` : "none"}</b>
                </span>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={form.rating || 0}
                  onChange={(e) => set("rating", e.target.value)}
                />
                {form.rating && (
                  <button type="button" className="inline-link" onClick={() => set("rating", "")}>
                    no score
                  </button>
                )}
              </label>
              <label className="wf">
                <span>Standouts (one per line)</span>
                <textarea rows={3} value={form.standouts} onChange={(e) => set("standouts", e.target.value)} />
              </label>
              {field("spotify", "Spotify link", { placeholder: "https://open.spotify.com/album/..." })}
              {field("embed", "YouTube link", { placeholder: "https://youtube.com/watch?v=..." })}
            </fieldset>
          )}

          <div className="wf">
            <span>Cover</span>
            {form.cover && (
              <img className="write-cover" src={localImages[form.cover] ?? form.cover} alt="" />
            )}
            <div className="wf-row">
              <label className="btn btn-sm">
                <ImagePlus size={14} aria-hidden="true" /> {form.cover ? "Replace" : "Upload"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onCover(e)} disabled={busy} />
              </label>
              {form.cover && (
                <button type="button" className="inline-link" onClick={() => set("cover", "")}>
                  remove
                </button>
              )}
            </div>
          </div>

          <label className="wf wf-check">
            <input type="checkbox" checked={form.draft} onChange={(e) => set("draft", e.target.checked)} />
            <span>Draft (hidden on the live site)</span>
          </label>
        </aside>

        <div className={`write-doc view-${view}`}>
          {view !== "preview" && (
            <div className="write-edit">
              <div className="write-fmt" role="toolbar" aria-label="Formatting">
                <button type="button" aria-label="Bold" onClick={() => insert("**", "**", "bold")}>
                  <Bold size={15} />
                </button>
                <button type="button" aria-label="Italic" onClick={() => insert("_", "_", "italic")}>
                  <Italic size={15} />
                </button>
                <button type="button" aria-label="Heading" onClick={() => insert("\n## ", "\n", "Heading")}>
                  <Heading2 size={15} />
                </button>
                <button type="button" aria-label="Quote" onClick={() => insert("\n> ", "\n", "quote")}>
                  <Quote size={15} />
                </button>
                <button type="button" aria-label="Link" onClick={() => insert("[", "](https://)", "link text")}>
                  <Link2 size={15} />
                </button>
                <label aria-label="Insert image" title="Insert image">
                  <ImagePlus size={15} />
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onBodyImage(e)} disabled={busy} />
                </label>
                <span className="write-count">{form.body.trim() ? form.body.trim().split(/\s+/).length : 0} words</span>
              </div>
              <textarea
                ref={body}
                className="write-body"
                value={form.body}
                spellCheck
                placeholder={"Start writing. Markdown works:\n\n## A heading\n\nSome **bold** words, a [link](https://...), > a quote."}
                onChange={(e) => set("body", e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                    e.preventDefault();
                    void publish();
                  }
                }}
              />
            </div>
          )}
          {view !== "write" && (
            <div className="write-preview">
              <p className="write-preview-label">preview</p>
              <h1 className="reader-title">{form.title || "Untitled"}</h1>
              {form.description && <p className="reader-dek">{form.description}</p>}
              <div className="prose">
                <Markdown>{withLocalImages(form.body) || "_Nothing yet._"}</Markdown>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={`statusbar write-status is-${status.kind}`} role="status">
        <span>{status.text || (originalSlug ? `Editing ${originalSlug}.md` : "New entry")}</span>
        <span>
          {repo.owner}/{repo.name}@{repo.branch}
          {dirty && " · unsaved"}
          <button
            type="button"
            className="write-lock"
            onClick={() => {
              if (window.confirm("Remove the GitHub token from this browser?")) setToken(null);
            }}
          >
            <LogOut size={12} aria-hidden="true" /> Lock
          </button>
        </span>
      </div>
    </div>
  );
}

export default function Write(props: EditorProps) {
  const isWriter = useIsWriter();
  return isWriter ? <Editor {...props} /> : <Login />;
}
