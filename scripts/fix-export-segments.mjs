// Corrige um bug do `output: 'export'` do Next.js no Windows.
//
// O export grava os arquivos de prefetch de segmento com `path.relative`,
// que no Windows usa "\". Depois ele troca só "/" por ".", então em vez de
//   out/pt/__next.$d$lang.$d$track.__PAGE__.txt
// sai uma pasta
//   out/pt/__next.$d$lang/$d$track/__PAGE__.txt
// e o navegador recebe 404 nos prefetches. Este script "achata" essas pastas
// no nome que o cliente pede. No Linux/macOS o build já sai certo e o script
// não encontra nada para fazer.

import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.argv[2] ?? "out");
let fixed = 0;

function filesIn(dir, prefix = []) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? filesIn(path.join(dir, e.name), [...prefix, e.name]) : [[...prefix, e.name]],
  );
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith("__next.")) {
      for (const parts of filesIn(full)) {
        const target = path.join(dir, [entry.name, ...parts].join("."));
        fs.copyFileSync(path.join(full, ...parts), target);
        fixed++;
      }
      fs.rmSync(full, { recursive: true, force: true });
    } else {
      walk(full);
    }
  }
}

if (fs.existsSync(OUT)) {
  walk(OUT);
  if (fixed) console.log(`fix-export-segments: ${fixed} arquivos de prefetch corrigidos em ${OUT}`);
}
