import { useMemo, useState } from "react";
import type { Moodboard, PaletteRole, ReferenceItem } from "../shared/types";
import { contrastRatio, normalizeHex, paletteRoles } from "../shared/types";
import { css } from "../styled-system/css";
import { api } from "./api";
import { Playground } from "./Playground";
import { s } from "./styles";

export function Editor({
  initial,
  onBack,
  onSave,
  onDuplicate,
  onDelete,
}: {
  initial: Moodboard;
  onBack: () => void;
  onSave: (board: Moodboard) => Promise<void>;
  onDuplicate: (board: Moodboard) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [board, setBoard] = useState(initial);
  const [savedPalette] = useState(initial.palette);
  const [errors, setErrors] = useState<Partial<Record<PaletteRole, string>>>(
    {},
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ratio = useMemo(
    () => contrastRatio(board.palette.text, board.palette.background),
    [board.palette],
  );
  const setColor = (role: PaletteRole, value: string) => {
    const normalized = normalizeHex(value);
    setErrors((current) => ({
      ...current,
      [role]: normalized ? undefined : "Use a 3- or 6-digit HEX color",
    }));
    if (normalized)
      setBoard((current) => ({
        ...current,
        palette: { ...current.palette, [role]: normalized },
      }));
  };
  const copy = async (value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    setMessage(`${label} copied`);
  };
  const updateRef = (id: string, patch: Partial<ReferenceItem>) =>
    setBoard((current) => ({
      ...current,
      references: current.references.map((ref) =>
        ref.id === id ? { ...ref, ...patch } : ref,
      ),
    }));
  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      setBusy(true);
      const asset = await api.upload(file);
      setBoard((current) => ({
        ...current,
        references: [
          ...current.references,
          {
            id: crypto.randomUUID(),
            image: asset.url,
            title: file.name.replace(/\.[^.]+$/, ""),
            attribution: "Local upload",
            description: "User-provided inspiration reference.",
          },
        ],
      }));
      setMessage("Image uploaded. Save the moodboard to keep the reference.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className={s.header}>
        <div>
          <button
            className={s.navButton}
            style={{ color: "#565960", paddingLeft: 0 }}
            onClick={onBack}
          >
            ← All moodboards
          </button>
          <h1 className={s.title}>{board.name}</h1>
          <p className={s.muted}>
            Edit the identity ingredients, then test them in context.
          </p>
        </div>
        <div className={s.row}>
          <button className={s.button} onClick={() => onDuplicate(board)}>
            Duplicate
          </button>
          <button
            className={s.dangerButton}
            onClick={() => {
              if (confirm(`Delete “${board.name}”?`)) void onDelete(board.id);
            }}
          >
            Delete
          </button>
          <button
            className={s.primaryButton}
            disabled={busy || Object.values(errors).some(Boolean)}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave(board);
                setMessage("Saved locally");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
      {message && (
        <div
          role="status"
          className={css({
            mb: "4",
            p: "3 4",
            borderRadius: "9px",
            bg: "#e9f5ee",
            color: "#195c36",
          })}
        >
          {message}
        </div>
      )}
      <div className={s.twoCol}>
        <div className={css({ display: "grid", gap: "5" })}>
          <section className={s.panel}>
            <h2>Identity notes</h2>
            <label className={s.field}>
              <span className={s.label}>Name</span>
              <input
                className={s.input}
                value={board.name}
                onChange={(e) => setBoard({ ...board, name: e.target.value })}
              />
            </label>
            <label className={s.field}>
              <span className={s.label}>Description</span>
              <textarea
                className={s.textarea}
                value={board.description}
                onChange={(e) =>
                  setBoard({ ...board, description: e.target.value })
                }
              />
            </label>
            <label className={s.field}>
              <span className={s.label}>
                Mood tags <small>(comma-separated)</small>
              </span>
              <input
                className={s.input}
                value={board.tags.join(", ")}
                onChange={(e) =>
                  setBoard({
                    ...board,
                    tags: e.target.value
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <label className={s.field}>
              <span className={s.label}>
                Design notes <small>(one per line)</small>
              </span>
              <textarea
                className={s.textarea}
                value={board.designNotes.join("\n")}
                onChange={(e) =>
                  setBoard({
                    ...board,
                    designNotes: e.target.value.split("\n").filter(Boolean),
                  })
                }
              />
            </label>
          </section>
          <section className={s.panel}>
            <div className={s.row}>
              <div>
                <h2>Palette</h2>
                <p className={s.muted}>
                  Brand roles—not semantic success or error colors.
                </p>
              </div>
              <button
                className={s.button}
                onClick={() => setBoard({ ...board, palette: savedPalette })}
              >
                Reset
              </button>
              <button
                className={s.button}
                onClick={() =>
                  void copy(JSON.stringify(board.palette, null, 2), "Palette")
                }
              >
                Copy all
              </button>
            </div>
            {paletteRoles.map((role) => (
              <div
                className={css({
                  display: "grid",
                  gridTemplateColumns: "36px 1fr auto",
                  gap: "2",
                  alignItems: "center",
                  mb: "3",
                })}
                key={role}
              >
                <input
                  aria-label={`${role} color picker`}
                  type="color"
                  value={board.palette[role]}
                  onChange={(e) => setColor(role, e.target.value)}
                  className={css({
                    w: "36px",
                    h: "36px",
                    border: "0",
                    p: "0",
                    bg: "transparent",
                    cursor: "pointer",
                  })}
                />
                <label>
                  <span className={s.label}>
                    {role[0].toUpperCase() + role.slice(1)}
                  </span>
                  <input
                    aria-invalid={Boolean(errors[role])}
                    className={s.input}
                    defaultValue={board.palette[role]}
                    key={board.palette[role]}
                    onBlur={(e) => setColor(role, e.target.value)}
                  />
                </label>
                <button
                  className={s.button}
                  aria-label={`Copy ${role}`}
                  onClick={() => void copy(board.palette[role], role)}
                >
                  Copy
                </button>
                {errors[role] && (
                  <small
                    className={css({ color: "#a8322a", gridColumn: "2 / -1" })}
                  >
                    {errors[role]}
                  </small>
                )}
              </div>
            ))}
            <p className={s.muted}>
              Text/background contrast: <strong>{ratio.toFixed(2)}:1</strong> —{" "}
              {ratio >= 7
                ? "AAA"
                : ratio >= 4.5
                  ? "AA for normal text"
                  : ratio >= 3
                    ? "large text only"
                    : "fails WCAG text guidance"}
              .
            </p>
          </section>
        </div>
        <div className={css({ display: "grid", gap: "5" })}>
          <Playground palette={board.palette} />
          <section className={s.panel}>
            <div
              className={css({
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "3",
                mb: "4",
              })}
            >
              <div>
                <h2>Inspiration references</h2>
                <p className={s.muted}>
                  References are inspiration, not official collaborations.
                </p>
              </div>
              <label className={s.button}>
                {busy ? "Uploading…" : "Upload image"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  disabled={busy}
                  onChange={(e) => void upload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className={s.refGrid}>
              {board.references.map((ref) => (
                <article
                  key={ref.id}
                  className={css({
                    border: "1px solid",
                    borderColor: "line",
                    borderRadius: "10px",
                    overflow: "hidden",
                  })}
                >
                  <img src={ref.image} alt="" className={s.refImage} />
                  <div className={css({ p: "3" })}>
                    <input
                      aria-label="Reference title"
                      className={s.input}
                      value={ref.title}
                      onChange={(e) =>
                        updateRef(ref.id, { title: e.target.value })
                      }
                    />
                    <textarea
                      aria-label="Reference description"
                      className={s.textarea}
                      value={ref.description}
                      onChange={(e) =>
                        updateRef(ref.id, { description: e.target.value })
                      }
                    />
                    <input
                      aria-label="Original source URL"
                      className={s.input}
                      placeholder="https:// original source (optional)"
                      value={ref.sourceUrl ?? ""}
                      onChange={(e) =>
                        updateRef(ref.id, {
                          sourceUrl: e.target.value || undefined,
                        })
                      }
                    />
                    {ref.sourceUrl && (
                      <a href={ref.sourceUrl} target="_blank" rel="noreferrer">
                        Open original source ↗
                      </a>
                    )}
                    <button
                      className={s.dangerButton}
                      onClick={() =>
                        setBoard({
                          ...board,
                          references: board.references.filter(
                            (item) => item.id !== ref.id,
                          ),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
