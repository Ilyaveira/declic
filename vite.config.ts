import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// base relative : l'app fonctionne aussi bien sur GitHub Pages (/declic/) qu'en local.
export default defineConfig({
  base: "./",
  define: { __VERSION__: JSON.stringify(version) },
});
