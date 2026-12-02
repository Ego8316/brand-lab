import { useEffect, useState } from "react";
import type { Moodboard, MoodboardInput } from "../shared/types";
import {
  CircleHelp,
  Images,
  Plus,
  FileJson,
  PanelsTopLeft,
} from "lucide-react";
import { AssetWorkshop } from "./AssetWorkshop";
import { Compare } from "./Compare";
import { Columns2 } from "lucide-react";
import { Create } from "./Create";
import { api } from "./api";
import { Editor } from "./Editor";
import { Gallery } from "./Gallery";
import { s } from "./styles";

const inputOf = ({
  id: _id,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...input
}: Moodboard): MoodboardInput => input;

export default function App() {
  const [boards, setBoards] = useState<Moodboard[]>([]);
  const [selected, setSelected] = useState<Moodboard | null>(null);
  const [lastBoardId, setLastBoardId] = useState("");
  const [error, setError] = useState("");
  const [page, setPage] = useState<
    "gallery" | "scratch" | "json" | "help" | "compare" | "assets"
  >("gallery");
  const [examples, setExamples] = useState<Moodboard[]>([]);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  function navigate(next: typeof page) {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    setDirty(false);
    setSelected(null);
    setPage(next);
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    let active = true;
    Promise.all([api.list(), api.examples()]).then(
      ([items, samples]) => {
        if (active) {
          setBoards(items);
          setExamples(samples);
          setLoading(false);
        }
      },
      (cause: Error) => {
        if (active) {
          setError(cause.message);
          setLoading(false);
        }
      },
    );
    return () => {
      active = false;
    };
  }, []);
  function openBoard(board: Moodboard) {
    setLastBoardId(board.id);
    setSelected(board);
  }
  async function deleteBoard(id: string) {
    await api.remove(id);
    setBoards((items) => items.filter((item) => item.id !== id));
    setSelected(null);
    setDirty(false);
    setPage("gallery");
  }
  const duplicate = async (board: Moodboard) => {
    const copy = await api.create({
      ...inputOf(board),
      name: `${board.name.slice(0, 115)} copy`,
      references: board.references.map((ref) => ({
        ...ref,
        id: crypto.randomUUID(),
      })),
    });
    setBoards((items) => [...items, copy]);
    openBoard(copy);
    setDirty(false);
  };
  return (
    <div className={s.app}>
      <aside className={s.sidebar}>
        <strong className={s.brand}>Brand Lab</strong>
        <nav className={s.nav} aria-label="Primary">
          <button
            className={s.navButton}
            aria-current={
              !selected && ["gallery", "scratch", "json"].includes(page)
                ? "page"
                : undefined
            }
            onClick={() => navigate("gallery")}
          >
            <Images size={18} /> Moodboards
          </button>
          <button
            className={s.navButton}
            aria-current={selected ? "page" : undefined}
            disabled={!boards.length}
            onClick={() => {
              if (selected) return;
              const board =
                boards.find((item) => item.id === lastBoardId) ?? boards[0];
              if (board) openBoard(board);
            }}
          >
            <PanelsTopLeft size={18} /> Design Studio
          </button>
          <button
            className={s.navButton}
            aria-current={!selected && page === "compare" ? "page" : undefined}
            onClick={() => navigate("compare")}
          >
            <Columns2 size={18} /> Compare
          </button>
        </nav>
        <button
          className={`${s.navButton} ${s.helpNav}`}
          aria-label="Help"
          title="Help"
          onClick={() => navigate("help")}
        >
          <CircleHelp size={18} />
          <span className={s.desktopOnly}>Help</span>
        </button>
      </aside>
      <main className={s.main}>
        {error && (
          <div role="alert">
            {error} <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}
        {selected ? (
          <Editor
            key={selected.id}
            initial={selected}
            onBack={() => navigate(page === "compare" ? "compare" : "gallery")}
            onDirty={setDirty}
            onSave={async (board) => {
              const saved = await api.update(board.id, inputOf(board));
              setBoards((items) =>
                items.map((item) => (item.id === saved.id ? saved : item)),
              );
              setSelected(saved);
              setDirty(false);
              return saved;
            }}
            onDuplicate={duplicate}
            onDelete={deleteBoard}
            onAssets={() => navigate("assets")}
          />
        ) : page === "scratch" || page === "json" ? (
          <Create
            key={page}
            initialMode={page}
            examples={examples}
            cancel={() => navigate("gallery")}
            create={async (input) => {
              const board = await api.create(input);
              setBoards((items) => [...items, board]);
              openBoard(board);
            }}
            importBoards={async (document) => {
              const imported = await api.import(document);
              setBoards((items) => [...items, ...imported]);
              openBoard(imported[0]);
            }}
          />
        ) : page === "assets" ? (
          <AssetWorkshop
            onBack={() => {
              const board = boards.find((item) => item.id === lastBoardId);
              if (board) openBoard(board);
              else navigate("gallery");
            }}
            boards={boards}
            saveBoard={async (board) => {
              const saved = await api.update(board.id, inputOf(board));
              setBoards((items) =>
                items.map((item) => (item.id === saved.id ? saved : item)),
              );
            }}
          />
        ) : page === "compare" ? (
          <Compare boards={boards} open={openBoard} />
        ) : page === "help" ? (
          <section className={s.panel}>
            <h1 className={s.title}>Using Brand Lab</h1>
            <p>
              Open New Moodboard to start with a name, copy a bundled example,
              or import a JSON file or pasted document.
            </p>
            <p>
              Open Design Studio to edit Colors, Typography, or Shapes &
              Effects. Add images or source links under References. Open Manage
              local library there for advanced asset tasks.
            </p>
            <p>
              Export JSON and design tokens from the moodboard actions menu. In
              the import panel, preview and confirm to create new boards. Create
              with AI copies a prompt you can paste into an assistant.
            </p>
            <p>
              Back up the Git-ignored .brand-lab directory while the app is
              stopped. JSON carries portable image paths. Copy the matching
              files from local-assets separately to resolve missing images.
            </p>
            <button className={s.button} onClick={() => navigate("json")}>
              <FileJson size={16} /> Open import and example
            </button>
          </section>
        ) : (
          <>
            <header className={s.header}>
              <div>
                <h1 className={s.title}>Moodboards</h1>
                <p className={s.muted}>
                  Explore a visual direction or start a new one.
                </p>
              </div>
              <div className={s.row}>
                <button
                  className={s.primaryButton}
                  onClick={() => navigate("scratch")}
                >
                  <Plus size={16} /> Create moodboard
                </button>
                <button className={s.button} onClick={() => navigate("json")}>
                  <FileJson size={16} /> Import JSON
                </button>
              </div>
            </header>
            {loading ? (
              <p role="status">Loading moodboards…</p>
            ) : boards.length ? (
              <Gallery
                boards={boards}
                onSelect={openBoard}
                duplicate={(board) =>
                  void duplicate(board).catch((error) =>
                    setError(error.message),
                  )
                }
                remove={(board) => {
                  if (confirm(`Delete “${board.name}”?`))
                    void deleteBoard(board.id).catch((error) =>
                      setError(error.message),
                    );
                }}
              />
            ) : (
              <p>Create a moodboard to start exploring.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
