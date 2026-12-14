import { useState } from "react";
import { FileX } from "lucide-react";
import { trash } from "../../content/site";
import { play } from "../../lib/sfx";

export default function Trash() {
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="trash">
      <ul className="trash-list">
        {trash.map((f, i) => (
          <li key={f.name}>
            <button
              type="button"
              className={selected === i ? "is-active" : ""}
              aria-pressed={selected === i}
              onClick={() => {
                play("click");
                setSelected(i);
                setMessage(null);
              }}
            >
              <FileX size={16} aria-hidden="true" />
              <span>{f.name}</span>
              <small>{f.size}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="trash-note" role="status">
        {message ?? (selected !== null ? trash[selected].note : "Select a file. Or don't. Some things are better left deleted.")}
      </p>
      <div className="trash-actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            play("error");
            setMessage("Error 0x7RIUMPH: these files are load-bearing. Recycle Bin cannot be emptied.");
          }}
        >
          Empty Recycle Bin
        </button>
      </div>
    </div>
  );
}
