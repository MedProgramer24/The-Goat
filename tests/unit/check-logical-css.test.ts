import { describe, expect, it } from "vitest";
import { extractStringLiterals, findPhysicalDirection } from "../../scripts/check-logical-css.mjs";

const tokens = (src: string, ext: string) =>
  (findPhysicalDirection(src, ext) as { token: string }[]).map((f) => f.token);

describe("check-logical-css: Tailwind classes in code", () => {
  it.each([
    "ml-4",
    "mr-2",
    "pl-1",
    "pr-0",
    "left-0",
    "right-4",
    "-ml-2",
    "md:pl-6",
    "hover:text-left",
    "text-right",
    "float-left",
    "border-l",
    "border-r-2",
    "rounded-l-lg",
    "rounded-tr",
    "scroll-ml-4",
  ])("flags %s", (cls) => {
    expect(tokens(`<div className="${cls}" />`, ".tsx")).toEqual([cls]);
  });

  it.each([
    "ms-4",
    "me-2",
    "ps-1",
    "pe-0",
    "start-0",
    "end-4",
    "text-start",
    "border-s",
    "rounded-e-lg",
    "mx-auto",
    "px-4",
    "inset-x-0",
  ])("allows logical %s", (cls) => {
    expect(tokens(`<div className="${cls}" />`, ".tsx")).toEqual([]);
  });

  it("ignores prose in comments", () => {
    const src = "// Locales written right-to-left.\n/* margin-left notes, ml-4 */\nconst x = 1;";
    expect(tokens(src, ".ts")).toEqual([]);
  });

  it("reports the line of the offending string", () => {
    const found = findPhysicalDirection('const a = "ok";\nconst b = "pl-2";', ".ts");
    expect(found).toEqual([{ token: "pl-2", line: 2 }]);
  });

  it("extracts single, double and template literals", () => {
    const lits = extractStringLiterals("a('x'); b(\"y\"); c(`z`);") as { text: string }[];
    expect(lits.map((l) => l.text)).toEqual(["x", "y", "z"]);
  });
});

describe("check-logical-css: raw CSS", () => {
  it.each([
    "margin-left: 1rem;",
    "padding-right: 0;",
    "left: 0;",
    "text-align: right;",
    "float: left;",
    "border-left: 1px solid;",
  ])("flags `%s`", (decl) => {
    expect(tokens(`.a { ${decl} }`, ".css")).toHaveLength(1);
  });

  it.each(["margin-inline-start: 1rem;", "inset-inline-end: 0;", "text-align: start;"])(
    "allows `%s`",
    (decl) => {
      expect(tokens(`.a { ${decl} }`, ".css")).toEqual([]);
    },
  );

  it("ignores CSS comments", () => {
    expect(tokens("/* margin-left: 0 */ .a { color: red; }", ".css")).toEqual([]);
  });
});
