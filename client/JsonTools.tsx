import { useState } from "react";
import { Copy, Download, FileJson } from "lucide-react";
import {
  exampleDocument,
  exportDocument,
  parseDocument,
  aiPrompt,
} from "../shared/document";
import type { Moodboard, MoodboardInput } from "../shared/types";
import { s } from "./styles";

export function JsonTools({
  board,
  invalid,
}: {
  board: Moodboard;
  invalid: boolean;
}) {
  const [status, setStatus] = useState("");
  async function run(download: boolean) {
    try {
      const json = exportDocument(board);
      if (download) {
        const url = URL.createObjectURL(
          new Blob([json], { type: "application/json;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = `${board.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "moodboard"}.json`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else await navigator.clipboard.writeText(json);
      setStatus(download ? "Download requested." : "JSON copied.");
    } catch (error) {
      setStatus((error as Error).message);
    }
  }
  return (
    <section className={s.panel}>
      <h2>Moodboard JSON</h2>
      <p className={s.muted}>
        Includes the current editor values, including unsaved changes. Saved
        timestamps are retained. Image files are separate.
      </p>
      <div className={s.row}>
        <button
          className={s.button}
          disabled={invalid}
          onClick={() => void run(true)}
        >
          <Download size={16} /> Export JSON
        </button>
        <button
          className={s.button}
          disabled={invalid}
          onClick={() => void run(false)}
        >
          <Copy size={16} /> Copy JSON
        </button>
      </div>
      {invalid && <p>Fix invalid palette values before exporting.</p>}
      <p role="status">{status}</p>
    </section>
  );
}

export function ImportForm({
  commit,
  cancel,
}: {
  commit: (value: unknown) => Promise<void>;
  cancel: () => void;
}) {
  const [text, setText] = useState("");
  const [style, setStyle] = useState("");
  const [preview, setPreview] = useState<MoodboardInput[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied to clipboard.");
    } catch {
      setError("Clipboard unavailable. Select and copy the text manually.");
    }
  };
  return (
    <div className={s.stack}>
      <section className={s.panel}>
        <h2>Import JSON</h2>
        <p>
          Import a moodboard previously exported from Brand Lab, or paste a
          compatible moodboard JSON document.
        </p>
        <p className={s.muted}>
          Import creates new moodboards. Local image files must be copied
          separately.
        </p>
        <fieldset disabled={busy}>
          <label className={s.field}>
            Upload a JSON file
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                setPreview([]);
                if (!file) return;
                try {
                  if (file.size > 5 * 1024 * 1024)
                    throw new Error("Choose a JSON file smaller than 5 MB.");
                  const content = await file.text();
                  setText(content);
                  setError("");
                } catch (error) {
                  setError((error as Error).message);
                }
              }}
            />
          </label>
          <label className={s.field}>
            Paste JSON
            <textarea
              className={s.textarea}
              rows={10}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setPreview([]);
                setError("");
              }}
            />
          </label>
          <div className={s.row}>
            <button
              className={s.button}
              onClick={() => {
                try {
                  setPreview(parseDocument(text));
                  setError("");
                } catch (error) {
                  setPreview([]);
                  setError((error as Error).message);
                }
              }}
            >
              <FileJson size={16} /> Preview import
            </button>
            <button className={s.button} onClick={cancel}>
              Cancel
            </button>
          </div>
          {preview.map((board, i) => (
            <article className={s.panel} key={i}>
              <h3>{board.name}</h3>
              <p>{board.description}</p>
              <p>
                {board.tags.join(", ")} · {board.typography.heading} /{" "}
                {board.typography.body} · {board.references.length} references
              </p>
              <p>{Object.values(board.palette).join(" · ")}</p>
            </article>
          ))}
          {preview.length > 0 && (
            <button
              className={s.primaryButton}
              onClick={async () => {
                setBusy(true);
                try {
                  await commit(JSON.parse(text));
                } catch (error) {
                  setError((error as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Create{" "}
              {preview.length === 1
                ? "moodboard"
                : `${preview.length} moodboards`}
            </button>
          )}
        </fieldset>
        {busy && <p role="status">Importing…</p>}
        {error && <p role="alert">{error}</p>}
        <details>
          <summary>Example and field guide</summary>
          <p>
            Version 1 wraps a moodboard with its name, description, tags, five
            palette roles, typography, design notes and references. Reference
            entries contain a title and description, with optional source URL,
            attribution and local image path. IDs and timestamps are generated
            on import.
          </p>
          <textarea
            className={s.textarea}
            aria-label="Example JSON"
            readOnly
            rows={14}
            value={exampleDocument}
          />
          <button
            className={s.button}
            onClick={() => void copy(exampleDocument)}
          >
            <Copy size={16} /> Copy example JSON
          </button>
        </details>
      </section>
      <section className={s.panel}>
        <h2>Create with AI</h2>
        <p>
          Paste this prompt into ChatGPT or another assistant, then paste the
          JSON response above. Validate the result and verify suggested links.
        </p>
        <label className={s.field}>
          Describe the style you're looking for
          <textarea
            className={s.textarea}
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            placeholder="Dark purple, bright candy colors and 90s arcade typography"
          />
        </label>
        <button className={s.button} onClick={() => void copy(aiPrompt(style))}>
          <Copy size={16} /> Copy prompt
        </button>
        <details>
          <summary>View prompt</summary>
          <textarea
            aria-label="AI prompt"
            className={s.textarea}
            readOnly
            rows={8}
            value={aiPrompt(style)}
          />
        </details>
      </section>
      <p role="status">{status}</p>
    </div>
  );
}
