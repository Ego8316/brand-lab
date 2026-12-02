import {
  useId,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { Ellipsis, Minus, Plus, X } from "lucide-react";
import { css } from "../styled-system/css";
import { canvasScale, stepZoom, type Zoom } from "../shared/canvas";
export type { Zoom } from "../shared/canvas";
import { s } from "./styles";

export function IconButton({
  label,
  danger,
  ref,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  danger?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <button
      {...props}
      ref={ref}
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

export function CanvasZoom({
  zoom,
  change,
  fit = 1,
}: {
  zoom: Zoom;
  change: (zoom: Zoom) => void;
  fit?: number;
}) {
  const actual = zoom === "Fit" ? Math.round(fit * 100) : zoom;
  return (
    <div className={s.toolbar} role="group" aria-label="Canvas zoom">
      <IconButton
        label="Zoom out"
        disabled={actual <= 25}
        onClick={() => change(stepZoom(zoom, fit, -1))}
      >
        <Minus size={17} />
      </IconButton>
      <select
        aria-label="Preview scale"
        className={s.zoomSelect}
        value={zoom}
        onChange={(e) =>
          change(e.target.value === "Fit" ? "Fit" : Number(e.target.value))
        }
      >
        <option value="Fit">Fit</option>
        <option value={75}>75%</option>
        <option value={100}>100%</option>
        {typeof zoom === "number" && zoom !== 75 && zoom !== 100 && (
          <option value={zoom}>{zoom}%</option>
        )}
      </select>
      <IconButton
        label="Zoom in"
        disabled={actual >= 200}
        onClick={() => change(stepZoom(zoom, fit, 1))}
      >
        <Plus size={17} />
      </IconButton>
    </div>
  );
}
export function ZoomCanvas({
  zoom,
  children,
  compact = false,
  onFit,
}: {
  zoom: Zoom;
  children: ReactNode;
  compact?: boolean;
  onFit?: (fit: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(640);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width > 0) {
        setAvailable(width);
        onFit?.(canvasScale(width, "Fit", compact).scale);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [compact, onFit]);
  const { width, scale } = canvasScale(available, zoom, compact);
  return (
    <div ref={root} className={compact ? s.compareStage : s.stage}>
      <div className={s.stageTrack}>
        <div className={s.artboard} style={{ width, zoom: scale }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function InspectorDialog({
  title,
  trigger,
  children,
}: {
  title: string;
  trigger: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <>
      <button
        ref={button}
        type="button"
        className={s.button}
        onClick={() => dialog.current?.showModal()}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        className={s.inspectorDialog}
        aria-labelledby={id}
        onClose={() => button.current?.focus()}
      >
        <header className={s.compareHeading}>
          <h2 className={s.sectionTitle} id={id}>
            {title}
          </h2>
          <IconButton
            label="Close dialog"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </IconButton>
        </header>
        <div className={s.dialogBody}>{children}</div>
      </dialog>
    </>
  );
}
