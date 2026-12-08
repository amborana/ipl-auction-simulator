import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { chromium } from "playwright";

// @AC-SAVE-001
const baseUrl = "http://127.0.0.1:4175/";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4175", "--strictPort"], { stdio: "ignore" });
const options = new chrome.Options().setChromeBinaryPath(chromium.executablePath())
  .addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
let driver;
try {
  driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  await driver.manage().setTimeouts({ pageLoad: 20_000, implicit: 0 });
  let loaded = false, lastError;
  for (let attempt = 0; attempt < 20 && !loaded; attempt += 1) {
    try { await driver.get(baseUrl); loaded = true; }
    catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  if (!loaded) throw lastError ?? new Error("Vite server did not become available");
  await driver.wait(until.elementLocated(By.css("body")), 15_000);
  const futureSave = {
    id: "selenium-future-career", schemaVersion: 99, engineVersion: "99.0.0",
    updatedAt: "2026-12-08T12:00:00.000Z",
    state: { futurePayload: { marker: "must-remain-untouched" } },
  };
  await driver.executeAsyncScript((record, done) => {
    const request = indexedDB.open("ipl-franchise-manager", 2);
    request.onerror = () => done(request.error?.message ?? "database open failed");
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("careers", "readwrite");
      transaction.objectStore("careers").put(record);
      transaction.oncomplete = () => { db.close(); done(null); };
      transaction.onerror = () => { const message = transaction.error?.message ?? "write failed"; db.close(); done(message); };
    };
  }, futureSave);
  const seeded = await driver.executeAsyncScript((done) => {
    const request = indexedDB.open("ipl-franchise-manager");
    request.onerror = () => done({ error: request.error?.message });
    request.onsuccess = () => {
      const db = request.result;
      const get = db.transaction("careers", "readonly").objectStore("careers").get("selenium-future-career");
      get.onsuccess = () => { const value = get.result; db.close(); done(value); };
      get.onerror = () => { const error = get.error?.message; db.close(); done({ error }); };
    };
  });
  assert.deepEqual(seeded, futureSave, "Future save must be present before reload");
  const adapterList = await driver.executeAsyncScript(async (done) => {
    try {
      const { IndexedDbCareerStore } = await import("/src/career-store.ts");
      done(await new IndexedDbCareerStore().list());
    } catch (error) {
      done({ error: error instanceof Error ? error.message : String(error) });
    }
  });
  assert.ok(Array.isArray(adapterList) && adapterList.some(item => item.id === futureSave.id),
    "Career store adapter must list the seeded future save: " + JSON.stringify(adapterList));
  await driver.navigate().refresh();
  const body = await driver.wait(until.elementLocated(By.css("body")), 15_000);
  try {
    await driver.wait(async () => (await body.getText()).includes("newer or unsupported version"), 15_000);
  } catch {
    throw new Error("App did not report unsupported future save after reload. Page text: " + (await body.getText()));
  }
  const persisted = await driver.executeAsyncScript((done) => {
    const request = indexedDB.open("ipl-franchise-manager");
    request.onerror = () => done({ error: request.error?.message });
    request.onsuccess = () => {
      const db = request.result;
      const get = db.transaction("careers", "readonly").objectStore("careers").get("selenium-future-career");
      get.onsuccess = () => { const value = get.result; db.close(); done(value); };
      get.onerror = () => { const error = get.error?.message; db.close(); done({ error }); };
    };
  });
  assert.deepEqual(persisted, futureSave, "Unsupported future save must remain unchanged after app startup");
  console.log("Selenium passed: unsupported future career save is preserved and never overwritten.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
