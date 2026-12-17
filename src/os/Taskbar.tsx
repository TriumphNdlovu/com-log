import { useEffect, useRef, useState } from "react";
import { Power, Volume2, VolumeX } from "lucide-react";
import { APPS, type AppId } from "./apps";
import { WALLPAPERS, type Wallpaper } from "./wallpapers";
import { me, nowPlaying } from "../content/site";
import { play, setSoundEnabled, soundEnabled } from "../lib/sfx";
import { posts } from "../lib/posts";

interface TaskbarProps {
  windows: { id: AppId; title: string; active: boolean; minimized: boolean }[];
  onToggle: (id: AppId) => void;
  /** Apps listed in the Start menu. */
  apps: AppId[];
  onOpen: (id: AppId) => void;
  wallpaper: Wallpaper;
  onWallpaper: (w: Wallpaper) => void;
  onShutdown: () => void;
}

const clockTime = () =>
  new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: me.timezone });

function Clock() {
  const [time, setTime] = useState(clockTime);
  useEffect(() => {
    const t = setInterval(() => setTime(clockTime()), 10_000);
    return () => clearInterval(t);
  }, []);
  return (
    <time className="tray-clock" title="Triumph's local time (SAST)">
      {time} <small>SAST</small>
    </time>
  );
}

export default function Taskbar({ windows, onToggle, apps, onOpen, wallpaper, onWallpaper, onShutdown }: TaskbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sound, setSound] = useState(soundEnabled);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const ticker = nowPlaying.track
    ? `♪ now playing: ${nowPlaying.track}${nowPlaying.artist ? ` by ${nowPlaying.artist}` : ""}`
    : `◆ latest: ${posts[0]?.title ?? "nothing yet"}`;

  const launch = (id: AppId) => {
    setMenuOpen(false);
    onOpen(id);
  };

  return (
    <footer className="taskbar">
      <div className="start-wrap" ref={menuRef}>
        <button
          type="button"
          className={`start ${menuOpen ? "is-on" : ""}`}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => {
            play("click");
            setMenuOpen((o) => !o);
          }}
        >
          <span className="start-star" aria-hidden="true">◆</span> Start
        </button>
        {menuOpen && (
          <div className="start-menu" role="menu">
            <div className="start-side" aria-hidden="true">
              TRIUMPH<b>_OS</b>
            </div>
            <div className="start-items">
              {apps.map((id) => {
                const { icon: Icon, title } = APPS[id];
                return (
                  <button key={id} type="button" role="menuitem" onClick={() => launch(id)}>
                    <Icon size={16} aria-hidden="true" /> {title}
                  </button>
                );
              })}
              <div className="start-sep" />
              <div className="start-label">Wallpaper</div>
              <div className="start-walls">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    role="menuitemradio"
                    aria-checked={wallpaper === w}
                    className={`wall-swatch wall-${w}`}
                    onClick={() => onWallpaper(w)}
                  >
                    <span className="sr-only">{w}</span>
                  </button>
                ))}
              </div>
              <div className="start-sep" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onShutdown();
                }}
              >
                <Power size={16} aria-hidden="true" /> Shut down...
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="tasks">
        {windows.map((w) => {
          const Icon = APPS[w.id].icon;
          return (
            <button
              key={w.id}
              type="button"
              className={`task ${w.active ? "is-active" : ""} ${w.minimized ? "is-min" : ""}`}
              onClick={() => onToggle(w.id)}
              title={w.title}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{w.title}</span>
            </button>
          );
        })}
      </div>

      <div className="tray">
        <div className="tray-ticker" aria-label={ticker}>
          {nowPlaying.href ? (
            <a href={nowPlaying.href} target="_blank" rel="noopener noreferrer">
              <span>{ticker}</span>
            </a>
          ) : (
            <span>{ticker}</span>
          )}
        </div>
        <button
          type="button"
          className="tray-btn"
          aria-pressed={sound}
          aria-label={sound ? "Turn UI sounds off" : "Turn UI sounds on"}
          onClick={() => {
            setSoundEnabled(!sound);
            setSound(!sound);
            if (!sound) play("click", true);
          }}
        >
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <Clock />
      </div>
    </footer>
  );
}
