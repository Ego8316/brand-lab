import { AlertTriangle } from "lucide-react";
import {
  bestInk,
  contrastLevel,
  previewContrast,
} from "../shared/previewContrast";
import type { Scenario } from "../shared/preview";
import type { Palette, PaletteRole } from "../shared/types";
import { css } from "../styled-system/css";
import { s } from "./styles";
export function ContrastFeedback({
  palette,
  scenario,
  outlined,
  apply,
}: {
  palette: Palette;
  scenario: Scenario;
  outlined: boolean;
  apply: (role: PaletteRole, color: string) => void;
}) {
  const checks = previewContrast(palette, scenario, outlined);
  const warnings = checks.filter((check) => check.warning);
  const textPairs = checks.filter((check) => check.foreground === "text");
  const suggested = bestInk(textPairs.map((check) => check.background));
  return (
    <section aria-label="Preview contrast">
      <h3 className={s.label}>Preview contrast</h3>
      <p className={s.muted} role="status">
        {warnings.length
          ? `${warnings.length} ${warnings.length === 1 ? "pair needs" : "pairs need"} more contrast`
          : "All shown pairs meet their AA text thresholds"}
      </p>
      <ul className={css({ display: "grid", gap: "2", my: "2" })}>
        {checks.map((check) => (
          <li
            key={check.name}
            className={css({
              display: "grid",
              gridTemplateColumns: "minmax(0,1fr) auto",
              alignItems: "start",
              gap: "1 2",
              p: "2",
              bg: "canvas",
              borderRadius: "md",
              fontSize: "xs",
              "&[data-warning=true]": { bg: "#fff4df", color: "#6d3b00" },
            })}
            data-warning={check.warning}
          >
            <span className={s.row}>
              {check.warning && <AlertTriangle size={14} aria-hidden />}
              {check.name}
            </span>
            <strong>
              {(Math.floor(check.ratio * 100) / 100).toFixed(2)}:1
            </strong>
            <span>
              {contrastLevel(check.ratio)}
              {check.warning && check.foreground !== "text"
                ? ` · try ${bestInk([check.background])} ink`
                : ""}
            </span>
          </li>
        ))}
      </ul>
      {textPairs.some((check) => check.warning) &&
        palette.text !== suggested && (
          <button className={s.button} onClick={() => apply("text", suggested)}>
            Use {suggested} for Text
          </button>
        )}
      <p className={s.muted}>
        These checks cover the shown text pairs. Decorative colors are excluded.
      </p>
    </section>
  );
}
