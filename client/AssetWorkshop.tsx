import { useEffect, useState } from "react";
import { Images, Link2, Save, Trash2, Upload } from "lucide-react";
import {
  assetCategories,
  assetPath,
  assetUsers,
  attachAsset,
  detachAsset,
  filterAssets,
  type Category,
  type LocalAsset,
} from "../shared/assets";
import { sourceUrl } from "../shared/document";
import { defaultVisual } from "../shared/visualLanguage";
import type { Moodboard } from "../shared/types";
import { api } from "./api";
import { ReferenceImage } from "./ReferenceImage";
import { s } from "./styles";

export function AssetWorkshop({
  boards,
  saveBoard,
  onBack,
}: {
  boards: Moodboard[];
  onBack: () => void;
  saveBoard: (board: Moodboard) => Promise<void>;
}) {
  const [assets, setAssets] = useState<LocalAsset[]>([]);
  const [selected, setSelected] = useState<LocalAsset | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [selection, setSelection] = useState("");
  const [filterBoard, setFilterBoard] = useState("");
  const [feedback, setFeedback] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api.assets().then(
      (items) => {
        if (active) {
          setAssets(items);
          setReady(true);
        }
      },
      (error) => {
        if (active) {
          setReady(true);
          setFeedback(error.message);
        }
      },
    );
    return () => {
      active = false;
    };
  }, []);
  const board = boards.find((item) => item.id === selection) ?? boards[0];
  const users = selected ? assetUsers(boards, selected.id) : [];
  const attached = !!board && users.some((item) => item.id === board.id);
  const matches = filterAssets(assets, query, category).filter(
    (asset) =>
      !filterBoard ||
      assetUsers(boards, asset.id).some((item) => item.id === filterBoard),
  );
  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    try {
      await action();
      setFeedback(success);
    } catch (error) {
      setFeedback((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function image(asset: LocalAsset, expand = false) {
    return (
      <ReferenceImage
        key={asset.id}
        expand={expand}
        reference={{
          id: asset.id,
          title: asset.title,
          description: asset.description,
          attribution: asset.credit,
          sourceUrl: asset.source,
          image: assetPath(asset.id),
        }}
      />
    );
  }
  return (
    <div className={s.stack}>
      <button className={s.button} onClick={onBack}>
        Back to Design Studio
      </button>
      <h1 className={s.title}>
        <Images size={22} /> Asset workshop
      </h1>
      <div className={s.row}>
        <label className={s.field}>
          <span className={s.row}>
            <Upload size={16} /> Upload image
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file)
                void run(async () => {
                  const { url } = await api.upload(file);
                  const items = await api.assets();
                  setAssets(items);
                  setSelected(
                    items.find((asset) => assetPath(asset.id) === url) ?? null,
                  );
                }, "Image uploaded.");
            }}
          />
        </label>
        <label className={s.field}>
          Search name or tag
          <input
            className={s.input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className={s.field}>
          Filter category
          <select
            className={s.input}
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | "")}
          >
            <option value="">All categories</option>
            {assetCategories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          Filter moodboard
          <select
            className={s.input}
            value={filterBoard}
            onChange={(e) => setFilterBoard(e.target.value)}
          >
            <option value="">All moodboards</option>
            {boards.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status">{feedback || (!ready ? "Loading local assets…" : "")}</p>
      {ready && !matches.length && <p>No matching local assets.</p>}
      <div className={s.grid}>
        {matches.map((asset) => (
          <button
            className={s.card}
            key={asset.id}
            aria-pressed={selected?.id === asset.id}
            disabled={busy}
            onClick={() => setSelected(asset)}
          >
            {image(asset)}
            <div className={s.cardBody}>
              <strong>{asset.title}</strong>
              <p>{asset.category}</p>
              {asset.missing && <p>Local file missing</p>}
            </div>
          </button>
        ))}
      </div>
      {selected && (
        <section className={s.panel} aria-label="Asset details">
          <div className={s.twoCol}>
            <div>{image(selected, true)}</div>
            <fieldset disabled={busy}>
              <h2>{selected.title}</h2>
              {selected.source && sourceUrl(selected.source) && (
                <a href={selected.source} target="_blank" rel="noreferrer">
                  Original source
                </a>
              )}
              {(
                [
                  ["title", "Title"],
                  ["description", "Description"],
                  ["credit", "Artist or credit"],
                  ["source", "Source URL"],
                  ["licensing", "License and usage note"],
                  ["prompt", "Generation prompt"],
                  ["tool", "Model or tool"],
                ] as const
              ).map(([key, label]) => (
                <label className={s.field} key={key}>
                  {label}
                  <input
                    className={s.input}
                    value={selected[key]}
                    onChange={(e) =>
                      setSelected({ ...selected, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
              <label className={s.field}>
                Tags (comma-separated)
                <input
                  key={selected.id}
                  className={s.input}
                  defaultValue={selected.tags.join(", ")}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      tags: e.target.value
                        .split(",")
                        .map((tag) => tag.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </label>
              <label className={s.field}>
                Category
                <select
                  className={s.input}
                  value={selected.category}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      category: e.target.value as Category,
                    })
                  }
                >
                  {assetCategories.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <button
                className={s.button}
                onClick={() =>
                  void run(async () => {
                    await api.saveAsset(selected.id, selected);
                    const items = await api.assets();
                    setAssets(items);
                    setSelected(
                      items.find((item) => item.id === selected.id) ?? null,
                    );
                  }, "Asset metadata saved.")
                }
              >
                <Save size={16} /> Save asset metadata
              </button>
            </fieldset>
          </div>
          <p>
            Used by:{" "}
            {users.map((item) => item.name).join(", ") || "No moodboards"}
          </p>
          {board && (
            <div className={s.stack}>
              <label>
                Assign to moodboard{" "}
                <select
                  className={s.input}
                  disabled={busy}
                  value={board.id}
                  onChange={(e) => setSelection(e.target.value)}
                >
                  {boards.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className={s.row}>
                {Object.entries(board.palette).map(([role, hex]) => (
                  <span key={role} className={s.tag}>
                    <span
                      aria-hidden
                      style={{
                        background: hex,
                        width: 12,
                        height: 12,
                        marginRight: 4,
                        border: "1px solid #888",
                      }}
                    />
                    {role} {hex}
                  </span>
                ))}
              </div>
              <p>
                {board.typography.heading} / {board.typography.body} ·{" "}
                {(board.visualLanguage ?? defaultVisual).radius} corners ·{" "}
                {(board.visualLanguage ?? defaultVisual).shadow} shadow
              </p>
              <button
                className={s.button}
                disabled={busy}
                onClick={() => {
                  if (
                    attached &&
                    !confirm(
                      `Detach this asset from ${board.name}? The image file will remain.`,
                    )
                  )
                    return;
                  void run(
                    () =>
                      saveBoard(
                        attached
                          ? detachAsset(board, selected.id)
                          : attachAsset(board, selected),
                      ),
                    attached
                      ? "Asset detached. File retained."
                      : "Asset attached.",
                  );
                }}
              >
                <Link2 size={16} />{" "}
                {attached ? "Detach from moodboard" : "Attach to moodboard"}
              </button>
            </div>
          )}
          <button
            className={s.dangerButton}
            disabled={busy || !!users.length}
            onClick={() => {
              if (
                confirm(
                  "Permanently delete the local image file and its metadata?",
                )
              )
                void run(async () => {
                  await api.deleteAsset(selected.id);
                  setAssets((items) =>
                    items.filter((item) => item.id !== selected.id),
                  );
                  setSelected(null);
                }, "Local asset deleted.");
            }}
          >
            <Trash2 size={16} /> Delete local file and metadata
          </button>
          {!!users.length && (
            <p>
              Detach this asset from every moodboard before deleting its file.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
