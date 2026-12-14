import { BookOpen, Disc3, FileText, PenLine, Terminal, Trash2, Tv, UserRound, type LucideIcon } from "lucide-react";

export type AppId = "readme" | "journal" | "reader" | "listening" | "tv" | "about" | "terminal" | "trash" | "write";

export interface AppDef {
  id: AppId;
  title: string;
  /** Label under the desktop icon. Apps without one have no icon. */
  label?: string;
  icon: LucideIcon;
  route: string;
  /** Preferred size on a desktop screen. */
  size: [number, number];
  /** Preferred position, as a fraction of the free space. */
  pos: [number, number];
}

export const APPS: Record<AppId, AppDef> = {
  readme: { id: "readme", title: "README.txt", label: "README", icon: FileText, route: "/", size: [400, 430], pos: [0.2, 0.12] },
  journal: { id: "journal", title: "Journal", label: "Journal", icon: BookOpen, route: "/journal", size: [820, 560], pos: [0.35, 0.3] },
  listening: { id: "listening", title: "Listening Room", label: "Listening Room", icon: Disc3, route: "/listening", size: [860, 600], pos: [0.5, 0.25] },
  tv: { id: "tv", title: "Triumph TV", label: "TV", icon: Tv, route: "/tv", size: [560, 520], pos: [0.78, 0.2] },
  about: { id: "about", title: "about_me.exe", label: "Me", icon: UserRound, route: "/about", size: [640, 520], pos: [0.55, 0.4] },
  terminal: { id: "terminal", title: "Terminal", label: "Terminal", icon: Terminal, route: "/terminal", size: [620, 400], pos: [0.3, 0.7] },
  trash: { id: "trash", title: "Recycle Bin", label: "Trash", icon: Trash2, route: "/trash", size: [520, 380], pos: [0.65, 0.6] },
  write: { id: "write", title: "Notepad.exe", label: "Write", icon: PenLine, route: "/write", size: [1040, 700], pos: [0.5, 0.3] },
  reader: { id: "reader", title: "Reader", icon: FileText, route: "/posts", size: [760, 720], pos: [0.5, 0.35] },
};

export const DESKTOP_ICONS: AppId[] = ["readme", "journal", "listening", "tv", "about", "terminal", "trash"];

/** Icons on the desktop and in the Start menu; Write only once unlocked. */
export const desktopIcons = (isWriter: boolean): AppId[] =>
  isWriter ? ["write", ...DESKTOP_ICONS] : DESKTOP_ICONS;

export function routeToApp(pathname: string): { app: AppId; slug?: string } | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const post = /^\/posts\/([A-Za-z0-9_-]+)$/.exec(path);
  if (post) return { app: "reader", slug: post[1] };
  if (path === "/archive") return { app: "journal" };
  const match = Object.values(APPS).find((a) => a.route === path && a.id !== "readme" && a.id !== "reader");
  return match ? { app: match.id } : null;
}
