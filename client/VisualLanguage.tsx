import { useState } from "react";
import { Check } from "lucide-react";
import {
  defaultVisual,
  featuredPresets,
  matchingPreset,
  visualVariables,
  visualOptions,
  visualPresets,
  type VisualLanguage as Settings,
} from "../shared/visualLanguage";
import type { Moodboard } from "../shared/types";
import type { Scenario } from "../shared/preview";
import { Playground } from "./Playground";
import { css } from "../styled-system/css";
import { InspectorDialog, IconButton } from "./StudioControls";
import { RotateCcw } from "lucide-react";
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
  const active = matchingPreset(current);
  const [comparison, setComparison] = useState("");
  return (
    <div className={s.stack}>
      <p className={s.muted}>
        {active ? `Preset · ${active.label}` : "Custom settings"}
      </p>
      <div
        className={css({
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0,1fr))",
          gap: "2",
        })}
      >
        {featuredPresets.map(({ key, label, description }) => {
          const variables = visualVariables(visualPresets[key]);
          return (
            <button
              key={key}
              className={css({
                display: "grid",
                textAlign: "left",
                gap: "2",
                minW: 0,
                p: "2",
                border: "1px solid token(colors.line)",
                borderRadius: "lg",
                cursor: "pointer",
                "&[aria-pressed=true]": {
                  borderColor: "focus",
                  boxShadow: "0 0 0 1px token(colors.focus)",
                },
              })}
              aria-pressed={active?.key === key}
              onClick={() => change(visualPresets[key])}
            >
              <span
                aria-hidden
                className={css({
                  display: "grid",
                  placeItems: "center",
                  bg: "canvas",
                  py: "3",
                  borderRadius: "md",
                })}
              >
                <span
                  style={{
                    borderRadius: variables["--visual-radius"],
                    border: variables["--visual-border"].replace(
                      "var(--preview-secondary)",
                      "#555",
                    ),
                    boxShadow: variables["--visual-shadow"].replace(
                      "var(--preview-secondary)",
                      "#555",
                    ),
                  }}
                  className={css({
                    display: "inline-grid",
                    placeItems: "center",
                    bg: "surface",
                    w: "72%",
                    h: "9",
                  })}
                >
                  <span
                    className={css({
                      display: "block",
                      h: "2",
                      w: "7",
                      bg: "ink",
                    })}
                    style={{
                      borderRadius:
                        visualPresets[key].radius === "bubbly"
                          ? "999px"
                          : variables["--visual-radius"],
                    }}
                  />
                </span>
              </span>
              <strong className={s.row}>
                {label}
                {active?.key === key && <Check size={14} />}
              </strong>
              <small className={s.muted}>{description}</small>
            </button>
          );
        })}
      </div>
      <div className={s.toolbar}>
        <InspectorDialog
          title="Customize shapes and effects"
          trigger="Customize details"
        >
          <div className={s.row}>
            {(Object.keys(visualOptions) as (keyof typeof visualOptions)[]).map(
              (key) => (
                <label className={s.field} key={key}>
                  {names[key]}
                  <select
                    className={s.input}
                    value={current[key]}
                    onChange={(e) =>
                      change({ ...current, [key]: e.target.value })
                    }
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
        </InspectorDialog>
        <IconButton label="Reset shapes to saved" onClick={reset}>
          <RotateCcw size={18} />
        </IconButton>
      </div>
      <InspectorDialog
        title="Design grammar and preset comparison"
        trigger="View examples and compare presets"
      >
        <p className={s.muted}>
          Design grammar uses the chosen outline, corner radius, shadow, and
          icon treatment. The preview below uses the active palette and
          typography.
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
      </InspectorDialog>
    </div>
  );
}
