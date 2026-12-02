import { useState } from "react";
import { Copy } from "lucide-react";
import {
  guideFields,
  styleBrief,
  type StyleGuide as Guide,
} from "../shared/styleGuide";
import type { Moodboard } from "../shared/types";
import { s } from "./styles";
export function StyleGuide({
  board,
  change,
}: {
  board: Moodboard;
  change: (value: Guide) => void;
}) {
  const [status, setStatus] = useState("");
  async function copy(brief: boolean) {
    try {
      await navigator.clipboard.writeText(styleBrief(board, brief));
      setStatus("Copied.");
    } catch {
      setStatus("Clipboard unavailable.");
    }
  }
  return (
    <section className={s.panel}>
      <h2>Style guide</h2>
      <p className={s.muted}>
        Capture repeatable rules and prepare a brief for a tool of your choice.
      </p>
      <div className={s.row}>
        <button className={s.button} onClick={() => void copy(false)}>
          <Copy size={16} /> Copy style prompt
        </button>
        <button className={s.button} onClick={() => void copy(true)}>
          <Copy size={16} /> Copy asset brief
        </button>
      </div>
      <p role="status">{status}</p>
      {Object.entries(guideFields).map(([id, label]) => {
        const key = id as keyof Guide;
        return (
          <label className={s.field} key={key}>
            {label}
            <textarea
              maxLength={4000}
              className={s.textarea}
              value={board.styleGuide?.[key] ?? ""}
              onChange={(e) =>
                change({ ...board.styleGuide, [key]: e.target.value })
              }
            />
          </label>
        );
      })}
    </section>
  );
}
