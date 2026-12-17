import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { APPS, desktopIcons, routeToApp, type AppId } from "./apps";
import Window, { type Rect } from "./Window";
import Taskbar from "./Taskbar";
import BootScreen from "./BootScreen";
import Gopher from "./Gopher";
import { WALLPAPERS, type Wallpaper } from "./wallpapers";
import { play } from "../lib/sfx";
import { getPost } from "../lib/posts";
import { useIsWriter } from "../lib/github";
import { SITE_DESCRIPTION, SITE_TITLE } from "../content/site";
import Readme from "./apps/Readme";
import Journal from "./apps/Journal";
import Reader from "./apps/Reader";
import ListeningRoom from "./apps/ListeningRoom";
import TV from "./apps/TV";
import About from "./apps/About";
import TerminalApp from "./apps/Terminal";
import Trash from "./apps/Trash";
import Write from "./apps/Write";


interface WinState {
  id: AppId;
  rect: Rect;
  z: number;
  minimized: boolean;
  maximized: boolean;
}

const TASKBAR = 44;

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

function initialRect(id: AppId, stagger: number): Rect {
  const vw = window.innerWidth;
  const vh = window.innerHeight - TASKBAR;
  const [pw, ph] = APPS[id].size;
  const w = Math.min(pw, vw - 140);
  const h = Math.min(ph, vh - 32);
  const [fx, fy] = APPS[id].pos;
  // Desktop icons live in the left column; keep windows clear of them.
  const left = 120;
  const x = Math.round(left + (vw - left - w) * fx) + stagger * 24;
  const y = Math.round(16 + (vh - 16 - h) * fy) + stagger * 24;
  return { x: Math.max(8, Math.min(x, vw - w - 8)), y: Math.max(8, Math.min(y, vh - h - 8)), w, h };
}

const readStored = <T extends string>(key: string, options: readonly T[], fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return options.includes(v as T) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
};

