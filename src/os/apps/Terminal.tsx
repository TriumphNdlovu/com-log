import { useEffect, useRef, useState, type ReactNode } from "react";
import { APPS, type AppId } from "../apps";
import { WALLPAPERS, type Wallpaper } from "../wallpapers";
import { allTags, posts, searchPosts, TYPE_LABEL } from "../../lib/posts";
import { me, nowPlaying } from "../../content/site";

interface Props {
  onOpen: (id: AppId) => void;
  onOpenPost: (slug: string) => void;
  onClose: () => void;
  onWallpaper: (w: Wallpaper) => void;
  onShutdown: () => void;
}

interface Line {
  id: number;
  input?: string;
  out?: ReactNode;
  err?: boolean;
}

const APP_ALIASES: Record<string, AppId> = {
  journal: "journal",
  blog: "journal",
  music: "listening",
  listening: "listening",
  tv: "tv",
  about: "about",
  me: "about",
  trash: "trash",
  readme: "readme",
  write: "write",
  notepad: "write",
};

const HELP = `commands:
  ls [type]        list entries (blog | review | media | note)
  open <slug|app>  open an entry, or an app (journal, music, tv, me, trash)
  find <words>     search everything
  tags             every tag on the desk
  random           surprise me
  now              what's playing
  whoami           who runs this place
  neofetch         system info
  write            open the editor (owner only)
  wall <name>      change wallpaper (${WALLPAPERS.join(" | ")})
  clear            clean the screen
  exit             close the terminal`;

let nextId = 0;

export default function Terminal({ onOpen, onOpenPost, onClose, onWallpaper, onShutdown }: Props) {
  const [lines, setLines] = useState<Line[]>([
    { id: nextId++, out: `TRIUMPH_OS shell. Type "help" and press enter.` },
  ]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a Promise from scrollIntoView, and an
  // effect that returns anything but a function crashes React on cleanup.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  const run = (raw: string): Omit<Line, "id" | "input"> | null => {
    const [cmd = "", ...args] = raw.trim().split(/\s+/);
    const rest = args.join(" ");
    const list = (items: typeof posts) =>
      items.length ? items.map((p) => `${TYPE_LABEL[p.type].padEnd(7)} ${p.slug}`).join("\n") : "(nothing here yet)";

    switch (cmd.toLowerCase()) {
      case "":
        return null;
      case "help":
      case "?":
        return { out: HELP };
      case "ls":
      case "dir":
        return { out: list(rest ? posts.filter((p) => p.type === rest.toLowerCase().replace(/s$/, "")) : posts) };
      case "open":
      case "cat": {
        if (!rest) return { out: "usage: open <slug|app>", err: true };
        const slug = rest.replace(/\.md$/, "");
        if (posts.some((p) => p.slug === slug)) {
          onOpenPost(slug);
          return { out: `opening ${slug}...` };
        }
        const app = APP_ALIASES[slug.toLowerCase()];
        if (app) {
          onOpen(app);
          return { out: `launching ${APPS[app].title}...` };
        }
        return { out: `open: '${rest}' not found. try "ls".`, err: true };
      }
      case "find":
      case "grep":
        if (!rest) return { out: "usage: find <words>", err: true };
        return { out: list(searchPosts(rest)) };
      case "tags":
        return { out: allTags.map((t) => `#${t.tag} (${t.count})`).join("  ") || "no tags yet" };
      case "random": {
        const p = posts[Math.floor(Math.random() * posts.length)];
        if (!p) return { out: "nothing to pick from", err: true };
        onOpenPost(p.slug);
        return { out: `rolling the dice... ${p.slug}` };
      }
      case "now":
        return {
          out: nowPlaying.track
            ? `♪ ${nowPlaying.track}${nowPlaying.artist ? ` by ${nowPlaying.artist}` : ""}`
            : "headphones on, track classified.",
        };
      case "whoami":
        return { out: `${me.name}\n${me.role}, ${me.based}\n\n${me.bio[0]}` };
      case "neofetch":
        return {
          out: `  #########   ${me.handle}@triumph-os
  #########   -------------------
     ###      OS      TRIUMPH_OS 26.12
     ###      Shell   tsh (totally a shell)
     ###      Entries ${posts.length}
     ###      Tags    ${allTags.length}
     ###      Uptime  since the first coffee
              Fuel    ${me.facts[0]?.[1] ?? "coffee"}`,
        };
      case "wall":
      case "wallpaper":
        if (!(WALLPAPERS as readonly string[]).includes(rest)) return { out: `wall: pick one of ${WALLPAPERS.join(", ")}`, err: true };
        onWallpaper(rest as Wallpaper);
        return { out: `wallpaper set to ${rest}` };
      case "echo":
        return { out: rest };
      case "date":
        return { out: new Date().toLocaleString("en-GB", { timeZone: me.timezone }) + " SAST" };
      case "history":
        return { out: history.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`).join("\n") || "(empty)" };
      case "sudo":
        return { out: `${me.handle} is not in the sudoers file. This incident will be reported.`, err: true };
      case "coffee":
        return { out: "   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----'\nbrewing... ☕ productivity +10" };
      case "rm":
        return { out: "rm: nice try. use the Recycle Bin like a civilised person.", err: true };
      case "write":
      case "login":
      case "notepad":
        onOpen("write");
        return { out: "opening Notepad.exe..." };
      case "shutdown":
        onShutdown();
        return { out: "goodbye." };
      case "exit":
        onClose();
        return null;
      case "clear":
      case "cls":
        setLines([]);
        return null;
      default:
        return { out: `${cmd}: command not found. try "help".`, err: true };
    }
  };

  const submit = () => {
    const raw = value;
    setValue("");
    setCursor(-1);
    if (raw.trim()) setHistory((h) => [...h, raw]);
    const result = run(raw);
    if (["clear", "cls", "exit"].includes(raw.trim().toLowerCase())) return;
    setLines((prev) => [...prev, { id: nextId++, input: raw, ...(result ?? {}) }]);
  };

  return (
    <div className="term" onClick={() => input.current?.focus()}>
      {lines.map((l) => (
        <div key={l.id} className="term-line">
          {l.input !== undefined && (
            <div>
              <span className="term-prompt">triumph@corner:~$</span> {l.input}
            </div>
          )}
          {l.out !== undefined && <pre className={l.err ? "term-err" : ""}>{l.out}</pre>}
        </div>
      ))}
      <form
        className="term-input"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="term-in" className="term-prompt">
          triumph@corner:~$
        </label>
        <input
          id="term-in"
          ref={input}
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && history.length) {
              e.preventDefault();
              const i = cursor === -1 ? history.length - 1 : Math.max(0, cursor - 1);
              setCursor(i);
              setValue(history[i]);
            } else if (e.key === "ArrowDown" && cursor !== -1) {
              e.preventDefault();
              const i = cursor + 1;
              setCursor(i >= history.length ? -1 : i);
              setValue(i >= history.length ? "" : history[i]);
            }
          }}
        />
      </form>
      <div ref={end} />
    </div>
  );
}
