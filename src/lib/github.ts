import { useSyncExternalStore } from "react";
import { repo } from "../content/site";

/**
 * Publishing from the site: entries are committed straight to the GitHub
 * repo with the Contents API, and the host (Netlify) rebuilds from there.
 *
 * The token is a fine-grained personal access token limited to this one
 * repository. It only ever lives in the owner's browser (localStorage); it is
 * never bundled or committed, so visitors have nothing to write with.
 */

const TOKEN_KEY = "tos:gh-token";
const API = "https://api.github.com";

// ---------- token store (shared by every window) ----------

const listeners = new Set<() => void>();
let token: string | null = (() => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
})();

const emit = () => listeners.forEach((l) => l());

export const getToken = () => token;

export function setToken(next: string | null) {
  token = next;
  try {
    if (next) localStorage.setItem(TOKEN_KEY, next);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode: works until the tab closes */
  }
  emit();
}

/** True when this browser holds a publishing token. */
export function useIsWriter() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => token !== null
  );
}

// ---------- encoding ----------

export function utf8ToBase64(text: string) {
  return bytesToBase64(new TextEncoder().encode(text));
}

export function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string) {
  const binary = atob(b64.replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

// ---------- API ----------

export class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function gh<T>(path: string, init: RequestInit = {}, auth = token): Promise<T> {
  if (!auth) throw new GitHubError(401, "Not logged in.");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${auth}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      message = ((await res.json()) as { message?: string }).message ?? message;
    } catch {
      /* not JSON */
    }
    const hint =
      res.status === 401
        ? "The token was rejected. It may have expired."
        : res.status === 403 || res.status === 404
          ? `${message}. Check that the token has "Contents: Read and write" on ${repo.owner}/${repo.name}.`
          : res.status === 409
            ? "Someone (probably you, in another tab) changed this file. Reopen it and try again."
            : message;
    throw new GitHubError(res.status, hint);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const contentsPath = (path: string) =>
  `/repos/${repo.owner}/${repo.name}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;

/** Checks a token can push to the repo before it's saved. */
export async function verifyToken(candidate: string) {
  const info = await gh<{ permissions?: { push?: boolean } }>(`/repos/${repo.owner}/${repo.name}`, {}, candidate);
  if (!info.permissions?.push) {
    throw new GitHubError(403, `That token can read ${repo.owner}/${repo.name} but can't write to it.`);
  }
}

export interface RemoteFile {
  text: string;
  sha: string;
}

/** Reads a file from the branch, or null if it doesn't exist. */
export async function readFile(path: string): Promise<RemoteFile | null> {
  try {
    const f = await gh<{ content: string; sha: string }>(`${contentsPath(path)}?ref=${encodeURIComponent(repo.branch)}`);
    return { text: base64ToUtf8(f.content), sha: f.sha };
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  }
}

/** Creates or updates a file. Pass the sha you read to update. */
export async function writeFile(path: string, base64: string, message: string, sha?: string) {
  const res = await gh<{ content: { sha: string } }>(contentsPath(path), {
    method: "PUT",
    body: JSON.stringify({ message, content: base64, branch: repo.branch, ...(sha ? { sha } : {}) }),
  });
  return res.content.sha;
}

export async function deleteFile(path: string, sha: string, message: string) {
  await gh(contentsPath(path), {
    method: "DELETE",
    body: JSON.stringify({ message, sha, branch: repo.branch }),
  });
}

/** The posts currently on the branch, including ones not deployed yet. */
export async function listPosts(): Promise<string[]> {
  const entries = await gh<{ name: string; type: string }[]>(
    `${contentsPath(repo.postsDir)}?ref=${encodeURIComponent(repo.branch)}`
  );
  return entries
    .filter((e) => e.type === "file" && e.name.endsWith(".md"))
    .map((e) => e.name.replace(/\.md$/, ""))
    .sort();
}
