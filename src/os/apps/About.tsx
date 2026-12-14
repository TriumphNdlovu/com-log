import { ArrowUpRight } from "lucide-react";
import { me } from "../../content/site";
import { posts } from "../../lib/posts";

export default function About() {
  const counts = {
    blogs: posts.filter((p) => p.type === "blog" || p.type === "note").length,
    reviews: posts.filter((p) => p.type === "review").length,
    screen: posts.filter((p) => p.type === "media").length,
  };

  return (
    <div className="about">
      <div className="about-photo">
        <img src={me.photo} alt={me.name} />
        <span className="about-sticker">that's me ↗</span>
      </div>
      <div className="about-copy">
        <p className="about-kicker">
          {me.role} · {me.based}
        </p>
        <h1 className="about-name">{me.name}</h1>
        {me.bio.map((para) => (
          <p key={para.slice(0, 20)}>{para}</p>
        ))}

        <dl className="about-facts">
          {me.facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div>
            <dt>On this desk</dt>
            <dd>
              {counts.blogs} writings · {counts.reviews} reviews · {counts.screen} screen
            </dd>
          </div>
        </dl>

        <ul className="about-links">
          {me.links.map((l) => (
            <li key={l.label}>
              <a href={l.href} target={l.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">
                {l.label} <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
