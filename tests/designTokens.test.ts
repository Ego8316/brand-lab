import { expect, test } from "bun:test";
import { defineConfig } from "@pandacss/dev";
import {
  designTokens,
  pandaTheme,
  tokenArtifact,
} from "../shared/designTokens";
import { newBoard } from "../shared/document";
import { variationsOf, withVariations } from "../shared/paletteVariations";
import { visualPresets } from "../shared/visualLanguage";

const board = {
  ...newBoard,
  name: "Board",
  id: "draft",
  createdAt: "",
  updatedAt: "",
  references: [
    {
      id: "private",
      image: "/local-assets/secret.png",
      title: "Personal image",
      description: "/private/path",
    },
  ],
};

test("token fixtures match stable JSON, CSS and Panda output and selected colors", () => {
  const set = variationsOf(board);
  const draft = {
    ...withVariations(board, {
      ...set,
      items: [
        ...set.items,
        {
          id: "alt",
          name: "Alternate",
          colors: { ...board.palette, primary: "#224466" },
        },
      ],
    }),
    visualLanguage: visualPresets["Chunky cartoon"],
  };
  const tokens = designTokens(draft, "alt");
  expect(tokens.colors.primary).toBe("#224466");
  expect(tokens.radii.surface).toBe("28px");
  expect(tokens.shadows.surface).toBe("6px 6px 0 #171717");
  const json = tokenArtifact(tokens, "json");
  expect(json.filename).toBe("brand-alt.tokens.json");
  expect(JSON.parse(json.text)).toEqual(tokens);
  const css = tokenArtifact(tokens, "css");
  expect(css.text.split("\n").slice(0, 7).join("\n")).toBe(`:root {
  --brand-color-text: #FFFFFF;
  --brand-color-background: #2C1464;
  --brand-color-primary: #224466;
  --brand-color-secondary: #35D9FF;
  --brand-color-accent: #FFE14D;
  --brand-color-outline: #171717;`);
  const panda = tokenArtifact(tokens, "panda");
  const config = defineConfig({ theme: pandaTheme(tokens) });
  expect(panda.text).toContain(
    JSON.stringify({ theme: config.theme }, null, 2),
  );
  expect(config.theme?.extend?.tokens?.colors?.brand).toMatchObject({
    primary: { value: "#224466" },
  });
  for (const format of ["json", "css", "panda"] as const) {
    const artifact = tokenArtifact(tokens, format);
    expect(artifact).toEqual(tokenArtifact(designTokens(draft, "alt"), format));
    expect(artifact.text).not.toMatch(
      /local-assets|Personal image|private\/path/,
    );
  }
});

test("rejects unsafe token values and uses font fallbacks", () => {
  const attack = "</style><script>alert(1)</script>";
  const tokens = designTokens(
    {
      ...board,
      typography: { heading: attack, body: "Lilita One", bodyWeight: 900 },
    },
    "default",
  );
  expect(tokens.typography.heading).toEqual({
    fallback: "system-ui, sans-serif",
    family: null,
    weight: 400,
  });
  expect(tokens.typography.body.weight).toBe(400);
  expect(tokenArtifact(tokens, "css").text).not.toContain(attack);
  expect(() =>
    designTokens(
      { ...board, palette: { ...board.palette, primary: "red; }" } },
      "default",
    ),
  ).toThrow("HEX");
  expect(() => designTokens(board, "../unsafe")).toThrow("variation");
});
