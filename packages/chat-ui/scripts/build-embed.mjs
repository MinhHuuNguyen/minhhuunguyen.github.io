import { build } from "esbuild";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const out = resolve(arg("--out", join(root, "dist")));
const MAX_GZIP = 70_000;
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

mkdirSync(out, { recursive: true });
await build({
  entryPoints: [join(root, "src/embed/index.tsx")],
  outfile: join(out, "chat-embed.js"),
  bundle: true,
  format: "iife",
  minify: true,
  target: "es2019",
  jsx: "automatic",
  loader: { ".css": "text" },
  define: { "process.env.NODE_ENV": '"production"' },
  banner: { js: `/*! chat-ui ${version} */` },
  logLevel: "warning",
});
const gz = gzipSync(readFileSync(join(out, "chat-embed.js"))).length;
console.log(`chat-embed.js: ${gz} bytes gzip (limit ${MAX_GZIP})`);
if (gz > MAX_GZIP) {
  console.error("chat-embed.js is over its budget");
  process.exit(1);
}
const demo = join(root, "demo");
for (const name of readdirSync(demo)) if (statSync(join(demo, name)).isFile()) copyFileSync(join(demo, name), join(out, name));
