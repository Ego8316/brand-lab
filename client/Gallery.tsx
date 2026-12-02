import type { Moodboard } from "../shared/types";
import { s } from "./styles";

export function Gallery({
  boards,
  onSelect,
}: {
  boards: Moodboard[];
  onSelect: (board: Moodboard) => void;
}) {
  return (
    <div className={s.grid}>
      {boards.map((board) => (
        <article
          key={board.id}
          className={s.card}
          onClick={() => onSelect(board)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") onSelect(board);
          }}
          role="button"
          tabIndex={0}
          aria-label={`Edit ${board.name}`}
        >
          <div className={s.palette} aria-label="Color palette">
            {Object.values(board.palette).map((color) => (
              <span key={color} style={{ background: color, flex: 1 }} />
            ))}
          </div>
          <div className={s.cardBody}>
            <h2>{board.name}</h2>
            <p className={s.muted}>{board.description}</p>
            <div>
              {board.tags.map((tag) => (
                <span className={s.tag} key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <p className={s.muted}>
              {board.references.length} inspiration references
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
