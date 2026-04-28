import { spawn } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import ts from "typescript";

const projectRoot = new URL("..", import.meta.url).pathname;
const outputRoot = join(tmpdir(), "first-angular-project-unit-tests");
const files = ["src/app/task-board.ts", "src/app/task-board.spec.ts"];

await rm(outputRoot, { force: true, recursive: true });

for (const file of files) {
  const sourcePath = join(projectRoot, file);
  const source = await readFile(sourcePath, "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    },
    fileName: sourcePath,
    reportDiagnostics: true
  });

  const diagnostics = result.diagnostics ?? [];
  const blockingDiagnostics = diagnostics.filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
  if (blockingDiagnostics.length > 0) {
    for (const diagnostic of blockingDiagnostics) {
      console.error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
    }
    process.exit(1);
  }

  const outputPath = join(outputRoot, file.replace(/\.ts$/, ".js"));
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, result.outputText);
}

const testProcess = spawn(process.execPath, ["--test", join(outputRoot, "src/app/task-board.spec.js")], {
  stdio: "inherit"
});

testProcess.on("exit", (code) => {
  process.exit(code ?? 1);
});
