import { spawn } from "node:child_process";
import http from "node:http";

const vite = spawn("npm", ["run", "dev"], { stdio: "inherit", shell: true });
const buildMain = spawn("npm", ["run", "build:electron"], { stdio: "inherit", shell: true });

const waitForServer = (url, timeoutMs = 15000) =>
  new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve();
        })
        .on("error", () => {
          if (Date.now() - start > timeoutMs) {
            reject(new Error("Vite dev server timed out"));
          } else {
            setTimeout(check, 200);
          }
        });
    };
    check();
  });

buildMain.on("exit", async (code) => {
  if (code !== 0) {
    vite.kill();
    process.exit(code ?? 1);
  }
  await waitForServer("http://127.0.0.1:5178");
  const electron = spawn("npx", ["electron", "."], {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, VITE_DEV_SERVER_URL: "http://127.0.0.1:5178" },
  });
  electron.on("exit", (ec) => {
    vite.kill();
    process.exit(ec ?? 0);
  });
});
