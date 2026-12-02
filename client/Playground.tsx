import {
  resolvePreviewContent,
  type PreviewContent,
} from "../shared/workspace";
import { useEffect, useState, type CSSProperties } from "react";
import type { Palette, MoodboardInput } from "../shared/types";
import { previewVariables, scenarios, type Scenario } from "../shared/preview";
import { usePreviewFonts } from "./fontLoader";
import { css } from "../styled-system/css";

function Lobby({
  sample,
  content,
  interactive,
}: {
  sample: string;
  content?: PreviewContent;
  interactive: boolean;
}) {
  const copy = resolvePreviewContent({
    ...content,
    title: content?.title || sample,
  });
  const [players, setPlayers] = useState(3);
  const [seconds, setSeconds] = useState(30);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running || seconds <= 0) return;
    const timer = setInterval(() => setSeconds((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [running, seconds]);
  return (
    <div>
      <div
        className={css({
          display: "flex",
          justifyContent: "space-between",
          gap: "4",
          alignItems: "start",
          mb: "8",
        })}
      >
        <div>
          <p className={css({ opacity: ".75", fontWeight: "650", mb: "1" })}>
            PARTY LOBBY
          </p>
          <h2
            className={css({
              fontSize: { base: "4xl", md: "5xl" },
              lineHeight: ".95",
              m: "0",
            })}
          >
            {copy.title}
          </h2>
          <p>Invite your crew, pick a nickname and get comfortable.</p>
        </div>
        <div
          className={css({
            p: "3 4",
            borderRadius: "14px",
            textAlign: "center",
            border: "2px solid currentColor",
          })}
        >
          <small>ROOM CODE</small>
          <strong
            className={css({
              display: "block",
              fontSize: "2xl",
              letterSpacing: ".1em",
            })}
          >
            {copy.room}
          </strong>
        </div>
      </div>
      <div
        className={css({
          display: "grid",
          gridTemplateColumns: { base: "1fr", sm: "repeat(2, 1fr)" },
          gap: "3",
          mb: "6",
        })}
      >
        {Array.from({ length: players }, (_, index) => (
          <div
            key={index}
            className={css({
              p: "4",
              borderRadius: "16px",
              display: "flex",
              alignItems: "center",
              gap: "3",
              bg: "rgba(255,255,255,.13)",
            })}
          >
            <span
              className={css({
                w: "44px",
                h: "44px",
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                fontWeight: "800",
              })}
              style={{
                background:
                  index % 2
                    ? "var(--preview-secondary)"
                    : "var(--preview-primary)",
                color: "var(--preview-background)",
              }}
            >
              {index + 1}
            </span>
            <strong>
              {copy.players[index] ??
                ["Nova", "Mango", "Pixel", "Bubbles"][index]}
            </strong>
          </div>
        ))}
      </div>
      <div
        className={css({
          display: "flex",
          flexWrap: "wrap",
          gap: "3",
          alignItems: "center",
        })}
      >
        <button
          disabled={!interactive}
          onClick={() => setPlayers((value) => (value === 4 ? 2 : value + 1))}
          className={css({
            border: "0",
            px: "5",
            py: "3",
            borderRadius: "999px",
            fontWeight: "800",
            cursor: "pointer",
          })}
          style={{
            background: "var(--preview-primary)",
            color: "var(--preview-background)",
          }}
        >
          {copy.cta}
        </button>
        <button
          disabled={!interactive}
          onClick={() => setRunning((value) => !value)}
          className={css({
            px: "5",
            py: "3",
            borderRadius: "999px",
            fontWeight: "800",
            cursor: "pointer",
            border: "2px solid currentColor",
            bg: "transparent",
          })}
        >
          {running ? "Pause" : "Start timer"}
        </button>
        <button
          disabled={!interactive}
          onClick={() => {
            setSeconds(30);
            setRunning(false);
          }}
          className={css({
            border: "0",
            bg: "transparent",
            color: "inherit",
            textDecoration: "underline",
            cursor: "pointer",
          })}
        >
          Reset
        </button>
        <strong
          className={css({
            ml: { sm: "auto" },
            fontSize: "3xl",
            px: "4",
            py: "2",
            borderRadius: "12px",
          })}
          style={{
            background: "var(--preview-accent)",
            color: "var(--preview-background)",
          }}
        >
          {seconds}s
        </strong>
      </div>
    </div>
  );
}
const action = css({
  bg: "var(--preview-primary)",
  color: "var(--preview-background)",
  borderRadius: "lg",
  p: "3",
  fontWeight: "700",
});
const heading = css({ fontSize: "3xl", mb: "4" });
function Selection({ interactive }: { interactive: boolean }) {
  const [game, setGame] = useState("");
  return (
    <>
      <h2 className={heading}>Pick your game</h2>
      <div className={css({ display: "grid", gap: "4" })}>
        {[
          ["Meteor Dash", "Dodge falling meteors and race to the finish."],
          ["Snack Stack", "Build the tallest tower before time runs out."],
        ].map(([title, description]) => (
          <article
            key={title}
            className={css({
              border: "2px solid var(--preview-secondary)",
              borderRadius: "lg",
              p: "4",
            })}
          >
            <h3>{title}</h3>
            <p>{description}</p>
            <button
              disabled={!interactive}
              className={action}
              onClick={() => setGame(title)}
            >
              {game === title ? "Selected" : "Select game"}
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
function Results({ interactive }: { interactive: boolean }) {
  const [replay, setReplay] = useState(false);
  return (
    <>
      <h2 className={heading}>Nova wins!</h2>
      <p>What a round. That was a new high score!</p>
      <strong
        className={css({
          display: "block",
          color: "var(--preview-accent)",
          fontSize: "5xl",
          my: "6",
        })}
      >
        2,450
      </strong>
      <button
        disabled={!interactive}
        className={action}
        onClick={() => setReplay(true)}
      >
        {replay ? "Replay ready" : "Replay"}
      </button>
    </>
  );
}
const previews = { lobby: Lobby, selection: Selection, results: Results };
export function Playground({
  palette,
  typography,
  sample = "",
  content,
  scenario = "lobby",
  interactive = true,
}: {
  palette: Palette;
  typography: MoodboardInput["typography"];
  sample?: string;
  content?: PreviewContent;
  scenario?: Scenario;
  interactive?: boolean;
}) {
  const fontStatus = usePreviewFonts(typography);
  const Preview = previews[scenario];
  return (
    <section
      aria-label={scenarios[scenario]}
      style={previewVariables(palette, typography) as CSSProperties}
      className={css({
        borderRadius: "2xl",
        p: { base: "4", md: "6" },
        minH: "420px",
        overflowWrap: "anywhere",
        color: "var(--preview-text)",
        bg: "var(--preview-background)",
        fontFamily: "var(--preview-body)",
        fontWeight: "var(--preview-body-weight)",
        "& :is(h2, h3)": {
          fontFamily: "var(--preview-heading)",
          fontWeight: "var(--preview-heading-weight)",
        },
      })}
    >
      {fontStatus === "unavailable" && (
        <small role="status">Online font unavailable. Using fallback.</small>
      )}
      <Preview sample={sample} content={content} interactive={interactive} />
    </section>
  );
}