export default function Desktop() {
  const location = useLocation();
  const navigate = useNavigate();
  const compact = useMediaQuery("(max-width: 760px)");

  const [wins, setWins] = useState<WinState[]>([]);
  const [readerSlug, setReaderSlug] = useState<string | null>(null);
  const [editRequest, setEditRequest] = useState<{ slug: string; n: number } | null>(null);
  const isWriter = useIsWriter();
  const icons = desktopIcons(isWriter);
  const [wallpaper, setWallpaperState] = useState<Wallpaper>(() => readStored("tos:wall", WALLPAPERS, "ink"));
  const [booted, setBooted] = useState(() => {
    try {
      return sessionStorage.getItem("tos:booted") === "1";
    } catch {
      return true;
    }
  });
  const [shutDown, setShutDown] = useState(false);
  const zTop = useRef(10);
  const initialised = useRef(false);

  const setWallpaper = (w: Wallpaper) => {
    setWallpaperState(w);
    try {
      localStorage.setItem("tos:wall", w);
    } catch {
      /* ignore */
    }
  };

  /** Opens (or raises) a window without touching the URL. */
  const ensureOpen = useCallback((id: AppId, slug?: string) => {
    if (slug) setReaderSlug(slug);
    const z = ++zTop.current;
    setWins((prev) => {
      const existing = prev.find((w) => w.id === id);
      if (existing) return prev.map((w) => (w.id === id ? { ...w, z, minimized: false } : w));
      return [...prev, { id, rect: initialRect(id, prev.length % 4), z, minimized: false, maximized: false }];
    });
  }, []);

  /** Opens a window and puts its address in the URL bar. */
  const open = useCallback(
    (id: AppId, slug?: string) => {
      play("open");
      ensureOpen(id, slug);
      const route = id === "reader" && slug ? `/posts/${slug}` : APPS[id].route;
      if (route !== location.pathname) navigate(route);
    },
    [ensureOpen, location.pathname, navigate]
  );
  const openPost = useCallback((slug: string) => open("reader", slug), [open]);
  const editPost = useCallback(
    (slug: string) => {
      setEditRequest((r) => ({ slug, n: (r?.n ?? 0) + 1 }));
      open("write");
    },
    [open]
  );

  // The URL decides which window is in front: deep links, back/forward.
  useEffect(() => {
    const target = routeToApp(location.pathname);
    if (target) ensureOpen(target.app, target.slug);
    else if (!initialised.current) {
      ensureOpen("tv");
      ensureOpen("readme");
    }
    initialised.current = true;
  }, [location.pathname, ensureOpen]);

  const visible = wins.filter((w) => !w.minimized);
  const top = visible.reduce<WinState | undefined>((a, w) => (!a || w.z > a.z ? w : a), undefined);

  const routeAfter = (remaining: WinState[]) => {
    const next = remaining.filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
    if (!next) return "/";
    return next.id === "reader" && readerSlug ? `/posts/${readerSlug}` : APPS[next.id].route;
  };

  const close = (id: AppId) => {
    play("close");
    const remaining = wins.filter((w) => w.id !== id);
    setWins(remaining);
    if (id === "reader") setReaderSlug(null);
    navigate(routeAfter(remaining));
  };

  const minimise = (id: AppId) => {
    play("click");
    const remaining = wins.map((w) => (w.id === id ? { ...w, minimized: true } : w));
    setWins(remaining);
    navigate(routeAfter(remaining));
  };

  const focus = (id: AppId) => {
    if (top?.id === id) return;
    const z = ++zTop.current;
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, z } : w)));
    const route = id === "reader" && readerSlug ? `/posts/${readerSlug}` : APPS[id].route;
    if (route !== location.pathname) navigate(route);
  };

  const patch = (id: AppId, change: Partial<WinState>) =>
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, ...change } : w)));

  const taskbarToggle = (id: AppId) => {
    const w = wins.find((x) => x.id === id);
    if (!w) return;
    if (w.minimized) open(id, id === "reader" ? readerSlug ?? undefined : undefined);
    else if (top?.id === id) minimise(id);
    else focus(id);
  };

  // Esc closes whatever is in front, but not while typing in a form field:
  // that would slam Notepad shut mid-sentence. The terminal keeps Esc-to-close.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !top || !booted || shutDown) return;
      const t = e.target as HTMLElement | null;
      const typing = t?.closest("textarea, select, [contenteditable]") || (t?.tagName === "INPUT" && t.id !== "term-in");
      if (typing) return;
      close(top.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const post = readerSlug ? getPost(readerSlug) : undefined;
  const pageTitle = useMemo(() => {
    if (!top || top.id === "readme" || top.id === "tv") return `${SITE_TITLE}: blogs, reviews & everything else`;
    if (top.id === "reader") return `${post?.title ?? "Not found"} | ${SITE_TITLE}`;
    return `${APPS[top.id].title} | ${SITE_TITLE}`;
  }, [top, post]);

  const finishBoot = useCallback(() => {
    try {
      sessionStorage.setItem("tos:booted", "1");
    } catch {
      /* ignore */
    }
    setBooted(true);
  }, []);

  const content = (id: AppId) => {
    switch (id) {
      case "readme":
        return <Readme onOpen={open} onOpenPost={openPost} />;
      case "journal":
        return <Journal onOpenPost={openPost} />;
      case "reader":
        return readerSlug ? (
          <Reader slug={readerSlug} onOpenPost={openPost} onEdit={isWriter ? () => editPost(readerSlug) : undefined} />
        ) : null;
      case "listening":
        return <ListeningRoom onOpenPost={openPost} />;
      case "tv":
        return <TV onOpenPost={openPost} />;
      case "about":
        return <About />;
      case "terminal":
        return (
          <TerminalApp
            onOpen={open}
            onOpenPost={openPost}
            onClose={() => close("terminal")}
            onWallpaper={setWallpaper}
            onShutdown={() => setShutDown(true)}
          />
        );
      case "trash":
        return <Trash />;
      case "write":
        return <Write editRequest={editRequest} onOpenPost={openPost} />;
    }
  };

  return (
    <>
      <Helmet>
        <html lang="en" />
        <title>{pageTitle}</title>
        <meta name="description" content={SITE_DESCRIPTION} />
      </Helmet>

      <div className={`desktop wall-${wallpaper}`}>
        <div className="wall-mark" aria-hidden="true">
          <span>TRIUMPH'S</span>
          <span>CORNER</span>
        </div>
        <p className="wall-sub" aria-hidden="true">
          ◆ blogs · reviews · screens · side quests ◆
        </p>

        <nav className="icons" aria-label="Desktop">
          {icons.map((id) => {
            const { icon: Icon, label } = APPS[id];
            return (
              <button key={id} type="button" className="icon" onClick={() => open(id)}>
                <span className={`icon-tile icon-${id}`}>
                  <Icon size={26} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="icon-label">{label}</span>
              </button>
            );
          })}
          <a className="icon" href="/rss.xml">
            <span className="icon-tile icon-rss" aria-hidden="true">
              RSS
            </span>
            <span className="icon-label">Feed</span>
          </a>
        </nav>

        {wins.map((w) => {
          if (w.minimized) return null;
          const app = APPS[w.id];
          const title = w.id === "reader" ? `${post?.title ?? "Not found"}.md` : app.title;
          return (
            <Window
              key={w.id}
              title={title}
              icon={app.icon}
              rect={w.rect}
              z={w.z}
              focused={top?.id === w.id}
              maximized={w.maximized}
              compact={compact}
              className={`app-${w.id}`}
              onFocus={() => focus(w.id)}
              onClose={() => close(w.id)}
              onMinimize={() => minimise(w.id)}
              onToggleMaximize={() => patch(w.id, { maximized: !w.maximized })}
              onRect={(rect) => patch(w.id, { rect })}
            >
              {content(w.id)}
            </Window>
          );
        })}

        <Gopher />
      </div>

      <Taskbar
        windows={wins.map((w) => ({
          id: w.id,
          title: w.id === "reader" ? post?.title ?? "Reader" : APPS[w.id].title,
          active: top?.id === w.id,
          minimized: w.minimized,
        }))}
        onToggle={taskbarToggle}
        apps={icons}
        onOpen={open}
        wallpaper={wallpaper}
        onWallpaper={setWallpaper}
        onShutdown={() => {
          play("close");
          setShutDown(true);
        }}
      />

      {!booted && <BootScreen onDone={finishBoot} />}
      {shutDown && (
        <button
          type="button"
          className="shutdown"
          onClick={() => {
            setShutDown(false);
            setBooted(false);
          }}
        >
          <span>It's now safe to close this tab.</span>
          <small>(or click anywhere to boot back up)</small>
        </button>
      )}
    </>
  );
}
