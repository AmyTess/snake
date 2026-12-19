import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages serves project sites under /<repo-name>/.
  base: process.env.GITHUB_PAGES === "true" ? "/snake/" : "/",
});
