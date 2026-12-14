import type { PostMeta } from "../lib/posts";
import { coverStyle } from "../lib/cover";

/** The entry's cover image, or generated art with the title set on it. */
export default function Cover({ post, className = "" }: { post: PostMeta; className?: string }) {
  if (post.cover) {
    return (
      <span className={`cover ${className}`}>
        <img src={post.cover} alt="" loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className={`cover cover-gen ${className}`} style={coverStyle(post.slug)} aria-hidden="true">
      <span className="cover-gen-title">{post.work ?? post.title}</span>
      {post.artist && <span className="cover-gen-artist">{post.artist}</span>}
    </span>
  );
}
