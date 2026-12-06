import { IndexedDbCareerStore } from "../src/career-store";
type State = { purseLakhs: number; signedPlayerIds: string[] };
const store = new IndexedDbCareerStore<State>();
const result = document.querySelector<HTMLOutputElement>("#result");
function finish(status: string, message: string) {
  if (!result) throw new Error("Missing browser test output element");
  result.dataset.status = status;
  result.textContent = message;
}
try {
  if (new URLSearchParams(location.search).get("mode") === "write") {
    await store.save({
      id: "selenium-career", schemaVersion: 1, engineVersion: "0.1.0",
      updatedAt: "2026-12-06T10:00:00.000Z",
      state: { purseLakhs: 12_000, signedPlayerIds: ["player-1", "player-2"] },
    });
    finish("saved", "CAREER_SAVE_WRITTEN");
  } else {
    const loaded = await store.load("selenium-career");
    const list = await store.list();
    if (!loaded || loaded.state.purseLakhs !== 12_000 ||
        loaded.state.signedPlayerIds.join(",") !== "player-1,player-2" ||
        !list.some(item => item.id === "selenium-career")) {
      throw new Error("Career save did not survive page navigation");
    }
    await store.delete("selenium-career");
    if (await store.load("selenium-career")) throw new Error("Career delete did not persist");
    finish("verified", "CAREER_STORE_SELENIUM_OK");
  }
} catch (error) {
  finish("failed", error instanceof Error ? error.message : String(error));
}
