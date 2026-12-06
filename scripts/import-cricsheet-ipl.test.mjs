import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const importer = fileURLToPath(new URL("./import-cricsheet-ipl.mjs", import.meta.url));

test("imports season totals, non-striker dismissals and multi-team membership", async () => {
  const root = await mkdtemp(join(tmpdir(), "cricsheet-import-test-"));
  try {
    const matches = join(root, "matches");
    const output = join(root, "output", "player-seasons.json");
    await mkdir(matches, { recursive: true });

    const registry = {
      people: {
        "Alice Batter": "player-alice",
        "Bob Bowler": "player-bob",
        "Charlie Runner": "player-charlie",
      },
    };
    const firstMatch = {
      info: {
        season: "2007/08",
        dates: ["2008-04-18"],
        registry,
        players: {
          "Team Alpha": ["Alice Batter", "Charlie Runner"],
          "Team Beta": ["Bob Bowler"],
        },
      },
      innings: [{
        overs: [{
          deliveries: [{
            batter: "Alice Batter",
            bowler: "Bob Bowler",
            non_striker: "Charlie Runner",
            runs: { batter: 0, total: 0 },
            wickets: [{ player_out: "Charlie Runner", kind: "run out" }],
          }],
        }],
      }],
    };
    const secondMatch = {
      info: {
        season: "2007/08",
        dates: ["2008-04-19"],
        registry,
        players: {
          "Team Alpha": ["Alice Batter"],
          "Team Beta": ["Bob Bowler", "Charlie Runner"],
        },
      },
      innings: [],
    };
    const chaseOnWide = {
      info: {
        season: "2007/08",
        dates: ["2008-04-20"],
        registry,
        players: {
          "Team Alpha": ["Alice Batter", "Charlie Runner"],
          "Team Beta": ["Bob Bowler"],
        },
      },
      innings: [{
        overs: [{
          deliveries: [{
            batter: "Alice Batter",
            bowler: "Bob Bowler",
            non_striker: "Charlie Runner",
            runs: { batter: 0, total: 1 },
            extras: { wides: 1 },
          }],
        }],
      }],
    };
    const match2020 = {
      info: { season: "2020/21", dates: ["2020-09-19"], registry, players: { "Team Alpha": ["Alice Batter"] } },
      innings: [],
    };
    const match2021 = {
      info: { season: "2020/21", dates: ["2021-04-09"], registry, players: { "Team Alpha": ["Alice Batter"] } },
      innings: [],
    };
    await writeFile(join(matches, "001.json"), JSON.stringify(firstMatch));
    await writeFile(join(matches, "002.json"), JSON.stringify(secondMatch));
    await writeFile(join(matches, "003.json"), JSON.stringify(match2020));
    await writeFile(join(matches, "004.json"), JSON.stringify(match2021));
    await writeFile(join(matches, "005.json"), JSON.stringify(chaseOnWide));

    execFileSync(process.execPath, [importer, matches], {
      env: { ...process.env, CRICSHEET_OUTPUT_PATH: output },
      stdio: "pipe",
    });

    const data = JSON.parse(await readFile(output, "utf8"));
    assert.deepEqual(data.coverage, [2008, 2020, 2021]);
    assert.equal(data.playerSeasonRecords.find((record) => record.playerId === "player-alice" && record.season === 2020)?.matches, 1);
    assert.equal(data.playerSeasonRecords.find((record) => record.playerId === "player-alice" && record.season === 2021)?.matches, 1);
    const charlie = data.playerSeasonRecords.find((record) => record.playerId === "player-charlie");
    assert.ok(charlie);
    assert.equal(charlie.matches, 3);
    assert.deepEqual(charlie.teams, ["Team Alpha", "Team Beta"]);
    assert.equal(charlie.batting.innings, 2, "a non-striker who never faces a ball still records a batting innings");
    assert.equal(charlie.batting.dismissals, 1);
    assert.equal(charlie.batting.balls, 0);
    assert.equal(charlie.batting.average, 0);
    assert.equal(charlie.batting.strikeRate, null);

    const bob = data.playerSeasonRecords.find((record) => record.playerId === "player-bob");
    assert.ok(bob);
    assert.equal(bob.bowling.wickets, 0, "run outs must not be credited to the bowler");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
