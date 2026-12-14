export const WALLPAPERS = ["ink", "static", "sunset", "grid"] as const;
export type Wallpaper = (typeof WALLPAPERS)[number];
