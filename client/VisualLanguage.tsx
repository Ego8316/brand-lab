import { useState } from "react";
import { Sparkles } from "lucide-react";
import {
  defaultVisual,
  visualOptions,
  visualPresets,
  type VisualLanguage as Settings,
} from "../shared/visualLanguage";
import type { Moodboard } from "../shared/types";
import type { Scenario } from "../shared/preview";
import { Playground } from "./Playground";
import { css } from "../styled-system/css";
import { s } from "./styles";
const names = {
  radius: "Corner radius",
  outline: "Outline color",
  shadow: "Shadow style",
  direction: "Shadow direction",
  button: "Button treatment",
  motion: "Hover motion",
  pattern: "Pattern",
  icons: "Icon treatment",
};
export function VisualLanguage({
  board,
  scenario,
  change,
  reset,
}: {
  board: Moodboard;
  scenario: Scenario;
  change: (settings: Settings) => void;
  reset: () => void;
}) {
  const current = board.visualLanguage ?? defaultVisual;
  const [comparison, setComparison] = useState("");
  return (
    <div className={s.stack}>
      <div className={s.row}>
        {Object.entries(visualPresets).map(([name, settings]) => (
          <button
            className={s.button}
            key={name}
            onClick={() => change(settings)}
          >
            <Sparkles size={16} /> {name}
          </button>
        ))}
        <button className={s.button} onClick={reset}>
          Reset to saved
        </button>
      </div>
      <div className={s.row}>
        {(Object.keys(visualOptions) as (keyof typeof visualOptions)[]).map(
          (key) => (
            <label className={s.field} key={key}>
              {names[key]}
              <select
                className={s.input}
                value={current[key]}
                onChange={(e) => change({ ...current, [key]: e.target.value })}
              >
                {visualOptions[key].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          ),
        )}
      </div>
      {(
        [
          ["borderWidth", "Border width", 6],
          ["offset", "Hard shadow offset", 12],
        ] as const
      ).map(([key, label, max]) => (
        <label className={s.field} key={key}>
          {label} · {current[key]} px{" "}
          <input
            type="range"
            min={0}
            max={max}
            value={current[key]}
            onChange={(e) =>
              change({ ...current, [key]: Number(e.target.value) })
            }
          />
        </label>
      ))}
      <p className={s.muted}>
        Design grammar uses the chosen outline, corner radius, shadow, and icon
        treatment. The preview below uses the active palette and typography.
      </p>
      <Playground
        palette={board.palette}
        typography={board.typography}
        visualLanguage={current}
        grammar
      />
      <label className={s.field}>
        Compare current with a preset
        <select
          className={s.input}
          value={comparison}
          onChange={(e) => setComparison(e.target.value)}
        >
          <option value="">Choose a preset</option>
          {Object.keys(visualPresets).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      {comparison && (
        <div
          className={css({
            display: "grid",
            gridTemplateColumns: {
              base: "1fr",
              lg: "repeat(2, minmax(0, 1fr))",
            },
            gap: "3",
          })}
        >
          {(
            [
              ["Current", current],
              [comparison, visualPresets[comparison]],
            ] as const
          ).map(([name, visualLanguage]) => (
            <div key={name}>
              <h3>{name}</h3>
              <Playground
                palette={board.palette}
                typography={board.typography}
                visualLanguage={visualLanguage}
                scenario={scenario}
                interactive={false}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
