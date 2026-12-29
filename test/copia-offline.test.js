/* L'elenco dei file tenuti in copia sul telefono (sw.js) dev'essere completo: se ne manca uno, senza rete l'app non si apre. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const radice = new URL("../", import.meta.url).pathname;
const sw = readFileSync(radice + "sw.js", "utf8");
const elenco = [...sw.slice(sw.indexOf("const FILE"), sw.indexOf("];")).matchAll(/"([^"]+)"/g)].map(m => m[1]);
const cartella = d => readdirSync(radice + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? cartella(d + "/" + f.name) : [d + "/" + f.name]);

test("Tutti i file di codice e di stile dell'app sono nell'elenco della copia", () => {
  const servono = [...cartella("js").filter(f => f.endsWith(".js")), ...cartella("css").filter(f => f.endsWith(".css"))];
  assert.deepEqual(servono.filter(f => !elenco.includes(f)), []);
});

test("L'elenco non nomina file che non esistono e non ne ripete nessuno", () => {
  assert.deepEqual(elenco.filter(f => f !== "./" && !existsSync(radice + f)), []);
  assert.deepEqual(elenco.filter((f, i) => elenco.indexOf(f) !== i), []);
});
