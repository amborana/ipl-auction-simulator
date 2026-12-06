import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { chromium } from "playwright";

const baseUrl = "http://127.0.0.1:4174/selenium/career-store.html";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4174", "--strictPort"], { stdio: "ignore" });
const options = new chrome.Options().setChromeBinaryPath(chromium.executablePath())
  .addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
let driver;
try {
  driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  await driver.manage().setTimeouts({ pageLoad: 20_000, implicit: 0 });
  let loaded = false;
  let lastError;
  for (let attempt = 0; attempt < 20 && !loaded; attempt += 1) {
    try {
      await driver.get(baseUrl + "?mode=write");
      loaded = true;
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  if (!loaded) throw lastError ?? new Error("Vite server did not become available");
  const output = await driver.wait(until.elementLocated(By.id("result")), 15_000);
  await driver.wait(async () => (await output.getAttribute("data-status")) === "saved", 15_000);
  assert.equal(await output.getText(), "CAREER_SAVE_WRITTEN");
  await driver.get(baseUrl + "?mode=verify");
  const verified = await driver.wait(until.elementLocated(By.id("result")), 15_000);
  await driver.wait(async () => ["verified", "failed"].includes(await verified.getAttribute("data-status")), 15_000);
  assert.equal(await verified.getAttribute("data-status"), "verified", await verified.getText());
  assert.equal(await verified.getText(), "CAREER_STORE_SELENIUM_OK");
  console.log("Selenium passed: IndexedDB save, cross-navigation load, list and delete.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
