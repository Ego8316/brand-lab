import { useState } from "react";
import { ArrowLeftRight, Copy, Pencil } from "lucide-react";
import { comparisonIds, scenarios, type Scenario } from "../shared/preview";
import { paletteRoles, type Moodboard } from "../shared/types";
import { css } from "../styled-system/css";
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
          <div className={s.row}>
            <label>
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
            <button
              className={s.button}
              onClick={() => select([ids[1], ids[0]])}
            >
              <ArrowLeftRight size={16} /> Swap sides
            </button>
          </div>
          <div
            className={css({
              display: "grid",
              gridTemplateColumns: {
                base: "1fr",
                lg: "repeat(2, minmax(0, 1fr))",
              },
              gap: "4",
            })}
          >
            {ids.map((id, index) => {
              const board = boards.find((item) => item.id === id);
              if (!board) return null;
              return (
                <article className={s.stack} key={index}>
                  <label>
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
                  <h2>{board.name}</h2>
                  <p>{board.tags.join(", ")}</p>
                  <p>
                    {board.typography.heading} / {board.typography.body}
                  </p>
                  <div className={s.row}>
                    {paletteRoles.map((role) => (
                      <button
                        className={s.button}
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
                        {role} {board.palette[role]} <Copy size={14} />
                      </button>
                    ))}
                  </div>
                  <button className={s.button} onClick={() => open(board)}>
                    <Pencil size={16} /> Edit {board.name}
                  </button>
                  <Playground
                    palette={board.palette}
                    typography={board.typography}
                    visualLanguage={board.visualLanguage}
                    scenario={scenario}
                    interactive={false}
                  />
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
