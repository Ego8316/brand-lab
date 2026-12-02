import { useEffect, useRef, useState } from "react";
import type { Moodboard, MoodboardInput } from "../shared/types";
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
  const [error, setError] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    api.list().then(
      (items) => {
        if (active) setBoards(items);
      },
      (cause: Error) => {
        if (active) setError(cause.message);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  const duplicate = async (board: Moodboard) => {
    const copy = await api.create({
      ...inputOf(board),
      name: `${board.name} copy`,
      references: board.references.map((ref) => ({
        ...ref,
        id: crypto.randomUUID(),
      })),
    });
    setBoards((items) => [...items, copy]);
    setSelected(copy);
  };
  const importData = async (file?: File) => {
    if (!file) return;
    try {
      const items = await api.import(JSON.parse(await file.text()) as unknown);
      setBoards(items);
      setSelected(null);
    } catch (cause) {
      setError(`Import failed: ${(cause as Error).message}`);
    }
  };
  return (
    <div className={s.app}>
      <aside className={s.sidebar}>
        <strong className={s.brand}>Brand Lab</strong>
        <nav className={s.nav} aria-label="Primary">
          <button className={s.navButton} onClick={() => setSelected(null)}>
            Moodboards
          </button>
          <a
            className={s.navButton}
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
          >
            Open source ↗
          </a>
        </nav>
        <small>Local visual identity playground</small>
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
            onBack={() => setSelected(null)}
            onSave={async (board) => {
              const saved = await api.update(board.id, inputOf(board));
              setBoards((items) =>
                items.map((item) => (item.id === saved.id ? saved : item)),
              );
              setSelected(saved);
            }}
            onDuplicate={duplicate}
            onDelete={async (id) => {
              await api.remove(id);
              setBoards((items) => items.filter((item) => item.id !== id));
              setSelected(null);
            }}
          />
        ) : (
          <>
            <header className={s.header}>
              <div>
                <p className={s.eyebrow}>Visual identity workspace</p>
                <h1 className={s.title}>Explore without committing.</h1>
                <p className={s.muted}>
                  Collect a direction, tune its palette, then see it behave in a
                  real interface.
                </p>
              </div>
              <div className={s.row}>
                <a className={s.button} href="/api/export" download>
                  Export JSON
                </a>
                <button
                  className={s.button}
                  onClick={() => importRef.current?.click()}
                >
                  Import JSON
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json"
                  hidden
                  onChange={(e) => void importData(e.target.files?.[0])}
                />
                <button
                  className={s.button}
                  onClick={async () => {
                    if (
                      confirm(
                        "Replace local changes with bundled samples? Uploaded images are not deleted.",
                      )
                    ) {
                      const items = await api.reset();
                      setBoards(items);
                    }
                  }}
                >
                  Reset samples
                </button>
              </div>
            </header>
            <Gallery boards={boards} onSelect={setSelected} />
          </>
        )}
      </main>
    </div>
  );
}
