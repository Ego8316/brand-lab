import { useRef, useState } from "react";
import { Expand, ImageOff, ExternalLink, X } from "lucide-react";
import { referenceImageStatus } from "../shared/workspace";
import { sourceUrl } from "../shared/document";
import type { ReferenceItem } from "../shared/types";
import { css } from "../styled-system/css";
import { s } from "./styles";

export function ReferenceImage({
  reference,
  expand = false,
}: {
  reference: ReferenceItem;
  expand?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const status = referenceImageStatus(reference.image, failed);
  if (status)
    return (
      <p className={s.row}>
        <ImageOff size={16} /> {status}
      </p>
    );
  const thumbnail = (
    <img
      className={s.refImage}
      src={reference.image}
      alt={reference.title}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
  if (!expand) return thumbnail;
  return (
    <>
      <button
        type="button"
        className={css({
          display: "block",
          w: "full",
          textAlign: "left",
          cursor: "zoom-in",
        })}
        aria-label={`Enlarge ${reference.title}`}
        onClick={() => dialog.current?.showModal()}
      >
        {thumbnail}
        <span className={s.row}>
          <Expand size={14} /> View image
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={reference.title}
        className={css({
          m: "auto",
          p: "4",
          maxW: "94vw",
          maxH: "94vh",
          bg: "surface",
          color: "ink",
          borderRadius: "lg",
          "&::backdrop": { bg: "#000a" },
        })}
      >
        <button className={s.button} onClick={() => dialog.current?.close()}>
          <X size={16} /> Close image
        </button>
        <figure>
          <img
            src={reference.image}
            alt={reference.title}
            className={css({
              maxW: "85vw",
              maxH: "68vh",
              objectFit: "contain",
            })}
          />
          <figcaption>
            <strong>{reference.title}</strong>
            <p>{reference.description}</p>
            {reference.attribution && <p>{reference.attribution}</p>}
            {reference.sourceUrl && sourceUrl(reference.sourceUrl) && (
              <a
                className={s.row}
                href={reference.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink size={16} /> View original source
              </a>
            )}
          </figcaption>
        </figure>
      </dialog>
    </>
  );
}
