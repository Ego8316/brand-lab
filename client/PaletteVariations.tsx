import { useState } from "react";
import { Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  activeVariation,
  deleteVariation,
  paletteSuggestions,
  variationsOf,
  type PaletteVariations as VariationSet,
} from "../shared/paletteVariations";
import {
  paletteRoles,
  type Moodboard,
  type PaletteRole,
} from "../shared/types";
import { css } from "../styled-system/css";
import { Playground } from "./Playground";
import { scenarios, type Scenario } from "../shared/preview";
import { s } from "./styles";

export function PaletteVariations({
  board,
  change,
  reset,
  scenario,
}: {
  board: Moodboard;
  change: (set: VariationSet) => void;
  reset: () => void;
  scenario: Scenario;
}) {
  const set = variationsOf(board);
  const active = activeVariation(set);
  const [locked, setLocked] = useState<ReadonlySet<PaletteRole>>(new Set());
  const [compared, setCompared] = useState("");
  const [comparing, setComparing] = useState(false);
  const other =
    set.items.find((item) => item.id === compared && item.id !== active.id) ??
    set.items.find((item) => item.id !== active.id);
  function add(name: string, notes?: string) {
    const id = crypto.randomUUID();
    change({
      ...set,
      activeId: id,
      items: [
        ...set.items,
        { id, name: name.slice(0, 80), colors: { ...active.colors }, notes },
      ],
    });
  }
  return (
    <section className={s.panel} aria-label="Palette variations">
      <h2>Palette variations</h2>
      <div className={s.row}>
        {set.items.map((item) => (
          <button
            className={s.button}
            key={item.id}
            aria-pressed={item.id === active.id}
            onClick={() => change({ ...set, activeId: item.id })}
          >
            {item.name || "Untitled"} <Swatches palette={item.colors} />
          </button>
        ))}
      </div>
      <div className={s.row}>
        <button
          className={s.button}
          disabled={set.items.length >= 40}
          onClick={() => add(`Variation ${set.items.length + 1}`)}
        >
          <Plus size={16} /> New from active
        </button>
        <button
          className={s.button}
          disabled={set.items.length >= 40}
          onClick={() => add(`${active.name} copy`, active.notes)}
        >
          <Copy size={16} /> Duplicate variation
        </button>
        <button
          className={s.button}
          disabled={set.items.length <= 1}
          onClick={() => {
            if (confirm(`Delete ${active.name}?`))
              change(deleteVariation(set, active.id));
          }}
        >
          <Trash2 size={16} /> Delete variation
        </button>
        <button className={s.button} onClick={reset}>
          <RotateCcw size={16} /> Reset variations to saved
        </button>
      </div>
      <details>
        <summary>Variation details and suggestions</summary>
        <label className={s.field}>
          Variation name{" "}
          <input
            className={s.input}
            maxLength={80}
            value={active.name}
            onChange={(e) =>
              change({
                ...set,
                items: set.items.map((item) =>
                  item.id === active.id
                    ? { ...item, name: e.target.value }
                    : item,
                ),
              })
            }
          />
        </label>
        <label className={s.field}>
          Variation notes{" "}
          <textarea
            className={s.textarea}
            maxLength={1000}
            value={active.notes ?? ""}
            onChange={(e) =>
              change({
                ...set,
                items: set.items.map((item) =>
                  item.id === active.id
                    ? { ...item, notes: e.target.value }
                    : item,
                ),
              })
            }
          />
        </label>
        <fieldset>
          <legend>Lock roles for suggestions</legend>
          <div className={s.row}>
            {paletteRoles.map((role) => (
              <label key={role}>
                <input
                  type="checkbox"
                  checked={locked.has(role)}
                  onChange={(e) => {
                    const next = new Set(locked);
                    if (e.target.checked) next.add(role);
                    else next.delete(role);
                    setLocked(next);
                  }}
                />
                {role}
              </label>
            ))}
          </div>
        </fieldset>
        <p className={s.muted}>
          These suggestions are starting points. Check actual contrast after
          applying.
        </p>
        <div className={s.row}>
          {paletteSuggestions(active.colors, locked).map((suggestion) => (
            <button
              className={s.button}
              key={suggestion.name}
              onClick={() =>
                change({
                  ...set,
                  items: set.items.map((item) =>
                    item.id === active.id
                      ? { ...item, colors: suggestion.colors }
                      : item,
                  ),
                })
              }
            >
              Apply {suggestion.name} <Swatches palette={suggestion.colors} />
            </button>
          ))}
        </div>
      </details>
      {other && (
        <>
          <button
            className={s.button}
            aria-expanded={comparing}
            onClick={() => setComparing(!comparing)}
          >
            {comparing ? "Close variation comparison" : "Compare variations"}
          </button>
          {comparing && (
            <div className={s.stack}>
              <label>
                Compare with{" "}
                <select
                  className={s.input}
                  value={other.id}
                  onChange={(e) => setCompared(e.target.value)}
                >
                  {set.items
                    .filter((item) => item.id !== active.id)
                    .map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </label>
              <p>
                {scenarios[scenario]} · Both previews use the same typography.
              </p>
              <div
                className={css({
                  display: "grid",
                  gap: "3",
                  gridTemplateColumns: {
                    base: "1fr",
                    lg: "repeat(2, minmax(0, 1fr))",
                  },
                })}
              >
                {[active, other].map((item) => (
                  <div key={item.id}>
                    <h3>{item.name}</h3>
                    <Playground
                      palette={item.colors}
                      typography={board.typography}
                      visualLanguage={board.visualLanguage}
                      scenario={scenario}
                      interactive={false}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
function Swatches({ palette }: { palette: Moodboard["palette"] }) {
  return (
    <span
      className={css({
        display: "inline-flex",
        borderRadius: "sm",
        overflow: "hidden",
        border: "1px solid token(colors.line)",
      })}
      aria-hidden
    >
      {paletteRoles.map((role) => (
        <span
          key={role}
          className={css({ w: "3", h: "3" })}
          style={{ background: palette[role] }}
        />
      ))}
    </span>
  );
}
