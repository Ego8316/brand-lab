import {
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { Ellipsis } from "lucide-react";
import { css } from "../styled-system/css";
import { s } from "./styles";

export function IconButton({
  label,
  danger,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      title={label}
      className={danger ? s.dangerIcon : s.icon}
    >
      {children}
      <span aria-hidden className={s.tooltip}>
        {label}
      </span>
    </button>
  );
}

export function Actions({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <div
      className={css({ position: "relative", flexShrink: 0 })}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className={s.icon}
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis size={20} />
      </button>
      {open && (
        <div
          id={id}
          className={css({
            position: "absolute",
            top: "full",
            right: "0",
            mt: "1",
            minW: "52",
            zIndex: "6",
            bg: "surface",
            border: "1px solid token(colors.line)",
            borderRadius: "lg",
            shadow: "panel",
            p: "1.5",
            display: "grid",
            gap: "1",
            "& button": { w: "full", justifyContent: "start" },
          })}
          onClick={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export type Zoom = "Fit" | "75%" | "100%";
export function CanvasZoom({
  zoom,
  change,
}: {
  zoom: Zoom;
  change: (zoom: Zoom) => void;
}) {
  return (
    <label className={s.toolbarField}>
      Zoom
      <select
        aria-label="Preview scale"
        className={s.input}
        value={zoom}
        onChange={(e) => change(e.target.value as Zoom)}
      >
        {(["Fit", "75%", "100%"] as const).map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  );
}
export function ZoomCanvas({
  zoom,
  children,
}: {
  zoom: Zoom;
  children: ReactNode;
}) {
  return (
    <div
      className={css({
        overflowX: "auto",
        minW: 0,
        borderRadius: "panel",
        bg: "canvas",
      })}
    >
      <div
        className={css({ mx: "auto" })}
        style={{
          width:
            zoom === "75%"
              ? "75%"
              : zoom === "100%"
                ? "max(100%, 640px)"
                : "100%",
        }}
      >
        {children}
      </div>
    </div>
  );
}
