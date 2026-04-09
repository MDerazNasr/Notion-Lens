import { spawn } from "node:child_process";
import path from "node:path";
import type { PropertyGroup, PropertyOption, PropertySchema } from "../types/index.js";

export type CellEditorType =
  | "TextEditor"
  | "NumberEditor"
  | "SelectEditor"
  | "MultiSelectEditor"
  | "StatusEditor"
  | "DateEditor"
  | "CheckboxEditor"
  | "PersonEditor"
  | "ReadOnlyEditor";

export type CellEditorConfig = {
  propertyId: string;
  name: string;
  propertyType: string;
  editor: CellEditorType;
  readOnly: boolean;
  options?: PropertyOption[];
  groups?: PropertyGroup[];
};

type CellEditorConfigList = {
  configs: CellEditorConfig[];
};

type RunSchemaAnalyser = (schema: PropertySchema[]) => Promise<CellEditorConfig[]>;

type SchemaAnalyserOptions = {
  runner?: RunSchemaAnalyser;
};

const ANALYSER_SCRIPT_PATH = path.resolve(
  process.cwd(),
  "schema-analyser",
  "analyser.py",
);

export class SchemaAnalyser {
  private readonly cache = new Map<string, CellEditorConfig[]>();
  private readonly runner: RunSchemaAnalyser;

  constructor(options: SchemaAnalyserOptions = {}) {
    this.runner = options.runner ?? runSchemaAnalyser;
  }

  async analyse(
    databaseId: string,
    schema: PropertySchema[],
  ): Promise<CellEditorConfig[]> {
    const cached = this.cache.get(databaseId);

    if (cached) {
      return cached;
    }

    const configs = await this.runner(schema);
    this.cache.set(databaseId, configs);
    return configs;
  }

  clear(databaseId?: string): void {
    if (databaseId) {
      this.cache.delete(databaseId);
      return;
    }

    this.cache.clear();
  }
}

export async function runSchemaAnalyser(
  schema: PropertySchema[],
): Promise<CellEditorConfig[]> {
  const payload = JSON.stringify(schema);

  return new Promise((resolve, reject) => {
    const child = spawn("python3", [ANALYSER_SCRIPT_PATH], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      reject(error);
    });

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr.trim() || `Schema analyser exited with code ${code}.`));
        return;
      }

      try {
        const parsed = JSON.parse(stdout) as CellEditorConfigList;
        resolve(parsed.configs);
      } catch (error) {
        reject(error);
      }
    });

    child.stdin.end(payload);
  });
}

export function createSchemaAnalyser(): SchemaAnalyser {
  return new SchemaAnalyser();
}
