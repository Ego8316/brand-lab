import { useEffect, useState } from "react";
import type { Palette, MoodboardInput } from "../shared/types";
import { css } from "../styled-system/css";

export function Playground({
  palette,
  typography,
  sample,
}: {
  palette: Palette;
  typography: MoodboardInput["typography"];
  sample: string;
}) {
  const [players, setPlayers] = useState(3);
  const [seconds, setSeconds] = useState(30);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running || seconds <= 0) return;
    const timer = setInterval(() => setSeconds((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [running, seconds]);
  const box = css({
    borderRadius: "22px",
    p: { base: "5", md: "8" },
    overflow: "hidden",
    minH: "570px",
  });
  return (
    <section
      className={box}
      style={{
        color: palette.text,
        background: palette.background,
        fontFamily: `"${typography.body}", sans-serif`,
        fontWeight: typography.bodyWeight ?? 400,
      }}
    >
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
            style={{
              fontFamily: `"${typography.heading}", sans-serif`,
              fontWeight: typography.headingWeight ?? 400,
            }}
            className={css({
              fontSize: { base: "4xl", md: "5xl" },
              lineHeight: ".95",
              m: "0",
            })}
          >
            {sample || "Ready to play?"}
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
            PLAY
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
                background: index % 2 ? palette.secondary : palette.primary,
                color: palette.background,
              }}
            >
              {index + 1}
            </span>
            <strong>{["Nova", "Mango", "Pixel", "Bubbles"][index]}</strong>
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
          onClick={() => setPlayers((value) => (value === 4 ? 2 : value + 1))}
          className={css({
            border: "0",
            px: "5",
            py: "3",
            borderRadius: "999px",
            fontWeight: "800",
            cursor: "pointer",
          })}
          style={{ background: palette.primary, color: palette.background }}
        >
          Add player
        </button>
        <button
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
          style={{ background: palette.accent, color: palette.background }}
        >
          {seconds}s
        </strong>
      </div>
    </section>
  );
}
