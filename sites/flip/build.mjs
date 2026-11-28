// Builds the standalone HouseMath page.
//   node sites/flip/build.mjs  ->  sites/flip/dist/index.html (hostable) and dist/artifact.html (body-only preview)
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const res = await build({ entryPoints: [path.join(here, "src/math.ts")], bundle: true, format: "iife", globalName: "Deal", minify: true, target: "es2019", write: false });
const math = res.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const page = readFileSync(path.join(here, "src/page.html"), "utf8").replace("/*MATH*/", () => math);
mkdirSync(path.join(here, "dist"), { recursive: true });
writeFileSync(path.join(here, "dist/artifact.html"), page);
writeFileSync(
  path.join(here, "dist/index.html"),
  `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n</head>\n<body>\n${page}\n</body>\n</html>\n`,
);
console.log("Built", (page.length / 1024).toFixed(1), "KB");
