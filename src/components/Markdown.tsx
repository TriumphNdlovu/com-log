import { useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";

/** Code fence with a copy button. Language is read off the hljs class. */
function CodeBlock({ className, children }: { className?: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const lang = /language-(\w+)/.exec(className ?? "")?.[1] ?? "code";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref.current?.textContent ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <figure className="code">
      <figcaption>
        <span>{lang}</span>
        <button type="button" onClick={copy}>
          {copied ? "copied ✓" : "copy"}
        </button>
      </figcaption>
      <pre>
        <code ref={ref} className={className}>
          {children}
        </code>
      </pre>
    </figure>
  );
}

export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSlug, [rehypeHighlight, { detect: true, ignoreMissing: true }]]}
      components={{
        table: (p) => (
          <div className="table-wrap">
            <table {...p} />
          </div>
        ),
        a: ({ href, ...p }) => {
          const external = !!href && !href.startsWith("/") && !href.startsWith("#");
          return <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...p} />;
        },
        img: ({ alt, ...p }) => <img alt={alt ?? ""} loading="lazy" decoding="async" {...p} />,
        pre: ({ children }) => <>{children}</>,
        code: ({ className, children, ...rest }) => {
          const isBlock = /language-/.test(className ?? "") || String(children).includes("\n");
          if (!isBlock) return <code {...rest}>{children}</code>;
          return <CodeBlock className={className}>{children}</CodeBlock>;
        },
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
