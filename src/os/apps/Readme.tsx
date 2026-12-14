import { ArrowUpRight } from "lucide-react";
import type { AppId } from "../apps";
import { posts, TYPE_LABEL, formatDate } from "../../lib/posts";
import { me } from "../../content/site";

interface Props {
  onOpen: (id: AppId) => void;
  onOpenPost: (slug: string) => void;
}

export default function Readme({ onOpen, onOpenPost }: Props) {
  return (
    <div className="readme">
      <p className="readme-kicker">// hello, you found it</p>
      <h1 className="readme-title">
        Welcome to <span>my corner.</span>
      </h1>
      <p>
        I'm {me.name.split(" ")[0]}. {me.role} by day, everything else by night. This is my desktop: blogs,
        music reviews, things I've watched, and whatever's stuck in my head this week.
      </p>
      <ul className="readme-howto">
        <li>
          <b>Click</b> an icon to open it. <b>Drag</b> windows around. Make a mess.
        </li>
        <li>
          New here? Start with the{" "}
          <button type="button" className="inline-link" onClick={() => onOpen("journal")}>
            Journal
          </button>{" "}
          or the{" "}
          <button type="button" className="inline-link" onClick={() => onOpen("listening")}>
            Listening Room
          </button>
          .
        </li>
        <li>
          Nerds: the{" "}
          <button type="button" className="inline-link" onClick={() => onOpen("terminal")}>
            terminal
          </button>{" "}
          still works. Type <code>help</code>.
        </li>
        <li>Poke the gopher. He has thoughts.</li>
      </ul>

      <h2 className="readme-sub">Fresh off the desk</h2>
      <ol className="readme-latest">
        {posts.slice(0, 4).map((p) => (
          <li key={p.slug}>
            <button type="button" onClick={() => onOpenPost(p.slug)}>
              <span className={`type-chip type-${p.type}`}>{TYPE_LABEL[p.type]}</span>
              <span className="readme-latest-title">{p.title}</span>
              <span className="readme-latest-date">{formatDate(p.date)}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <p className="readme-sign">- T.</p>
    </div>
  );
}
