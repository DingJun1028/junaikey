#!/usr/bin/env node
// TypeScript 7.1 snapshot precheck: base vs proposed diagnostics, in-memory only.
// Run from target project dir (typescript >=7.1 installed there).
// Input JSON: {rootFiles:[], files:{path:content}, proposed:{path:content}}
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const req = createRequire(resolve("package.json"));
const { API, ModuleKind, ModuleResolutionKind, ScriptTarget } = req("typescript/sync");
const { createFileSystemLayer, createFileSystemWithLib } = req("typescript/fs");
const input = JSON.parse(readFileSync(process.argv[2], "utf8"));
const abs = (p) => resolve(p);
const entries = (obj) => Object.entries(obj).map(([p, c]) => [abs(p), c]);
const opts = { strict: true, noEmit: true, target: ScriptTarget.ES2022, module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler, ...(input.compilerOptions ?? {}) };
const diags = (p) => [...p.getSyntacticDiagnostics(), ...p.getSemanticDiagnostics()];
using api = new API();
using before = api.createSnapshot({
  fileSystem: createFileSystemWithLib(entries(input.files)),
  createPrograms: [{ rootFiles: input.rootFiles.map(abs), compilerOptions: opts }],
});
using bp = before.operation.createdPrograms[0];
const base = diags(bp);
using after = before.update({ fileSystem: createFileSystemLayer(entries(input.proposed)), ensurePrograms: [bp.id] });
using ap = after.getProgram(bp.id);
if (!ap) throw new Error("updated program not found");
const proposed = diags(ap);
const baseCodes = new Set(base.map((d) => d.code));
const newCodes = [...new Set(proposed.map((d) => d.code).filter((c) => !baseCodes.has(c)))];
const pass = proposed.length <= base.length && newCodes.length === 0;
console.log(JSON.stringify({ base: base.length, proposed: proposed.length, newCodes, pass }));
process.exit(pass ? 0 : 1);
