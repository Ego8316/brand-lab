import { useState, type CSSProperties } from "react";
import type { Moodboard } from "../shared/types";
import { previewVariables } from "../shared/preview";
import { css } from "../styled-system/css";
import { s } from "./styles";

type Pair = Moodboard["typography"];
export function TypeSpecimen({
  palette,
  current,
  proposal,
  sample,
}: {
  palette: Moodboard["palette"];
  current: Pair;
  proposal: Pair | null;
  sample?: string;
}) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [long, setLong] = useState(false);
  const pair = proposal && !showCurrent ? proposal : current;
  return (
    <section aria-label="Typography specimen" className={s.stack}>
      <div className={s.toolbar}>
        {proposal && (
          <button
            className={s.button}
            aria-pressed={showCurrent}
            onClick={() => setShowCurrent(!showCurrent)}
          >
            {showCurrent ? "Show proposed pairing" : "Show current pairing"}
          </button>
        )}
        <button
          className={s.button}
          aria-pressed={long}
          onClick={() => setLong(!long)}
        >
          {long ? "Show short sample" : "Show long sample"}
        </button>
      </div>
      <div
        style={previewVariables(palette, pair) as CSSProperties}
        className={css({
          backgroundColor: "var(--preview-background)",
          color: "var(--preview-text)",
          fontFamily: "var(--preview-body)",
          fontWeight: "var(--preview-body-weight)",
          borderRadius: "panel",
          p: { base: "5", md: "8" },
          overflowWrap: "anywhere",
          "& h2, & h3": {
            fontFamily: "var(--preview-heading)",
            fontWeight: "var(--preview-heading-weight)",
          },
        })}
      >
        <p className={css({ fontSize: "sm", mb: "3" })}>
          {proposal && !showCurrent ? "Proposed pairing" : "Current pairing"} ·{" "}
          {pair.heading} / {pair.body}
        </p>
        <h2
          className={css({
            fontSize: { base: "4xl", md: "6xl" },
            lineHeight: "1.02",
            mb: "6",
          })}
        >
          {sample ||
            (long ? "The midnight arcade championship" : "Ready to play?")}
        </h2>
        <h3 className={css({ fontSize: "2xl", mb: "2" })}>Meet the players</h3>
        <p className={css({ maxW: "60ch", lineHeight: "1.65", mb: "4" })}>
          {long
            ? "Invite your crew, pick a nickname, and find out who can keep their cool as the clock ticks down. Every round brings a different challenge and a new chance to claim the top spot."
            : "Invite your crew and get ready for the next round."}
        </p>
        <div className={s.row}>
          <span
            className={css({
              bg: "var(--preview-primary)",
              color: "var(--preview-background)",
              borderRadius: "lg",
              px: "4",
              py: "2",
            })}
          >
            Join the game
          </span>
          <span>Nova · Mango · Pixel</span>
        </div>
        <p
          className={css({
            fontSize: "2xl",
            mt: "4",
            fontVariantNumeric: "tabular-nums",
          })}
        >
          01:30 · 2,450
        </p>
      </div>
    </section>
  );
}
