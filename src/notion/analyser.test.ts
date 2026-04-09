import type { PropertySchema } from "../types/index.js";
import { describe, expect, it, vi } from "vitest";
import { SchemaAnalyser, runSchemaAnalyser } from "./analyser.js";

const FIXTURE_SCHEMA: PropertySchema[] = [
  {
    id: "title",
    name: "Name",
    type: "title",
    description: null,
  },
  {
    id: "status",
    name: "Status",
    type: "status",
    description: null,
    options: [{ id: "done", name: "Done", color: "green", description: null }],
    groups: [{ id: "complete", name: "Complete", color: "green", optionIds: ["done"] }],
  },
  {
    id: "formula",
    name: "Health",
    type: "formula",
    description: null,
  },
];

describe("SchemaAnalyser", () => {
  it("caches analyser output by database id", async () => {
    const runner = vi.fn().mockResolvedValue([
      {
        propertyId: "title",
        name: "Name",
        propertyType: "title",
        editor: "TextEditor",
        readOnly: false,
      },
    ]);
    const analyser = new SchemaAnalyser({ runner });

    const first = await analyser.analyse("db_123", FIXTURE_SCHEMA);
    const second = await analyser.analyse("db_123", FIXTURE_SCHEMA);

    expect(first).toEqual(second);
    expect(runner).toHaveBeenCalledTimes(1);
  });

  it("runs the python analyser script and parses stdout", async () => {
    const configs = await runSchemaAnalyser(FIXTURE_SCHEMA);

    expect(configs).toEqual([
      {
        propertyId: "title",
        name: "Name",
        propertyType: "title",
        editor: "TextEditor",
        readOnly: false,
      },
      {
        propertyId: "status",
        name: "Status",
        propertyType: "status",
        editor: "StatusEditor",
        readOnly: false,
        options: [{ id: "done", name: "Done", color: "green" }],
        groups: [{ id: "complete", name: "Complete", color: "green", optionIds: ["done"] }],
      },
      {
        propertyId: "formula",
        name: "Health",
        propertyType: "formula",
        editor: "ReadOnlyEditor",
        readOnly: true,
      },
    ]);
  });
});
