import { useState } from "react";
import { ArrowLeftRight, Copy, Pencil } from "lucide-react";
import { comparisonIds, scenarios, type Scenario } from "../shared/preview";
import { paletteRoles, type Moodboard } from "../shared/types";
import { css } from "../styled-system/css";
import {
  CanvasZoom,
  IconButton,
  ZoomCanvas,
  type Zoom,
} from "./StudioControls";
import { Playground } from "./Playground";
import { s } from "./styles";

export function Compare({
  boards,
  open,
}: {
  boards: Moodboard[];
  open: (board: Moodboard) => void;
}) {
  const [selected, select] = useState<[string, string]>(["", ""]);
  const [scenario, setScenario] = useState<Scenario>("lobby");
  const [zoom, setZoom] = useState<Zoom>("Fit");
  const [fit, setFit] = useState(1);
  const [status, setStatus] = useState("");
  const ids = comparisonIds(
    boards.map((board) => board.id),
    selected,
  );
  return (
    <div className={s.stack}>
      <h1 className={s.title}>Compare moodboards</h1>
      {!boards.length ? (
        <p>Create a moodboard to start comparing.</p>
      ) : (
        <>
          <div className={s.canvasToolbar}>
            <label className={s.toolbarField}>
              Scenario{" "}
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
            <CanvasZoom zoom={zoom} change={setZoom} fit={fit} />
            <IconButton
              label="Swap sides"
              onClick={() => select([ids[1], ids[0]])}
            >
              <ArrowLeftRight size={18} />
            </IconButton>
          </div>
          <div
            className={css({
              display: "grid",
              gridTemplateColumns: {
                base: "1fr",
                md: "repeat(2, minmax(0, 1fr))",
              },
              gap: "4",
            })}
          >
            {ids.map((id, index) => {
              const board = boards.find((item) => item.id === id);
              if (!board) return null;
              return (
                <article className={s.comparePane} key={index}>
                  <div className={s.compareHeading}>
                    <label className={s.toolbarField}>
                      Moodboard {index === 0 ? "A" : "B"}
                      <select
                        className={s.input}
                        value={id}
                        onChange={(event) =>
                          select(
                            index === 0
                              ? [event.target.value, ids[1]]
                              : [ids[0], event.target.value],
                          )
                        }
                      >
                        {boards.map((item) => (
                          <option value={item.id} key={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <IconButton
                      label={`Edit ${board.name}`}
                      onClick={() => open(board)}
                    >
                      <Pencil size={18} />
                    </IconButton>
                  </div>
                  <ZoomCanvas compact zoom={zoom} onFit={setFit}>
                    <Playground
                      palette={board.palette}
                      typography={board.typography}
                      visualLanguage={board.visualLanguage}
                      scenario={scenario}
                      interactive={false}
                    />
                  </ZoomCanvas>
                  <p className={s.muted}>
                    {board.typography.heading} / {board.typography.body}
                  </p>
                  <div className={s.row}>
                    {paletteRoles.map((role) => (
                      <button
                        className={s.swatch}
                        aria-label={`Copy ${role} ${board.palette[role]}`}
                        title={`Copy ${role}`}
                        key={role}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              board.palette[role],
                            );
                            setStatus(`Copied ${board.palette[role]}`);
                          } catch {
                            setStatus("Clipboard unavailable.");
                          }
                        }}
                      >
                        <span
                          aria-hidden
                          className={css({
                            w: "3",
                            h: "3",
                            borderRadius: "full",
                            border: "1px solid token(colors.line)",
                          })}
                          style={{ backgroundColor: board.palette[role] }}
                        />
                        {board.palette[role]} <Copy size={12} />
                      </button>
                    ))}
                  </div>
                  <p className={s.muted}>{board.tags.join(" · ")}</p>
                </article>
              );
            })}
          </div>
          <p role="status">{status}</p>
        </>
      )}
    </div>
  );
}
