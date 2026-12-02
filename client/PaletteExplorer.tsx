import { useState } from "react";
import { toHex, toHsl, variants } from "../shared/colors";
import {
  contrastRatio,
  paletteRoles,
  type Palette,
  type PaletteRole,
} from "../shared/types";
import { css } from "../styled-system/css";
import { s } from "./styles";
export function PaletteExplorer({
  palette,
  change,
  expanded,
}: {
  palette: Palette;
  expanded?: boolean;
  change: (role: PaletteRole, hex: string) => void;
}) {
  const [role, setRole] = useState<PaletteRole>("primary");
  const [grayHue, setGrayHue] = useState(0);
  const color = toHsl(palette[role]);
  const hsl = color.s ? color : { ...color, h: grayHue };
  return (
    <details className={s.stack} open={expanded || undefined}>
      <summary>Explore color variants</summary>
      <label className={s.field}>
        Color role
        <select
          className={s.input}
          value={role}
          onChange={(event) => setRole(event.target.value as PaletteRole)}
        >
          {paletteRoles.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      {(
        [
          ["h", "Hue", 359],
          ["s", "Saturation", 100],
          ["l", "Lightness", 100],
        ] as const
      ).map(([component, label, max]) => (
        <label key={component} className={s.field}>
          {label} · {Math.round(hsl[component])}
          <input
            type="range"
            max={max}
            value={Math.min(max, Math.round(hsl[component]))}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (component === "h") setGrayHue(value);
              change(role, toHex({ ...hsl, [component]: value }));
            }}
          />
        </label>
      ))}
      <div className={s.row}>
        {Object.entries(variants(hsl)).map(([label, hex]) => (
          <button
            key={label}
            className={s.button}
            onClick={() => change(role, hex)}
          >
            <span
              aria-hidden
              className={css({
                w: "4",
                h: "4",
                border: "1px solid token(colors.line)",
                borderRadius: "full",
              })}
              style={{ backgroundColor: hex }}
            />
            {label} {hex}
          </button>
        ))}
      </div>
      <p className={s.muted}>
        Contrast for the sample lobby foreground and fills. Decorative colors
        have different contrast needs.
      </p>
      <ul>
        {(["primary", "secondary", "accent"] as const).map((fill) => (
          <li key={fill}>
            Background-colored text on {fill}:{" "}
            {contrastRatio(palette.background, palette[fill]).toFixed(2)}:1
          </li>
        ))}
      </ul>
    </details>
  );
}
