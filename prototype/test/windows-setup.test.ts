import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const readRootFile = (name: string) => readFileSync(resolve(repositoryRoot, name), "utf8");

describe("Windows setup scripts", () => {
  it("clones the branch that actually contains the launcher scripts", () => {
    const setup = readRootFile("setup-windows.bat");
    const updater = readRootFile("update-windows.bat");
    expect(setup).toContain('set "PROJECT_BRANCH=chore/windows-local-setup"');
    expect(updater).toContain('set "PROJECT_BRANCH=chore/windows-local-setup"');
    expect(setup).toContain('call "%PROJECT_DIR%run-windows.bat"');
    expect(readRootFile("run-windows.bat")).toContain("npm run dev -- --open");
  });

  it("does not overwrite local changes during updates", () => {
    const updater = readRootFile("update-windows.bat");
    expect(updater).toContain("git status --porcelain");
    expect(updater).toContain("git pull --ff-only");
    expect(updater).toContain("The updater will not overwrite them.");
  });
});
