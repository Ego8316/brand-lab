import { useEffect, useState } from "react";
import {
  bundledCatalog,
  fontOptions,
  googleFontUrl,
  parseCatalog,
  type CatalogFont,
} from "../shared/fontCatalog";
import type { Moodboard } from "../shared/types";

const cacheKey = "brand-lab-font-catalog-v1";
function cachedCatalog(): CatalogFont[] {
  try {
    return parseCatalog(JSON.parse(localStorage.getItem(cacheKey) ?? "null"));
  } catch {
    return [];
  }
}
let pending: Promise<CatalogFont[]> | undefined;
function fetchCatalog() {
  pending ??= fetch("https://api.fontsource.org/v1/fonts?type=google", {
    signal: AbortSignal.timeout(8000),
  })
    .then(async (response) => {
      if (!response.ok) throw new Error("Font catalog unavailable");
      const raw: unknown = await response.json();
      const fonts = parseCatalog(raw);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(raw));
      } catch {
        /* Storage can be unavailable. */
      }
      return fonts;
    })
    .catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
  return pending;
}
export function useCatalog(enabled: boolean, attempt: number) {
  const [remote, setRemote] = useState(cachedCatalog);
  const [result, setResult] = useState<{ attempt: number; failed: boolean }>();
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchCatalog().then(
      (fonts) => {
        if (active) {
          setRemote(fonts);
          setResult({ attempt, failed: false });
        }
      },
      () => {
        if (active) setResult({ attempt, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [enabled, attempt]);
  const fonts = [
    ...bundledCatalog,
    ...remote.filter(
      (font) => !bundledCatalog.some((local) => local.family === font.family),
    ),
  ];
  return {
    fonts,
    loading: enabled && result?.attempt !== attempt,
    failed: enabled && result?.attempt === attempt && result.failed,
  };
}

const stylesheets = new Map<string, Promise<boolean>>();
function loadFont(catalog: CatalogFont[], family: string, weight: number) {
  const url = googleFontUrl(catalog, family, weight);
  if (!url)
    return Promise.resolve(
      bundledCatalog.some((font) => font.family === family),
    );
  const previous = stylesheets.get(url);
  if (previous) return previous;
  const loading = new Promise<boolean>((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    const fail = () => {
      clearTimeout(timer);
      link.remove();
      stylesheets.delete(url);
      resolve(false);
    };
    const timer = setTimeout(fail, 10000);
    link.onerror = fail;
    link.onload = () => {
      document.fonts
        .load(`${weight} 16px "${family}"`, "Brand Lab")
        .then((faces) => {
          if (!faces.length) {
            fail();
            return;
          }
          clearTimeout(timer);
          resolve(true);
        }, fail);
    };
    document.head.append(link);
  });
  stylesheets.set(url, loading);
  return loading;
}
export function useFont(family: string, weight?: number) {
  const [result, setResult] = useState<{ key: string; loaded: boolean }>();
  const local = bundledCatalog.some((font) => font.family === family);
  const key = `${family}:${weight ?? "default"}`;
  useEffect(() => {
    if (local) return;
    let active = true;
    const cached = cachedCatalog();
    const catalog = fontOptions(cached, family)
      ? Promise.resolve(cached)
      : fetchCatalog();
    catalog
      .then((fonts) => {
        const available = fontOptions(fonts, family)?.weights ?? [];
        return loadFont(
          fonts,
          family,
          weight ?? (available.includes(400) ? 400 : available[0]),
        );
      })
      .then(
        (loaded) => {
          if (active) setResult({ key, loaded });
        },
        () => {
          if (active) setResult({ key, loaded: false });
        },
      );
    return () => {
      active = false;
    };
  }, [family, key, local, weight]);
  return local
    ? "ready"
    : result?.key !== key
      ? "loading"
      : result.loaded
        ? "ready"
        : "unavailable";
}
export function usePreviewFonts(typography: Moodboard["typography"]) {
  const heading = useFont(typography.heading, typography.headingWeight ?? 400);
  const body = useFont(typography.body, typography.bodyWeight ?? 400);
  return heading === "unavailable" || body === "unavailable"
    ? "unavailable"
    : heading === "loading" || body === "loading"
      ? "loading"
      : "ready";
}
