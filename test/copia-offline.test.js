/* L'elenco dei file tenuti in copia sul telefono (sw.js) dev'essere completo: se ne manca uno, senza rete l'app non si apre. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const radice = new URL("../", import.meta.url).pathname;
const sw = readFileSync(radice + "sw.js", "utf8");
const elenco = [...sw.slice(sw.indexOf("const FILE"), sw.indexOf("];")).matchAll(/"([^"]+)"/g)].map(m => m[1]);
const cartella = d => readdirSync(radice + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? cartella(d + "/" + f.name) : [d + "/" + f.name]);

/* pesanti e utili solo al master: non si scaricano su ogni telefono, ma restano in copia dalla prima volta che il master li apre (sw.js, fetch) */
const SOLO_MASTER = ["js/mostri/srd.js"];

test("Tutti i file di codice e di stile dell'app sono nell'elenco della copia", () => {
  const servono = [...cartella("js").filter(f => f.endsWith(".js")), ...cartella("css").filter(f => f.endsWith(".css"))];
  assert.deepEqual(servono.filter(f => !elenco.includes(f) && !SOLO_MASTER.includes(f)), []);
});

test("L'elenco non nomina file che non esistono e non ne ripete nessuno", () => {
  assert.deepEqual(elenco.filter(f => f !== "./" && !existsSync(radice + f)), []);
  assert.deepEqual(elenco.filter((f, i) => elenco.indexOf(f) !== i), []);
});

/* una graffa di troppo, o un pezzo di regola rimasto da solo, e il browser salta in silenzio anche la regola che viene dopo */
const fuoriPosto = css => {
  let dentro = 0;
  for (const c of css.replace(/\/\*[\s\S]*?\*\//g, "")) { if (c === "{") dentro++; else if (c === "}" && --dentro < 0) return true; }
  return dentro !== 0;
};
test("Nei fogli di stile ogni graffa torna: nessuna regola resta aperta, o rotta a metà", () => {
  assert.equal(fuoriPosto(".a{color:red}\n  overflow:hidden}\n.b{color:blue}"), true, "il controllo riconosce un pezzo rimasto da solo");
  assert.deepEqual(cartella("css").filter(f => f.endsWith(".css") && fuoriPosto(readFileSync(radice + f, "utf8"))), []);
});
