import { spawn } from "node:child_process";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const server = spawn(
  process.execPath,
  [fileURLToPath(import.meta.resolve("next/dist/bin/next")), "dev", ...process.argv.slice(2)],
  { stdio: ["inherit", "pipe", "inherit"] },
);

let localUrl;
let ready = false;
let opened = false;
let stopped = false;
let retryTimer;
let probe;
let warned = false;
let probeStarted;

function openBrowser() {
  opened = true;
  const command = process.platform === "win32"
    ? "rundll32.exe"
    : process.platform === "darwin" ? "open" : "xdg-open";
  const args = process.platform === "win32"
    ? ["url.dll,FileProtocolHandler", localUrl]
    : [localUrl];
  const browser = spawn(command, args, { stdio: "ignore" });
  browser.on("error", (error) => {
    console.error(`No se pudo abrir el navegador: ${error.message}. Abre ${localUrl} manualmente.`);
  });
  browser.on("exit", (code) => {
    if (code !== 0) {
      console.error(`No se pudo abrir el navegador. Abre ${localUrl} manualmente.`);
    }
  });
}

function waitForServer() {
  if (stopped || opened) return;
  const request = localUrl.startsWith("https:") ? httpsRequest : httpRequest;
  const currentProbe = request(localUrl, { method: "HEAD", rejectUnauthorized: false }, (response) => {
    currentProbe.setTimeout(0);
    response.resume();
    probe = undefined;
    if (!stopped) openBrowser();
  });
  probe = currentProbe;
  currentProbe.setTimeout(5000, () => currentProbe.destroy());
  currentProbe.on("error", () => {
    probe = undefined;
    if (stopped) return;
    if (!warned && Date.now() - probeStarted > 15000) {
      warned = true;
      console.error(`Esperando respuesta del servidor en ${localUrl}.`);
    }
    retryTimer = setTimeout(waitForServer, 300);
  });
  currentProbe.end();
}

server.stdout.pipe(process.stdout, { end: false });
createInterface({ input: server.stdout }).on("line", (line) => {
  const text = stripVTControlCharacters(line);
  const match = text.match(/Local:\s+(https?:\/\/\S+)/);
  if (match) localUrl = match[1];
  if (/\bReady in\b/.test(text)) ready = true;

  if (!probeStarted && ready && localUrl) {
    probeStarted = Date.now();
    waitForServer();
  }
});

server.on("error", (error) => {
  console.error(`No se pudo iniciar Next.js: ${error.message}`);
  process.exitCode = 1;
});
server.on("exit", (code) => {
  stopped = true;
  clearTimeout(retryTimer);
  probe?.destroy();
  process.exitCode = code ?? 1;
});

process.on("SIGINT", () => {
  if (process.platform !== "win32") server.kill("SIGINT");
});
process.on("SIGTERM", () => server.kill("SIGTERM"));
