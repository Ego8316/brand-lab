import { useState } from "react";
import { Plus, Copy, FileJson } from "lucide-react";
import { newBoard } from "../shared/document";
import {
  paletteRoles,
  type Moodboard,
  type MoodboardInput,
} from "../shared/types";
import { ImportForm } from "./JsonTools";
import { Typography } from "./Typography";
import { s } from "./styles";

export function Create({
  examples,
  create,
  importBoards,
  cancel,
  initialMode,
}: {
  examples: Moodboard[];
  create: (board: MoodboardInput) => Promise<void>;
  importBoards: (document: unknown) => Promise<void>;
  cancel: () => void;
  initialMode: "scratch" | "json";
}) {
  const [mode, setMode] = useState<"scratch" | "example" | "json">(initialMode);
  const [draft, setDraft] = useState(newBoard);
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(board: MoodboardInput) {
    setBusy(true);
    setError("");
    try {
      await create(board);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={s.stack}>
      <h1 className={s.title}>New Moodboard</h1>
      <nav className={s.row} aria-label="Creation method">
        <button
          className={s.button}
          aria-pressed={mode === "scratch"}
          disabled={busy}
          onClick={() => setMode("scratch")}
        >
          <Plus size={16} /> Start from scratch
        </button>
        <button
          className={s.button}
          aria-pressed={mode === "example"}
          disabled={busy}
          onClick={() => setMode("example")}
        >
          <Copy size={16} /> Start from an example
        </button>
        <button
          className={s.button}
          aria-pressed={mode === "json"}
          disabled={busy}
          onClick={() => setMode("json")}
        >
          <FileJson size={16} /> Import / generate from JSON
        </button>
      </nav>
      {mode === "scratch" && (
        <form
          className={s.panel}
          onSubmit={(e) => {
            e.preventDefault();
            void submit({
              ...draft,
              tags: tags
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean),
            });
          }}
        >
          <p className={s.muted}>
            Only a name is required. You can change these settings later.
          </p>
          <label className={s.field}>
            Name
            <input
              className={s.input}
              required
              maxLength={120}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          <label className={s.field}>
            Description
            <textarea
              className={s.textarea}
              maxLength={2000}
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />
          </label>
          <label className={s.field}>
            Mood tags (comma-separated)
            <input
              className={s.input}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </label>
          <fieldset className={s.row}>
            <legend>Initial palette</legend>
            {paletteRoles.map((role) => (
              <label className={s.field} key={role}>
                {role}
                <input
                  type="color"
                  value={draft.palette[role]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      palette: { ...draft.palette, [role]: e.target.value },
                    })
                  }
                />
              </label>
            ))}
          </fieldset>
          <Typography
            value={draft.typography}
            change={(typography) => setDraft({ ...draft, typography })}
          />
          <button className={s.primaryButton} disabled={busy}>
            <Plus size={16} /> Create moodboard
          </button>
        </form>
      )}
      {mode === "example" && (
        <div className={s.grid}>
          {examples.map((board) => (
            <article key={board.id} className={s.panel}>
              <h2>{board.name}</h2>
              <p className={s.muted}>{board.description}</p>
              <button
                className={s.button}
                disabled={busy}
                onClick={() =>
                  void submit({ ...board, name: `${board.name} copy` })
                }
              >
                <Copy size={16} /> Use example
              </button>
            </article>
          ))}
        </div>
      )}
      {mode === "json" && <ImportForm commit={importBoards} cancel={cancel} />}
      {busy && <p role="status">Creating moodboard…</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
