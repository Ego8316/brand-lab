const options = {
  radius: ["square", "rounded", "bubbly"],
  outline: ["dark", "theme"],
  shadow: ["none", "soft", "hard"],
  direction: ["left", "right"],
  button: ["flat", "outlined", "raised"],
  motion: ["none", "subtle", "playful"],
  pattern: ["none", "dots"],
  icons: ["line", "badge"],
} as const;
export type VisualLanguage = {
  [K in keyof typeof options]: (typeof options)[K][number];
} & { borderWidth: number; offset: number };
export const defaultVisual: VisualLanguage = {
  radius: "rounded",
  outline: "theme",
  shadow: "soft",
  direction: "right",
  button: "flat",
  motion: "none",
  pattern: "none",
  icons: "line",
  borderWidth: 1,
  offset: 4,
};
export const visualPresets: Record<string, VisualLanguage> = {
  "Clean / flat": { ...defaultVisual, shadow: "none" },
  "Chunky Cartoon": {
    ...defaultVisual,
    outline: "dark",
    shadow: "hard",
    button: "raised",
    borderWidth: 4,
    offset: 6,
    icons: "badge",
  },
  "Bubble Pop": {
    ...defaultVisual,
    radius: "bubbly",
    button: "flat",
    motion: "playful",
  },
  "Arcade Minimal": { ...defaultVisual, shadow: "none", offset: 0 },
  "Chunky cartoon": {
    ...defaultVisual,
    radius: "bubbly",
    outline: "dark",
    shadow: "hard",
    button: "raised",
    motion: "playful",
    icons: "badge",
    borderWidth: 3,
    offset: 6,
  },
  "Neo-brutalist": {
    ...defaultVisual,
    radius: "square",
    outline: "dark",
    shadow: "hard",
    button: "outlined",
    motion: "subtle",
    pattern: "dots",
    borderWidth: 2,
    offset: 5,
  },
};
export const featuredPresets = [
  {
    key: "Chunky Cartoon",
    label: "Chunky Cartoon",
    description: "Bold borders and a hard shadow",
  },
  {
    key: "Bubble Pop",
    label: "Bubble Pop",
    description: "Soft panels and pill buttons",
  },
  {
    key: "Neo-brutalist",
    label: "Neo-Brutalist",
    description: "Square shapes and dark outlines",
  },
  {
    key: "Arcade Minimal",
    label: "Arcade Minimal",
    description: "Clean corners and a flat surface",
  },
] as const;
export function matchingPreset(settings: VisualLanguage) {
  return featuredPresets.find(({ key }) =>
    Object.entries(visualPresets[key]).every(
      ([name, value]) => settings[name as keyof VisualLanguage] === value,
    ),
  );
}
export const visualOptions = options;
export function validateVisual(value: unknown): VisualLanguage {
  if (value === undefined) return { ...defaultVisual };
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("visualLanguage must be an object");
  const input = value as Record<string, unknown>;
  const result = { ...defaultVisual };
  for (const name of Object.keys(options) as (keyof typeof options)[]) {
    const setting = input[name];
    if (setting === undefined) continue;
    if (
      typeof setting !== "string" ||
      !(options[name] as readonly string[]).includes(setting)
    )
      throw new Error(`Invalid visualLanguage.${name}`);
    Object.assign(result, { [name]: setting });
  }
  for (const [name, max] of [
    ["borderWidth", 6],
    ["offset", 12],
  ] as const) {
    const setting = input[name];
    if (setting === undefined) continue;
    if (
      typeof setting !== "number" ||
      !Number.isInteger(setting) ||
      setting < 0 ||
      setting > max
    )
      throw new Error(
        `visualLanguage.${name} must be an integer from 0 to ${max}`,
      );
    result[name] = setting;
  }
  return result;
}
export function visualVariables(value?: VisualLanguage, reducedMotion = false) {
  let settings: VisualLanguage;
  try {
    settings = validateVisual(value);
  } catch {
    settings = defaultVisual;
  }
  const outline =
    settings.outline === "dark" ? "#171717" : "var(--preview-secondary)";
  const shadow =
    settings.shadow === "hard"
      ? `${settings.direction === "left" ? -settings.offset : settings.offset}px ${settings.offset}px 0 ${outline}`
      : settings.shadow === "soft"
        ? "0 5px 16px #0003"
        : "none";
  return {
    "--visual-radius": { square: "0px", rounded: "14px", bubbly: "28px" }[
      settings.radius
    ],
    "--visual-border": `${settings.borderWidth}px solid ${outline}`,
    "--visual-shadow": shadow,
    "--visual-action-radius":
      settings.radius === "bubbly" && settings.button === "flat"
        ? "999px"
        : "var(--visual-radius)",
    "--visual-action-fill":
      settings.button === "outlined"
        ? "var(--preview-background)"
        : "var(--preview-primary)",
    "--visual-action-ink":
      settings.button === "outlined"
        ? "var(--preview-text)"
        : "var(--preview-background)",
    "--visual-action-shadow": settings.button === "raised" ? shadow : "none",
    "--visual-hover":
      reducedMotion || settings.motion === "none"
        ? "none"
        : settings.motion === "subtle"
          ? "translateY(-2px)"
          : "translateY(-4px) rotate(-2deg)",
    "--visual-pattern":
      settings.pattern === "dots"
        ? "radial-gradient(#8884 1px, transparent 1px)"
        : "none",
    "--visual-icon-bg":
      settings.icons === "badge" ? "var(--preview-accent)" : "transparent",
    "--visual-icon-ink":
      settings.icons === "badge" ? "var(--preview-background)" : "currentColor",
  };
}
