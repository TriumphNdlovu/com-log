# Triumph's Corner (TRIUMPH_OS)

A personal site that behaves like a little desktop: blogs, music reviews, things on screen, and side quests, each in its own window.

```bash
npm install
npm run dev      # drafts show up here
npm run build    # typecheck, build, then prerender posts + rss.xml + sitemap.xml
```

## Writing from the website

Go to `/write` (or type `write` in the site's terminal) to open **Notepad.exe**. It creates, edits and deletes posts and uploads images by committing to this repo on GitHub; Netlify rebuilds and the change is live in about a minute.

It's unlocked per browser with a GitHub **fine-grained token**:

1. GitHub → Settings → Developer settings → [Fine-grained tokens](https://github.com/settings/personal-access-tokens/new) → Generate.
2. Repository access: only `com-log`. Permissions: **Contents → Read and write**. Nothing else.
3. Paste it into Notepad.exe. It's stored in that browser only (never in the code). "Lock" removes it.

Once unlocked you get a Write icon on the desktop and an "edit" link on every post. Work autosaves locally until you publish; `Ctrl+S` publishes. Uploaded images land in `public/media/`.

Because it commits to `main`, run `git pull` before editing posts locally.

## Writing locally

Drop a markdown file in `src/posts/`. The file name becomes the URL (`/posts/<file-name>`).

```yaml
---
title: "Your title"
date: 2026-12-14
description: "One line for the list, link previews and RSS."
type: blog            # blog | review | media | note
tags: [music, design]
draft: true           # optional: only visible in `npm run dev`
---
```

`type` decides where the entry lands:

| type     | shows up in                                  |
| -------- | -------------------------------------------- |
| `blog`   | Journal (the default)                        |
| `note`   | Journal, for short thoughts                  |
| `review` | Listening Room crate + the TV                |
| `media`  | The TV (films, shows, videos, games, books)  |

Reviews and media entries can also take:

```yaml
artist: "Who made it"
work: "Album / film / game name"
medium: album        # album | ep | single | mixtape | film | show | video | game | book
year: 2026
rating: 8.5          # out of 10
standouts: ["Track one", "Track two"]
spotify: https://open.spotify.com/album/...    # embedded player
embed: https://www.youtube.com/watch?v=...     # plays on the TV and in the reader
cover: /covers/my-cover.jpg                    # optional; put images in public/covers/
```

No cover? Each entry gets generated art based on its slug.

`src/posts/sample_album_review.md` and `sample_screen_entry.md` are drafts you can copy.

## Making it yours

Everything personal is in [`src/content/site.ts`](src/content/site.ts): bio, links, quick facts, the gopher's lines, the joke files in the Recycle Bin, and **`nowPlaying`**, which feeds the taskbar ticker and the turntable.

## Where things live

- `src/os/Desktop.tsx`: window manager, routing, boot and shutdown screens
- `src/os/Window.tsx`: draggable, resizable window chrome
- `src/os/apps/*`: each app (Journal, Reader, Listening Room, TV, About, Terminal, Trash, README)
- `src/index.css`: the whole look
- `scripts/build-static.mjs`: prerendered HTML for crawlers, plus RSS and the sitemap
