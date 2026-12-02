import type { Moodboard } from "../shared/types";
import { CopyPlus, Trash2 } from "lucide-react";
import { Actions } from "./StudioControls";
import { useState } from "react";
import { imagePath, sourceUrl } from "../shared/document";
import { usePreviewFonts } from "./fontLoader";
import { css } from "../styled-system/css";
import { s } from "./styles";

export function Gallery({
  boards,
  onSelect,
  duplicate,
  remove,
}: {
  boards: Moodboard[];
  onSelect: (board: Moodboard) => void;
  duplicate: (board: Moodboard) => void;
  remove: (board: Moodboard) => void;
}) {
  return (
    <div className={s.grid}>
      {boards.map((board) => (
        <article key={board.id} className={s.galleryCard}>
          <button
            className={s.cardHit}
            aria-label={`Edit ${board.name}`}
            onClick={() => onSelect(board)}
          />
          <CardHero
            key={board.references[0]?.image ?? "placeholder"}
            board={board}
          />
          <div className={s.palette} aria-label="Color palette">
            {Object.values(board.palette).map((color, index) => (
              <span key={index} style={{ background: color, flex: 1 }} />
            ))}
          </div>
          <div className={s.cardBody}>
            <div className={s.cardHeading}>
              <h2>{board.name}</h2>
              <Actions label={`Actions for ${board.name}`}>
                <button className={s.button} onClick={() => duplicate(board)}>
                  <CopyPlus size={16} /> Duplicate
                </button>
                <button
                  className={s.dangerButton}
                  onClick={() => remove(board)}
                >
                  <Trash2 size={16} /> Delete
                </button>
              </Actions>
            </div>
            <p className={s.muted}>{board.description}</p>
            <div>
              {board.tags.map((tag) => (
                <span className={s.tag} key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
function CardHero({ board }: { board: Moodboard }) {
  const [failed, setFailed] = useState(false);
  const reference = board.references.find((ref) => imagePath(ref.image));
  usePreviewFonts(board.typography);
  return (
    <div>
      <img
        alt={reference && !failed ? reference.title : ""}
        className={s.refImage}
        loading="lazy"
        src={reference && !failed ? reference.image : "/demo/toy-blocks.svg"}
        onError={() => setFailed(true)}
      />
      <div className={css({ px: "4", py: "2", overflowWrap: "anywhere" })}>
        <p
          style={{
            fontFamily: `"${board.typography.heading}", system-ui`,
            fontWeight: board.typography.headingWeight ?? 400,
            fontSize: "1.5rem",
          }}
        >
          Ready to play?
        </p>
        <p
          style={{
            fontFamily: `"${board.typography.body}", system-ui`,
            fontWeight: board.typography.bodyWeight ?? 400,
          }}
        >
          {board.typography.heading} / {board.typography.body}
        </p>
        {reference && (
          <p className={s.muted}>
            {reference.attribution ?? reference.title}{" "}
            {reference.sourceUrl && sourceUrl(reference.sourceUrl) && (
              <a
                href={reference.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className={s.cardLink}
              >
                Source
              </a>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
