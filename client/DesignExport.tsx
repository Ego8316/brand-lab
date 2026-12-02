import { useState } from "react";
import { ArrowLeft, Copy, Download } from "lucide-react";
import {
  designTokens,
  tokenArtifact,
  tokenFormats,
  type TokenFormat,
} from "../shared/designTokens";
import { variationsOf } from "../shared/paletteVariations";
import type { Moodboard } from "../shared/types";
import { s } from "./styles";

export function DesignExport({
  board,
  close,
}: {
  board: Moodboard;
  close: () => void;
}) {
  const set = variationsOf(board);
  const [variation, select] = useState(set.activeId);
  const [format, setFormat] = useState<TokenFormat>("json");
  const [status, setStatus] = useState("");
  let artifact: ReturnType<typeof tokenArtifact> | undefined;
  let error = "";
  try {
    artifact = tokenArtifact(designTokens(board, variation), format);
  } catch (cause) {
    error = (cause as Error).message;
  }
  async function deliver(download: boolean) {
    if (!artifact) return;
    try {
      if (download) {
        const url = URL.createObjectURL(
          new Blob([artifact.text], { type: artifact.mime }),
        );
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = artifact.filename;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else await navigator.clipboard.writeText(artifact.text);
      setStatus(
        download
          ? `Download requested for ${artifact.filename}.`
          : "Copied the displayed tokens.",
      );
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  }
  return (
    <section className={s.panel} aria-label="Export Design System">
      <button className={s.button} onClick={close}>
        <ArrowLeft size={16} /> Back to editor
      </button>
      <h2>Export Design System</h2>
      <p>
        Export brand tokens from the current editor draft, including unsaved
        changes. Choose the exact palette variation below. Add semantic success,
        warning, and error colors separately in the destination project.
      </p>
      <div className={s.row}>
        <label className={s.field}>
          Palette variation
          <select
            className={s.input}
            value={variation}
            onChange={(e) => {
              select(e.target.value);
              setStatus("");
            }}
          >
            {set.items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          Export format
          <select
            className={s.input}
            value={format}
            onChange={(e) => {
              setFormat(e.target.value as TokenFormat);
              setStatus("");
            }}
          >
            {Object.entries(tokenFormats).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {artifact && (
        <>
          <label className={s.field}>
            Exact output · {artifact.filename}
            <textarea
              className={s.textarea}
              aria-label="Exact token output"
              readOnly
              rows={16}
              value={artifact.text}
            />
          </label>
          <div className={s.row}>
            <button className={s.button} onClick={() => void deliver(false)}>
              <Copy size={16} /> Copy tokens
            </button>
            <button
              className={s.primaryButton}
              onClick={() => void deliver(true)}
            >
              <Download size={16} /> Download tokens
            </button>
          </div>
        </>
      )}
      <p role="status">{status}</p>
      <details>
        <summary>Use these tokens in another project</summary>
        <p>
          Import the CSS file into your global styles, or merge the Panda
          starter's <code>theme.extend.tokens</code> into your existing config.
          The JSON document can be read by a build script.
        </p>
        <p>
          Font names and weights use system fallbacks. For online families, add
          an optional Google Fonts CSS2 stylesheet for the selected normal
          weights. For offline use, supply licensed font files and keep their
          license notices. No font or image files are included.
        </p>
      </details>
    </section>
  );
}
