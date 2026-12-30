/* Le monete nello zaino. Il disegno lo ha scelto Cosimo (versioni 37 e 38) ed è uno solo, su telefono e computer:
   cinque tessere con il disco e quante ne hai; toccandone una, sotto compaiono il campo e i pulsanti di quella.
   Una volta era tornato per sbaglio quello vecchio, con i pulsanti di tutte sempre in vista: questa prova impedisce che risucceda.
   Se fallisce, non si cambia la prova: si rimettono le tessere. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { COINS } from "../js/regole/base.js";
import { apri, htmlMonete } from "../js/regole/monete.js";

const radice = new URL("../", import.meta.url).pathname;
const leggi = f => readFileSync(radice + f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const compatto = t => t.replace(/\s+/g, " ").replace(/\s*([{}:;,>])\s*/g, "$1");

test("Una tessera per moneta: un pulsante solo, con il disco e il numero", () => {
  const h = htmlMonete({ mo: 151 });
  assert.equal((h.match(/class="coin-testa"/g) || []).length, COINS.length);
  COINS.forEach(([k]) => assert.match(h, new RegExp(`<button class="coin-testa" type="button" data-coin-apri="${k}" aria-expanded="false"`)));
  assert.match(h, /<b class="coin-n" id="cn_mo">151<\/b>/);
  assert.match(h, /<b class="coin-n zero" id="cn_mr">0<\/b>/);
});

test("Chi legge con la voce sente quante monete ha e che cosa fa il tocco", () => {
  assert.match(htmlMonete({ mo: 151 }), /data-coin-apri="mo" aria-expanded="false" aria-label="Oro: 151 monete\. Tocca per cambiarle"/);
});

test("Il campo e i pulsanti stanno nel cassetto della loro moneta, non nella tessera", () => {
  const h = htmlMonete({});
  COINS.forEach(([k, , passi]) => {
    const pezzo = h.slice(h.indexOf(`data-moneta="${k}"`)), cassetto = pezzo.slice(pezzo.indexOf('class="coin-mod"'));
    assert.ok(pezzo.indexOf('class="coin-mod"') > pezzo.indexOf('class="coin-testa"'), k);
    assert.ok(cassetto.indexOf(`id="c_${k}"`) > 0, k);
    passi.forEach(p => assert.ok(cassetto.indexOf(`data-coin="${k}" data-step="${p}"`) > 0, `${k} ${p}`));
  });
});

test("Se ne apre una per volta; toccando quella aperta si chiude", () => {
  assert.equal(apri(null, "mo"), "mo");
  assert.equal(apri("mo", "ma"), "ma");
  assert.equal(apri("mo", "mo"), null);
});

test("Il cassetto è chiuso finché la sua tessera non è aperta", () => {
  const css = compatto(leggi("css/monete.css"));
  const regola = sel => { const i = css.indexOf(sel + "{"); assert.ok(i >= 0, `manca ${sel}`); return css.slice(i, css.indexOf("}", i)); };
  assert.match(regola(".coin-mod"), /display:none/);
  assert.match(regola(".coin.aperta .coin-mod"), /display:flex/);
});

test("Le monete si disegnano in un posto solo: nessun altro foglio di stile le tocca", () => {
  const altri = readdirSync(radice + "css").filter(f => f !== "monete.css" && /\.coin\b|\.coin-|\.purse\b/.test(leggi("css/" + f)));
  assert.deepEqual(altri, []);
});

test("La scheda usa queste tessere e non se ne scrive altre", () => {
  assert.match(leggi("js/telaio.js"), /htmlMonete\(/);
  for (const f of ["js/telaio.js", "js/scheda.js", "js/pagine/gioco.js"]) assert.doesNotMatch(leggi(f), /class="coin/);
});
