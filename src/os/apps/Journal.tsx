import { useMemo, useState } from "react";
import { Folder, FolderOpen, Hash, Search } from "lucide-react";
import { POST_TYPES, TYPE_LABEL, allTags, formatDate, posts, searchPosts, type PostType } from "../../lib/posts";

type Filter = { kind: "all" } | { kind: "type"; type: PostType } | { kind: "tag"; tag: string };

const FOLDER_NAME: Record<PostType, string> = {
  blog: "Blogs",
  review: "Reviews",
  media: "Screen time",
  note: "Notes",
};

export default function Journal({ onOpenPost }: { onOpenPost: (slug: string) => void }) {
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [query, setQuery] = useState("");

  const list = useMemo(
    () =>
      searchPosts(query).filter((p) =>
        filter.kind === "all" ? true : filter.kind === "type" ? p.type === filter.type : p.tags.includes(filter.tag)
      ),
    [filter, query]
  );

  const isActive = (f: Filter) => JSON.stringify(f) === JSON.stringify(filter);
  const path =
    filter.kind === "all" ? "C:\\journal" : filter.kind === "type" ? `C:\\journal\\${FOLDER_NAME[filter.type].toLowerCase()}` : `C:\\journal\\#${filter.tag}`;

  const folder = (f: Filter, label: string, count: number, key: string) => {
    const active = isActive(f);
    const Icon = f.kind === "tag" ? Hash : active ? FolderOpen : Folder;
    return (
      <li key={key}>
        <button type="button" className={`side-item ${active ? "is-active" : ""}`} aria-pressed={active} onClick={() => setFilter(f)}>
          <Icon size={15} aria-hidden="true" />
          <span>{label}</span>
          <small>{count}</small>
        </button>
      </li>
    );
  };

  return (
    <div className="explorer">
      <div className="explorer-bar">
        <span className="explorer-path">{path}</span>
        <label className="explorer-search">
          <Search size={14} aria-hidden="true" />
          <span className="sr-only">Search everything</span>
          <input type="search" value={query} placeholder="search everything..." onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <div className="explorer-main">
        <aside className="explorer-side">
          <ul>
            {folder({ kind: "all" }, "Everything", posts.length, "all")}
            {POST_TYPES.map((t) => folder({ kind: "type", type: t }, FOLDER_NAME[t], posts.filter((p) => p.type === t).length, t))}
          </ul>
          {allTags.length > 0 && (
            <>
              <p className="side-label">Tags</p>
              <ul>{allTags.map(({ tag, count }) => folder({ kind: "tag", tag }, tag, count, `tag-${tag}`))}</ul>
            </>
          )}
        </aside>

        <div className="explorer-files">
          {list.length ? (
            <table className="files">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col" className="col-type">Type</th>
                  <th scope="col" className="col-date">Date</th>
                  <th scope="col" className="col-time">Read</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.slug}>
                    <td>
                      <button type="button" className="file-name" onClick={() => onOpenPost(p.slug)}>
                        <span className="file-title">
                          {p.title}
                          {p.draft && <em className="draft-chip">draft</em>}
                        </span>
                        {p.description && <span className="file-desc">{p.description}</span>}
                      </button>
                    </td>
                    <td className="col-type">
                      <span className={`type-chip type-${p.type}`}>{TYPE_LABEL[p.type]}</span>
                    </td>
                    <td className="col-date">{formatDate(p.date)}</td>
                    <td className="col-time">{p.readingMinutes}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">
              <p className="empty-big">¯\_(ツ)_/¯</p>
              <p>Nothing in this folder yet. Give it time.</p>
            </div>
          )}
        </div>
      </div>
      <div className="statusbar">
        <span>{list.length} object(s)</span>
        <span>{posts.reduce((n, p) => n + p.readingMinutes, 0)} min of reading in total</span>
      </div>
    </div>
  );
}
