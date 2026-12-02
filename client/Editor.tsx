import { useEffect, useRef, useState } from "react";
import type { Moodboard, PaletteRole, ReferenceItem } from "../shared/types";
import { isHexColor, normalizeHex, paletteRoles } from "../shared/types";
import { css } from "../styled-system/css";
import {
  ArrowLeft,
  Copy,
  CopyPlus,
  ChevronDown,
  Pencil,
  FileJson,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Expand,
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
import { ContrastFeedback } from "./ContrastFeedback";
import { InspectorDialog } from "./StudioControls";
import { PaletteExplorer } from "./PaletteExplorer";
import {
  Actions,
  CanvasZoom,
  IconButton,
  ZoomCanvas,
  type Zoom,
} from "./StudioControls";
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
  onAssets,
}: {
  initial: Moodboard;
  onDirty: (dirty: boolean) => void;
  onBack: () => void;
  onSave: (board: Moodboard) => Promise<Moodboard>;
  onDuplicate: (board: Moodboard) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAssets: () => void;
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
  const [section, setSection] = useState("Palette");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [typeCanvas, setTypeCanvas] = useState<HTMLDivElement | null>(null);
  const [gamePreview, setGamePreview] = useState(false);
  const [newReference, setNewReference] = useState("");
  const referenceInput = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [fit, setFit] = useState(1);
  const focusButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focused) return;
    function escape(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]")
      )
        return;
      setFocused(false);
      requestAnimationFrame(() => focusButton.current?.focus());
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [focused]);
  const expanded = useRef<HTMLDialogElement>(null);
  const [expandedOpen, setExpandedOpen] = useState(false);
  const [zoom, setZoom] = useState<Zoom>("Fit");
  const [previewCopy, setPreviewCopy] = useState(previewDefaults);
  const [scenario, setScenario] = useState<Scenario>("lobby");
  const [sample, setSample] = useState("");
  const [hex, setHex] = useState<Partial<Record<PaletteRole, string>>>({});
  const [failure, setFailure] = useState("");
  const [errors, setErrors] = useState<Partial<Record<PaletteRole, string>>>(
    {},
  );
  const invalid = Object.values(hex).some(
    (value) => value !== undefined && !normalizeHex(value),
  );
  const dirty =
    invalid || isDirty({ ...board, updatedAt: initial.updatedAt }, initial);
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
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
      data-studio-focus={focused ? "true" : undefined}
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
      <header className={s.studioHeader}>
        <div className={s.studioIdentity}>
          <IconButton
            label="Back to moodboards"
            disabled={busy}
            onClick={onBack}
          >
            <ArrowLeft size={18} />
          </IconButton>
          <div>
            <p className={s.eyebrow}>Design Studio</p>
            <h1 className={s.studioTitle}>{board.name}</h1>
            <p className={s.muted} role="status">
              {dirty ? "Unsaved changes" : "Saved locally"}
            </p>
          </div>
        </div>
        <div className={s.toolbar}>
          <div className={s.toolbar} role="group" aria-label="Edit history">
            <IconButton
              label="Undo (Ctrl+Z or Cmd+Z)"
              disabled={busy || !history.past.length}
              onClick={() => travel("undo")}
            >
              <Undo2 size={18} />
            </IconButton>
            <IconButton
              label="Redo (Ctrl+Y or Ctrl/Cmd+Shift+Z)"
              disabled={busy || !history.future.length}
              onClick={() => travel("redo")}
            >
              <Redo2 size={18} />
            </IconButton>
          </div>
          <Actions label="Moodboard actions">
            <button
              className={s.button}
              disabled={busy || invalid}
              onClick={() => {
                setFocused(false);
                setSection("Design Export");
              }}
            >
              <SlidersHorizontal size={16} /> Export Design System
            </button>
            <button className={s.button} onClick={() => setSection("JSON")}>
              <FileJson size={16} /> Moodboard JSON
            </button>
            <button
              className={s.button}
              disabled={busy || invalid}
              onClick={() =>
                void onDuplicate(board).catch((error) =>
                  setFailure(error.message),
                )
              }
            >
              <CopyPlus size={16} /> Duplicate
            </button>
            <button
              className={s.dangerButton}
              disabled={busy}
              onClick={() => {
                if (confirm(`Delete “${board.name}”?`))
                  void onDelete(board.id).catch((error) =>
                    setFailure(error.message),
                  );
              }}
            >
              <Trash2 size={16} /> Delete
            </button>
          </Actions>
          <button
            className={s.primaryButton}
            disabled={busy || invalid}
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
      </header>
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
        <DesignExport board={board} close={() => setSection("Palette")} />
      ) : section === "JSON" ? (
        <div className={s.stack}>
          <button className={s.button} onClick={() => setSection("Palette")}>
            <ArrowLeft size={16} /> Back to editor
          </button>
          <JsonTools
            board={{ ...board, updatedAt: initial.updatedAt }}
            invalid={invalid}
          />
        </div>
      ) : (
        <div className={focused || collapsed ? s.stack : s.studio}>
          <aside
            className={s.inspector}
            hidden={focused || collapsed}
            aria-label="Design inspector"
          >
            <button
              className={s.inspectorToggle}
              aria-expanded={inspectorOpen}
              aria-controls="studio-inspector"
              onClick={() => setInspectorOpen(!inspectorOpen)}
            >
              <SlidersHorizontal size={16} /> Inspector ·{" "}
              {(
                {
                  Palette: "Colors",
                  Overview: "Details",
                  "Visual Language": "Shapes & Effects",
                } as Record<string, string>
              )[section] ?? section}
              <ChevronDown size={16} />
            </button>
            <fieldset
              id="studio-inspector"
              className={inspectorOpen ? s.stack : s.inspectorCollapsed}
              disabled={busy}
            >
              <nav className={s.inspectorNav} aria-label="Editor sections">
                {(
                  [
                    ["Palette", "Colors"],
                    ["Typography", "Typography"],
                    ["Visual Language", "Shapes & Effects"],
                    ["References", "References"],
                    ["Overview", "Details"],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    className={s.inspectorTab}
                    aria-pressed={section === tab}
                    onClick={() => {
                      setSection(tab);
                      setGamePreview(false);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              <section
                data-inspector-panel
                hidden={section !== "Overview"}
                className={s.panel}
              >
                <h2 className={s.sectionTitle}>Details</h2>
                <label className={s.field}>
                  <span className={s.label}>Name</span>
                  <input
                    className={s.input}
                    value={board.name}
                    onChange={(e) =>
                      setBoard({ ...board, name: e.target.value })
                    }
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
              <section
                data-inspector-panel
                hidden={section !== "Palette"}
                className={s.panel}
              >
                <div className={s.row}>
                  <div>
                    <h2 className={s.sectionTitle}>Colors</h2>
                    <p className={s.muted}>
                      Set the background and text first. Use accent to draw
                      attention.
                    </p>
                  </div>
                  <IconButton
                    label="Reset colors to saved"
                    onClick={() => {
                      setBoard(withVariations(board, variationsOf(initial)));
                      setErrors({});
                      setHex({});
                    }}
                  >
                    <RotateCcw size={18} />
                  </IconButton>
                  <IconButton
                    label="Copy palette"
                    onClick={() =>
                      void copy(
                        JSON.stringify(board.palette, null, 2),
                        "Palette",
                      )
                    }
                  >
                    <Copy size={18} />
                  </IconButton>
                </div>
                {paletteRoles.map((role) => (
                  <div
                    className={css({
                      display: "grid",
                      gridTemplateColumns: "48px minmax(0, 1fr) 40px",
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
                        w: "48px",
                        h: "44px",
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
                        spellCheck={false}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (isHexColor(value.trim())) setColor(role, value);
                          else {
                            setHex((current) => ({
                              ...current,
                              [role]: value,
                            }));
                            setErrors((current) => ({
                              ...current,
                              [role]: undefined,
                            }));
                          }
                        }}
                        onBlur={(event) => {
                          if (hex[role] !== undefined)
                            setColor(role, event.target.value);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") event.currentTarget.blur();
                        }}
                      />
                    </label>
                    <IconButton
                      label={`Copy ${role}`}
                      onClick={() => void copy(board.palette[role], role)}
                    >
                      <Copy size={17} />
                    </IconButton>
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
                <ContrastFeedback
                  palette={board.palette}
                  scenario={scenario}
                  outlined={board.visualLanguage?.button === "outlined"}
                  apply={setColor}
                />
                <InspectorDialog
                  title="Advanced color controls"
                  trigger="Explore hue, saturation & lightness"
                >
                  <PaletteExplorer
                    palette={board.palette}
                    change={setColor}
                    expanded
                  />
                </InspectorDialog>
              </section>
              <section
                data-inspector-panel
                hidden={section !== "Typography"}
                className={s.panel}
              >
                <h2 className={s.sectionTitle}>Typography</h2>
                <p className={s.muted}>
                  Try a long heading to see how the pairing holds up.
                </p>
                {section === "Typography" && (
                  <Typography
                    value={board.typography}
                    change={(typography) => setBoard({ ...board, typography })}
                    sample={sample}
                    setSample={setSample}
                    canvas={typeCanvas}
                    palette={board.palette}
                  />
                )}
              </section>
              {section === "Overview" && (
                <details className={s.advanced}>
                  <summary>Style guide & prompts</summary>
                  <StyleGuide
                    board={board}
                    change={(styleGuide) => setBoard({ ...board, styleGuide })}
                  />
                </details>
              )}
              {section === "Visual Language" && (
                <section className={s.panel} data-inspector-panel>
                  <h2 className={s.sectionTitle}>Shapes &amp; Effects</h2>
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
              <section
                data-inspector-panel
                hidden={section !== "References"}
                className={s.panel}
              >
                <div className={s.stack}>
                  <div>
                    <h2 className={s.sectionTitle}>References</h2>
                    <p className={s.muted}>
                      Collect images and source links for this direction.
                    </p>
                  </div>
                  <button
                    className={s.primaryButton}
                    onClick={() => referenceInput.current?.click()}
                  >
                    <Upload size={16} /> Upload image
                  </button>
                  <input
                    ref={referenceInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(event) => {
                      void upload(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </div>
                <div className={s.toolbar}>
                  <button
                    className={s.button}
                    onClick={() => {
                      const id = crypto.randomUUID();
                      setNewReference(id);
                      setBoard({
                        ...board,
                        references: [
                          ...board.references,
                          {
                            id,
                            image: "",
                            title: "Source reference",
                            description: "",
                          },
                        ],
                      });
                    }}
                  >
                    <Plus size={16} /> Add source URL
                  </button>
                  <button className={s.button} onClick={onAssets}>
                    Manage local library
                  </button>
                </div>
                {!board.references.length && (
                  <p className={s.muted}>
                    Add images, logos, textures or screenshots that inspire this
                    visual direction.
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
                        <IconButton
                          label={`Move ${ref.title} up`}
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
                          <ArrowUp size={18} />
                        </IconButton>
                        <IconButton
                          label={`Move ${ref.title} down`}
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
                          <ArrowDown size={18} />
                        </IconButton>
                      </div>
                      <details
                        className={s.advanced}
                        open={ref.id === newReference || undefined}
                      >
                        <summary>
                          <Pencil size={14} />{" "}
                          {ref.title || "Reference details"}
                        </summary>
                        <div className={s.stack}>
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
                      </details>
                    </article>
                  ))}
                </div>
              </section>
            </fieldset>
          </aside>
          <div className={focused ? s.stack : s.canvas}>
            <div className={s.canvasToolbar}>
              <label className={s.toolbarField}>
                <select
                  className={s.input}
                  aria-label="Preview scenario"
                  value={scenario}
                  onChange={(event) => {
                    setScenario(event.target.value as Scenario);
                    setGamePreview(true);
                  }}
                >
                  {Object.entries(scenarios).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <CanvasZoom zoom={zoom} change={setZoom} fit={fit} />
              {!focused && (
                <span className={s.collapseDesktop}>
                  <IconButton
                    label={collapsed ? "Show inspector" : "Hide inspector"}
                    aria-expanded={!collapsed}
                    onClick={() => setCollapsed(!collapsed)}
                  >
                    {collapsed ? (
                      <PanelLeftOpen size={18} />
                    ) : (
                      <PanelLeftClose size={18} />
                    )}
                  </IconButton>
                </span>
              )}
              {section === "Typography" && (
                <button
                  className={s.button}
                  onClick={() => setGamePreview(!gamePreview)}
                >
                  {gamePreview ? "Type specimen" : "Game preview"}
                </button>
              )}
              <IconButton
                ref={focusButton}
                label={focused ? "Exit preview focus" : "Focus preview"}
                aria-pressed={focused}
                onClick={() => setFocused(!focused)}
              >
                {focused ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </IconButton>
              <IconButton
                label="Expand preview"
                onClick={() => {
                  setExpandedOpen(true);
                  expanded.current?.showModal();
                }}
              >
                <Expand size={18} />
              </IconButton>
            </div>
            <div hidden={section !== "Typography" || gamePreview}>
              <ZoomCanvas zoom={zoom} onFit={setFit}>
                <div ref={setTypeCanvas} />
              </ZoomCanvas>
            </div>
            <div hidden={section === "Typography" && !gamePreview}>
              <ZoomCanvas zoom={zoom} onFit={setFit}>
                <Playground
                  content={previewCopy}
                  scenario={scenario}
                  palette={board.palette}
                  typography={board.typography}
                  visualLanguage={board.visualLanguage}
                  sample={sample}
                />
              </ZoomCanvas>
            </div>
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
            {!focused && section === "Palette" && (
              <details className={s.advanced}>
                <summary>Palette variations</summary>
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
              </details>
            )}
            <details className={s.advanced}>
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
          </div>
        </div>
      )}
    </div>
  );
}
