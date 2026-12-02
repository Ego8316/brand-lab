import { useState } from "react";
import { Check, Search } from "lucide-react";
import { fontOptions, type CatalogFont } from "../shared/fontCatalog";
import type { MoodboardInput, Palette } from "../shared/types";
import { createPortal } from "react-dom";
import { TypeSpecimen } from "./TypeSpecimen";
import { newBoard } from "../shared/document";
import { useCatalog, useFont, usePreviewFonts } from "./fontLoader";

import { InspectorDialog } from "./StudioControls";
import { s } from "./styles";

type Pair = MoodboardInput["typography"];
function FontResult({
  font,
  choose,
}: {
  font: CatalogFont;
  choose: () => void;
}) {
  const status = useFont(
    font.family,
    font.weights.includes(400) ? 400 : font.weights[0],
  );
  return (
    <button
      type="button"
      className={s.button}
      onClick={choose}
      style={{
        fontFamily:
          status === "ready" ? `"${font.family}", sans-serif` : undefined,
      }}
    >
      {font.family}
      {status === "unavailable" ? " (fallback)" : ""}
    </button>
  );
}
export function Typography({
  value,
  change,
  sample,
  setSample,
  canvas,
  palette = newBoard.palette,
}: {
  value: Pair;
  change: (value: Pair) => void;
  sample?: string;
  setSample?: (value: string) => void;
  canvas?: HTMLElement | null;
  palette?: Palette;
}) {
  const [proposal, setProposal] = useState<Pair | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [role, setRole] = useState<"heading" | "body">("heading");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const { fonts, loading, failed } = useCatalog(attempt > 0, attempt);
  const pair = proposal ?? value;
  const status = usePreviewFonts(pair);
  const matches = fonts.filter(
    (font) =>
      font.family.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!category || font.category === category),
  );
  function update(next: Pair) {
    if (setSample) setProposal(next);
    else change(next);
  }
  return (
    <div className={s.stack}>
      <p className={s.muted}>
        Heading · {pair.heading}
        <br />
        Body · {pair.body}
      </p>
      <InspectorDialog title="Choose a font pairing" trigger="Browse fonts">
        <div className={s.row}>
          <button
            type="button"
            className={s.button}
            aria-pressed={role === "heading"}
            onClick={() => setRole("heading")}
          >
            Heading
          </button>
          <button
            type="button"
            className={s.button}
            aria-pressed={role === "body"}
            onClick={() => setRole("body")}
          >
            Body
          </button>
          <button
            type="button"
            className={s.button}
            disabled={loading}
            onClick={() => setAttempt(attempt + 1)}
          >
            <Search size={16} />{" "}
            {attempt ? "Refresh Google Fonts" : "Browse Google Fonts"}
          </button>
        </div>
        {loading && <p role="status">Loading Google Fonts catalog…</p>}
        {failed && (
          <p role="status">
            Catalog unavailable. Bundled and cached entries are still available.
          </p>
        )}
        <label className={s.field}>
          Search {role} fonts
          <input
            className={s.input}
            value={query}
            onChange={(event) => {
              setPage(0);
              setQuery(event.target.value);
            }}
          />
        </label>
        <div className={s.row}>
          {matches.slice(page * 6, page * 6 + 6).map((font) => (
            <FontResult
              key={font.family}
              font={font}
              choose={() =>
                update({
                  ...pair,
                  [role]: font.family,
                  [`${role}Weight`]: font.weights.includes(400)
                    ? undefined
                    : font.weights[0],
                })
              }
            />
          ))}
        </div>
        {!matches.length && <p>No matching fonts.</p>}
        {matches.length > 6 && (
          <div className={s.row}>
            <button
              type="button"
              className={s.button}
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Previous fonts
            </button>
            <span>
              {page + 1} / {Math.ceil(matches.length / 6)}
            </span>
            <button
              type="button"
              className={s.button}
              disabled={(page + 1) * 6 >= matches.length}
              onClick={() => setPage(page + 1)}
            >
              Next fonts
            </button>
          </div>
        )}
        <details className={s.advanced}>
          <summary>Weights and category</summary>
          {(["heading", "body"] as const).map((side) => {
            const key = `${side}Weight` as const;
            const weight = pair[key] ?? 400;
            const options = [
              ...new Set([
                ...(fontOptions(fonts, pair[side])?.weights ?? []),
                weight,
              ]),
            ].sort((a, b) => a - b);
            return (
              <label key={side} className={s.field}>
                {side === "heading" ? "Heading" : "Body"} weight · {pair[side]}
                <select
                  className={s.input}
                  value={weight}
                  onChange={(event) =>
                    update({ ...pair, [key]: Number(event.target.value) })
                  }
                >
                  {options.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            );
          })}
          <label className={s.field}>
            Font category
            <select
              className={s.input}
              value={category}
              onChange={(event) => {
                setPage(0);
                setCategory(event.target.value);
              }}
            >
              <option value="">All categories</option>
              {[...new Set(fonts.map((font) => font.category))]
                .sort()
                .map((item) => (
                  <option key={item}>{item}</option>
                ))}
            </select>
          </label>
        </details>
      </InspectorDialog>
      {status !== "ready" && (
        <p role="status">
          {status === "loading"
            ? "Loading preview fonts…"
            : "A preview font is unavailable. Using a fallback."}
        </p>
      )}
      {setSample && (
        <>
          <label className={s.field}>
            Sample game title
            <input
              className={s.input}
              value={sample}
              onChange={(event) => setSample(event.target.value)}
            />
          </label>
          {proposal && (
            <div className={s.row}>
              <button
                type="button"
                className={s.primaryButton}
                onClick={() => {
                  change(pair);
                  setProposal(null);
                }}
              >
                <Check size={16} /> Apply pairing
              </button>
              <button
                type="button"
                className={s.button}
                onClick={() => setProposal(null)}
              >
                Discard pairing
              </button>
            </div>
          )}
          {canvas &&
            createPortal(
              <TypeSpecimen
                palette={palette}
                current={value}
                proposal={proposal}
                sample={sample}
              />,
              canvas,
            )}
        </>
      )}
    </div>
  );
}
