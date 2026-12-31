import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/* v56, iPhone: css/vetro.css dava container-type:size al corpo di tutte le finestre sotto i 640px. Il browser allora calcola l'altezza
   come se dentro non ci fosse niente, e il foglio che sale dal basso (alto quanto il suo contenuto) restava schiacciato al bordo. */
test("sul telefono il foglio di una cosa prende l'altezza dal suo contenuto", () => {
  const css = readFileSync(new URL("../css/telaio.css", import.meta.url), "utf8");
  const regola = css.split("@media (max-width:999.98px)")[1].match(/\.passi\[data-chiave="cosa"\] \.passi-corpo\{([^}]*)\}/)[1];
  assert.match(regola, /container-type:normal/);
  assert.doesNotMatch(regola, /flex:1[;}]/);
});
