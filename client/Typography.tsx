import { useState } from "react";
import { fonts, weights } from "../shared/document";
import type { MoodboardInput } from "../shared/types";
import { s } from "./styles";

export function Typography({
  value,
  change,
  sample,
  setSample,
}: {
  value: MoodboardInput["typography"];
  change: (value: MoodboardInput["typography"]) => void;
  sample?: string;
  setSample?: (value: string) => void;
}) {
  const [paragraph, setParagraph] = useState(
    "Invite your crew, pick a nickname and get comfortable.",
  );
  return (
    <div>
      {(["heading", "body"] as const).map((role) => {
        const key = `${role}Weight` as const;
        return (
          <div className={s.row} key={role}>
            <label className={s.field}>
              {role === "heading" ? "Heading font" : "Body font"}
              <select
                className={s.input}
                value={value[role]}
                onChange={(e) =>
                  change({ ...value, [role]: e.target.value, [key]: undefined })
                }
              >
                {fonts.map((font) => (
                  <option key={font}>{font}</option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              {role === "heading" ? "Heading weight" : "Body weight"}
              <select
                className={s.input}
                value={value[key] ?? 400}
                onChange={(e) =>
                  change({ ...value, [key]: Number(e.target.value) })
                }
              >
                {weights(value[role]).map((weight) => (
                  <option key={weight}>{weight}</option>
                ))}
              </select>
            </label>
          </div>
        );
      })}
      {setSample && (
        <>
          <label className={s.field}>
            Sample heading
            <input
              className={s.input}
              value={sample}
              onChange={(e) => setSample(e.target.value)}
            />
          </label>
          <label className={s.field}>
            Sample paragraph
            <textarea
              className={s.textarea}
              value={paragraph}
              onChange={(e) => setParagraph(e.target.value)}
            />
          </label>
          <h3
            style={{
              fontFamily: `"${value.heading}", sans-serif`,
              fontWeight: value.headingWeight ?? 400,
              fontSize: "2rem",
            }}
          >
            {sample || "Ready to play?"}
          </h3>
          <div
            style={{
              fontFamily: `"${value.body}", sans-serif`,
              fontWeight: value.bodyWeight ?? 400,
            }}
          >
            <p>{paragraph}</p>
            <span>Room code: 0123 / !? &amp; #</span>
            <br />
            <span className={s.button}>Join room</span>
          </div>
        </>
      )}
    </div>
  );
}
