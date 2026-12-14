/**
 * Everything personal about the site lives here, so changing what's on the
 * desktop never means digging through components.
 */

export const SITE_URL = "https://tiny-mooncake-80a739.netlify.app";
export const SITE_TITLE = "Triumph's Corner";
export const SITE_DESCRIPTION =
  "Triumph's corner of the internet: blogs, music reviews, things on screen, and whatever else is stuck in my head.";

/**
 * Where the in-site editor (Notepad.exe, at /write) publishes to. Saving a
 * post commits a markdown file here; the host rebuilds from this branch.
 */
export const repo = {
  owner: "TriumphNdlovu",
  name: "com-log",
  branch: "main",
  postsDir: "src/posts",
  /** Uploaded covers and images. Served from /media/... */
  mediaDir: "public/media",
};

export const me = {
  name: "Triumph Ndlovu",
  handle: "triumph",
  role: "Software engineer",
  based: "South Africa",
  timezone: "Africa/Johannesburg",
  photo: "/me.png",
  bio: [
    "I build software for a living and break it for fun. This desktop is where everything else goes: long reads, half-thoughts, album reviews, and the things I've been watching.",
    "Expect systems talk, sound rabbit holes, design rants and the occasional opinion I'll regret. Open any window, poke around, nothing here is load-bearing.",
  ],
  facts: [
    ["Runs on", "coffee, mostly"],
    ["Headphones", "always on"],
    ["Favourite layer", "the physical one"],
    ["Currently", "building something"],
  ] as [string, string][],
  links: [
    { label: "GitHub", href: "https://github.com/TriumphNdlovu" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/triumph-ndlovu-425b73274/" },
    { label: "Email", href: "mailto:realtriumphndlovu@gmail.com" },
    { label: "Portfolio", href: "https://triumph-portfolio-seven.vercel.app" },
    {
      label: "WhatsApp",
      href: "https://api.whatsapp.com/send/?phone=%2B27827793863&text=Hello&type=phone_number&app_absent=0",
    },
  ],
};

/**
 * What's playing in the taskbar and on the turntable in the Listening Room.
 * Update it whenever the rotation changes; leave `track` empty to hide it.
 */
export const nowPlaying = {
  track: "",
  artist: "",
  /** Optional link (Spotify, YouTube, Apple Music...). */
  href: "",
};

/** Lines the gopher says when clicked. Add your own. */
export const gopherQuips = [
  "if err != nil { panic(\"me\") }",
  "Have you tried turning it off and on again?",
  "I live here now.",
  "Triumph said this post would be short. It was not.",
  "Hydrate. Then commit.",
  "Works on my machine.",
  "Headphones on. World off.",
  "Don't open the trash. Seriously.",
];

/** The fake files in the recycle bin. Purely for fun. */
export const trash = [
  { name: "drafts_i_swore_id_finish.md", size: "48 KB", note: "There are 14 of these. They will be finished. Eventually." },
  { name: "tabs_vs_spaces_hot_take.txt", size: "2 KB", note: "Deleted for the safety of everyone involved." },
  { name: "sleep_schedule.exe", size: "0 KB", note: "This program has stopped responding." },
  { name: "serverless_was_a_good_idea.ppt", size: "1.2 MB", note: "Recovered, read, and deleted again. See the FaaS post." },
  { name: "playlist_for_debugging_v37.m3u", size: "640 KB", note: "Too powerful. Had to go." },
];
