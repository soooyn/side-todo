import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const shared = {
  bundle: true,
  platform: "node",
  target: "node20",
  external: ["electron"],
  format: "cjs",
  sourcemap: false,
};

await Promise.all([
  build({
    ...shared,
    entryPoints: [path.join(root, "electron/main.ts")],
    outfile: path.join(root, "dist-electron/main.cjs"),
  }),
  build({
    ...shared,
    entryPoints: [path.join(root, "electron/preload.ts")],
    outfile: path.join(root, "dist-electron/preload.cjs"),
  }),
]);

console.log("Built Electron main & preload bundles.");
