import { useEffect, useMemo, useRef, useState } from "react";
import type { Moodboard, PaletteRole, ReferenceItem } from "../shared/types";
import { contrastRatio, normalizeHex, paletteRoles } from "../shared/types";
import { css } from "../styled-system/css";
import {
  ArrowLeft,
  Copy,
  Save,
  Trash2,
  RotateCcw,
  Upload,
  ExternalLink,
  Plus,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { Undo2, Redo2 } from "lucide-react";
import {
  editHistory,
  isDirty,
  moveHistory,
  startHistory,
} from "../shared/history";
import { sourceUrl } from "../shared/document";
import { Typography } from "./Typography";
import { JsonTools } from "./JsonTools";
import { api } from "./api";
import { PaletteVariations } from "./PaletteVariations";
import {
  variationsOf,
  withPalette,
  withVariations,
} from "../shared/paletteVariations";
import { PaletteExplorer } from "./PaletteExplorer";
import { DesignExport } from "./DesignExport";
import { StyleGuide } from "./StyleGuide";
import { VisualLanguage } from "./VisualLanguage";
import { ReferenceImage } from "./ReferenceImage";
import { moveReference, previewDefaults } from "../shared/workspace";
import { Playground } from "./Playground";
import { scenarios, type Scenario } from "../shared/preview";
import { s } from "./styles";

export function Editor({
  initial,
  onBack,
  onDirty,
  onSave,
  onDuplicate,
  onDelete,
}: {
  initial: Moodboard;
  onDirty: (dirty: boolean) => void;
  onBack: () => void;
  onSave: (board: Moodboard) => Promise<Moodboard>;
  onDuplicate: (board: Moodboard) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [history, setHistory] = useState(() => startHistory(initial));
  const board = history.present;
  const group = useRef<{
    target: EventTarget;
    token: object;
    at: number;
  } | null>(null);
  function track(target: EventTarget, now: number) {
    if (!(
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    )) {
      group.current = null;
      return;
    }
    const previous = group.current;
    group.current = {
      target,
      at: now,
      token:
        previous?.target === target &&
        ((target instanceof HTMLInputElement &&
          ["color", "range"].includes(target.type)) ||
          now - previous.at < 750)
          ? previous.token
          : {},
    };
  }
  function setBoard(next: Moodboard | ((board: Moodboard) => Moodboard)) {
    const token = group.current?.token;
    setHistory((current) =>
      editHistory(
        current,
        typeof next === "function" ? next(current.present) : next,
        token,
      ),
    );
  }
  function travel(direction: "undo" | "redo") {
    group.current = null;
    setHistory((current) => moveHistory(current, direction));
    setErrors({});
    setHex({});
  }
  const [section, setSection] = useState("Overview");
  const [focused, setFocused] = useState(false);
  const expanded = useRef<HTMLDialogElement>(null);
  const [expandedOpen, setExpandedOpen] = useState(false);
  const [zoom, setZoom] = useState("Fit");
  const [previewCopy, setPreviewCopy] = useState(previewDefaults);
  const [scenario, setScenario] = useState<Scenario>("lobby");
  const [sample, setSample] = useState("");
  const [hex, setHex] = useState<Partial<Record<PaletteRole, string>>>({});
  const [failure, setFailure] = useState("");
  const [errors, setErrors] = useState<Partial<Record<PaletteRole, string>>>(
    {},
  );
  const invalid = Object.values(errors).some(Boolean);
  const dirty =
    invalid || isDirty({ ...board, updatedAt: initial.updatedAt }, initial);
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ratio = useMemo(
    () => contrastRatio(board.palette.text, board.palette.background),
    [board.palette],
  );
  const setColor = (role: PaletteRole, value: string) => {
    setHex((current) => ({ ...current, [role]: value }));
    const normalized = normalizeHex(value);
    setErrors((current) => ({
      ...current,
      [role]: normalized ? undefined : "Use a 3- or 6-digit HEX color",
    }));
    if (normalized)
      setBoard((current) =>
        withPalette(current, { ...current.palette, [role]: normalized }),
      );
  };
  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(`${label} copied`);
    } catch {
      setFailure("Clipboard unavailable.");
    }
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
    <div
      tabIndex={0}
      role="region"
      aria-label="Moodboard editing workspace"
      onChangeCapture={(event) => track(event.target, event.timeStamp)}
      onClickCapture={(event) => {
        if (!(
          event.target instanceof HTMLInputElement &&
          ["color", "range"].includes(event.target.type)
        ))
          group.current = null;
      }}
      onPointerDownCapture={() => {
        group.current = null;
      }}
      onBlurCapture={() => {
        group.current = null;
      }}
      onKeyDown={(event) => {
        const target = event.target;
        if (
          busy ||
          event.altKey ||
          !(event.ctrlKey || event.metaKey) ||
          !(target instanceof HTMLElement) ||
          target.closest("input, textarea, select, [contenteditable]")
        )
          return;
        const key = event.key.toLowerCase();
        if (key !== "z" && !(event.ctrlKey && key === "y")) return;
        event.preventDefault();
        travel(key === "y" || event.shiftKey ? "redo" : "undo");
      }}
    >
      <div className={s.header}>
        <div>
          <button className={s.button} disabled={busy} onClick={onBack}>
            <ArrowLeft size={16} /> All moodboards
          </button>
          <h1 className={s.title}>{board.name}</h1>
          <p className={s.muted}>
            {dirty ? "Unsaved changes" : "Saved locally"}
          </p>
        </div>
        <div className={s.row}>
          <button
            className={s.button}
            disabled={busy || invalid}
            onClick={() =>
              void onDuplicate(board).catch((error) =>
                setFailure(error.message),
              )
            }
          >
            <Copy size={16} /> Duplicate
          </button>
          <button
            className={s.dangerButton}
            onClick={() => {
              if (confirm(`Delete “${board.name}”?`))
                void onDelete(board.id).catch((error) =>
                  setFailure(error.message),
                );
            }}
          >
            <Trash2 size={16} /> Delete
          </button>
          <button
            className={s.primaryButton}
            disabled={busy || Object.values(errors).some(Boolean)}
            onClick={async () => {
              setBusy(true);
              try {
                setFailure("");
                const saved = await onSave(board);
                setHistory((current) => ({
                  ...current,
                  present: saved,
                  group: undefined,
                }));
                setHex({});
                setMessage("Saved locally");
              } catch (error) {
                setFailure((error as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Save size={16} /> {busy ? "Working…" : "Save changes"}
          </button>
        </div>
      </div>
      {failure && <p role="alert">{failure}</p>}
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
      {section === "Design Export" ? (
        <DesignExport board={board} close={() => setSection("Overview")} />
      ) : (
        <div className={focused ? s.stack : s.twoCol}>
          <fieldset className={s.stack} hidden={focused} disabled={busy}>
            <button
              className={s.button}
              disabled={invalid}
              onClick={() => {
                setFocused(false);
                setSection("Design Export");
              }}
            >
              Export Design System
            </button>
            <nav className={s.row} aria-label="Editor sections">
              {[
                "Overview",
                "Palette",
                "Typography",
                "References",
                "Visual Language",
                "Style Guide",
                "JSON",
              ].map((tab) => (
                <button
                  key={tab}
                  className={s.button}
                  aria-pressed={section === tab}
                  onClick={() => setSection(tab)}
                >
                  {tab}
                </button>
              ))}
            </nav>
            <section hidden={section !== "Overview"} className={s.panel}>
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
                  key={history.revision}
                  defaultValue={board.tags.join(", ")}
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
                  key={history.revision}
                  defaultValue={board.designNotes.join("\n")}
                  onChange={(e) =>
                    setBoard({
                      ...board,
                      designNotes: e.target.value.split("\n").filter(Boolean),
                    })
                  }
                />
              </label>
            </section>
            <section hidden={section !== "Palette"} className={s.panel}>
              <div className={s.row}>
                <div>
                  <h2>Palette</h2>
                  <p className={s.muted}>
                    Brand roles—not semantic success or error colors.
                  </p>
                </div>
                <button
                  className={s.button}
                  onClick={() => {
                    setBoard(withVariations(board, variationsOf(initial)));
                    setErrors({});
                    setHex({});
                  }}
                >
                  <RotateCcw size={16} /> Reset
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
                      value={hex[role] ?? board.palette[role]}
                      onChange={(e) => setColor(role, e.target.value)}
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
                      className={css({
                        color: "#a8322a",
                        gridColumn: "2 / -1",
                      })}
                    >
                      {errors[role]}
                    </small>
                  )}
                </div>
              ))}
              <p className={s.muted}>
                Text/background contrast: <strong>{ratio.toFixed(2)}:1</strong>{" "}
                —{" "}
                {ratio >= 7
                  ? "AAA"
                  : ratio >= 4.5
                    ? "AA for normal text"
                    : ratio >= 3
                      ? "large text only"
                      : "fails WCAG text guidance"}
                .
              </p>
              <PaletteExplorer palette={board.palette} change={setColor} />
            </section>
            <section hidden={section !== "Typography"} className={s.panel}>
              <h2>Typography</h2>
              {section === "Typography" && (
                <Typography
                  value={board.typography}
                  change={(typography) => setBoard({ ...board, typography })}
                  sample={sample}
                  setSample={setSample}
                />
              )}
            </section>
            {section === "Style Guide" && (
              <StyleGuide
                board={board}
                change={(styleGuide) => setBoard({ ...board, styleGuide })}
              />
            )}
            {section === "Visual Language" && (
              <section className={s.panel}>
                <h2>Visual Language</h2>
                <VisualLanguage
                  board={board}
                  scenario={scenario}
                  change={(visualLanguage) =>
                    setBoard({ ...board, visualLanguage })
                  }
                  reset={() =>
                    setBoard({
                      ...board,
                      visualLanguage: initial.visualLanguage,
                    })
                  }
                />
              </section>
            )}
            {section === "JSON" && (
              <JsonTools
                board={{ ...board, updatedAt: initial.updatedAt }}
                invalid={invalid}
              />
            )}
            <section hidden={section !== "References"} className={s.panel}>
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
                <label className={s.field}>
                  <span className={s.row}>
                    <Upload size={16} /> Upload image
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy}
                    onChange={(e) => void upload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <button
                className={s.button}
                onClick={() =>
                  setBoard({
                    ...board,
                    references: [
                      ...board.references,
                      {
                        id: crypto.randomUUID(),
                        image: "",
                        title: "Source reference",
                        description: "",
                      },
                    ],
                  })
                }
              >
                <Plus size={16} /> Add source link
              </button>
              {!board.references.length && (
                <p className={s.muted}>
                  Upload an image or add a source-page link to get started.
                </p>
              )}
              <div className={s.refGrid}>
                {board.references.map((ref, index) => (
                  <article
                    key={ref.id}
                    className={css({
                      border: "1px solid",
                      borderColor: "line",
                      borderRadius: "10px",
                      overflow: "hidden",
                    })}
                  >
                    <ReferenceImage key={ref.image} reference={ref} expand />
                    <div className={s.row}>
                      <button
                        className={s.button}
                        aria-label={`Move ${ref.title} up`}
                        disabled={index === 0}
                        onClick={() =>
                          setBoard({
                            ...board,
                            references: moveReference(
                              board.references,
                              index,
                              -1,
                            ),
                          })
                        }
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        className={s.button}
                        aria-label={`Move ${ref.title} down`}
                        disabled={index === board.references.length - 1}
                        onClick={() =>
                          setBoard({
                            ...board,
                            references: moveReference(
                              board.references,
                              index,
                              1,
                            ),
                          })
                        }
                      >
                        <ArrowDown size={16} />
                      </button>
                    </div>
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
                      <input
                        aria-label="Source attribution"
                        className={s.input}
                        placeholder="Source attribution"
                        value={ref.attribution ?? ""}
                        onChange={(e) =>
                          updateRef(ref.id, { attribution: e.target.value })
                        }
                      />
                      {ref.sourceUrl && sourceUrl(ref.sourceUrl) && (
                        <a
                          href={ref.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink size={16} /> Open source page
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
                        <Trash2 size={16} /> Remove
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </fieldset>
          <div className={focused ? s.stack : s.preview}>
            <div className={s.row}>
              <button
                className={s.button}
                aria-pressed={focused}
                onClick={() => setFocused(!focused)}
              >
                {focused ? <Minimize2 size={16} /> : <Maximize2 size={16} />}{" "}
                {focused ? "Exit preview focus" : "Focus preview"}
              </button>
              <label>
                Preview scale{" "}
                <select
                  className={s.input}
                  value={zoom}
                  onChange={(e) => setZoom(e.target.value)}
                >
                  {["Fit", "75%", "100%"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className={s.field}>
              Preview scenario
              <select
                className={s.input}
                value={scenario}
                onChange={(event) =>
                  setScenario(event.target.value as Scenario)
                }
              >
                {Object.entries(scenarios).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button
              className={s.button}
              onClick={() => {
                setExpandedOpen(true);
                expanded.current?.showModal();
              }}
            >
              <Maximize2 size={16} /> Expand preview
            </button>
            <dialog
              ref={expanded}
              aria-label="Expanded preview"
              onClose={() => setExpandedOpen(false)}
              className={css({
                m: "auto",
                p: "4",
                w: "min(94vw, 1200px)",
                maxH: "94vh",
                bg: "surface",
                borderRadius: "lg",
                "&::backdrop": { bg: "#000a" },
              })}
            >
              <button
                className={s.button}
                onClick={() => expanded.current?.close()}
              >
                Close preview
              </button>
              {expandedOpen && (
                <Playground
                  palette={board.palette}
                  typography={board.typography}
                  visualLanguage={board.visualLanguage}
                  scenario={scenario}
                  sample={sample}
                  content={previewCopy}
                />
              )}
            </dialog>
            {!focused && (
              <PaletteVariations
                board={board}
                scenario={scenario}
                change={(set) => {
                  setBoard(withVariations(board, set));
                  setHex({});
                  setErrors({});
                }}
                reset={() => {
                  setBoard(withVariations(board, variationsOf(initial)));
                  setHex({});
                  setErrors({});
                }}
              />
            )}
            <details>
              <summary>Lobby preview content</summary>
              <div className={s.row}>
                {(
                  [
                    ["title", "Game name"],
                    ["players", "Player names (comma-separated)"],
                    ["cta", "Primary action label"],
                    ["room", "Room code"],
                  ] as const
                ).map(([key, label]) => (
                  <label className={s.field} key={key}>
                    {label}
                    <input
                      className={s.input}
                      value={previewCopy[key]}
                      maxLength={120}
                      onChange={(e) =>
                        setPreviewCopy({
                          ...previewCopy,
                          [key]: e.target.value,
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <button
                className={s.button}
                onClick={() => {
                  setPreviewCopy(previewDefaults);
                  setSample("");
                }}
              >
                Reset preview content
              </button>
            </details>
            <div className={css({ overflowX: "auto", minW: 0 })}>
              <div
                style={{
                  width: zoom === "Fit" ? "100%" : 820,
                  zoom: zoom === "75%" ? 0.75 : 1,
                }}
              >
                <Playground
                  content={previewCopy}
                  scenario={scenario}
                  palette={board.palette}
                  typography={board.typography}
                  visualLanguage={board.visualLanguage}
                  sample={sample}
                />
              </div>
            </div>
          </div>
        </div>
      )}
      <div
        className={css({
          position: "sticky",
          bottom: "3",
          display: "flex",
          justifyContent: "end",
          gap: "2",
          mt: "5",
          pointerEvents: "none",
        })}
      >
        <div
          className={css({
            display: "flex",
            gap: "2",
            pointerEvents: "auto",
            shadow: "panel",
            bg: "surface",
            borderRadius: "lg",
          })}
          role="group"
          aria-label="Edit history"
        >
          <button
            className={s.button}
            aria-label="Undo"
            title="Undo (Ctrl+Z or Cmd+Z)"
            disabled={busy || !history.past.length}
            onClick={() => travel("undo")}
          >
            <Undo2 size={16} />
          </button>
          <button
            className={s.button}
            aria-label="Redo"
            title="Redo (Ctrl+Y or Ctrl/Cmd+Shift+Z)"
            disabled={busy || !history.future.length}
            onClick={() => travel("redo")}
          >
            <Redo2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
