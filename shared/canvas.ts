export type Zoom = "Fit" | number;
export function canvasScale(available: number, zoom: Zoom, compact = false) {
  const width = Math.max(360, Math.min(compact ? 640 : 1000, available));
  return {
    width,
    scale:
      zoom === "Fit" ? Math.min(1, Math.max(0, available) / width) : zoom / 100,
  };
}
export function stepZoom(zoom: Zoom, fit: number, direction: -1 | 1) {
  const current = zoom === "Fit" ? Math.round(fit * 100) : zoom;
  return Math.max(25, Math.min(200, current + direction * 10));
}
