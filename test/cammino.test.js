/* La pagina «Privilegi» come un cammino: node --test test/ */
import test from "node:test";
import assert from "node:assert/strict";
import { impostaGruppo, PERSONAGGI } from "../js/personaggi/index.js";
import { calcola } from "../js/regole/base.js";
import { tabellaRisorse } from "../js/regole/tabelle.js";
import { cammino } from "../js/regole/cammino.js";
import { figuraDi } from "../js/regole/qualeFigura.js";
import { FIGURE } from "../js/disegno/figure.js";
impostaGruppo(null);
const di = k => { const C = PERSONAGGI[k], S = structuredClone(C.def); C.vediStato(S); const X = calcola(C, S); return { C, S, X, c: cammino(C, S, X, { risorse: tabellaRisorse(C, S, X), quando: { "recuperare energie": "azione bonus" } }) }; };

test("ogni privilegio della scheda sta nel cammino, una volta sola, e si apre dal suo posto", () => {
  for (const k of Object.keys(PERSONAGGI)) { const { C, S, X, c } = di(k);
    const tutti = C.gruppiPrivilegi(X.L, X, S).flatMap((g, i) => g.voci.map((v, j) => `priv:${i}.${j}`)).sort();
    assert.deepEqual([...c.classi, ...c.altri].flatMap(g => g.poteri.map(p => p.apri)).sort(), tutti, k); }
});
test("i poteri di una classe vanno in ordine di livello, con quelli della sottoclasse in mezzo", () => {
  const g = di("rombosogliola").c.classi[0], l = g.poteri.map(p => p.liv).filter(Boolean);
  assert.deepEqual(l, [...l].sort((a, b) => a - b)); assert.ok(l.length >= 3);
  assert.equal(g.sotto, "Campione"); assert.ok(g.poteri.some(p => p.da === "Campione"));
});
test("il prossimo arriva dopo il livello di adesso, e non è un aumento dei punteggi", () => {
  for (const k of Object.keys(PERSONAGGI)) for (const g of di(k).c.classi) if (g.poi) { assert.ok(g.poi.liv > g.livello, k); assert.doesNotMatch(g.poi.nome, /^Aumento/); }
  assert.ok(di("rombosogliola").c.classi[0].poi);
});
test("un potere con gli usi porta con sé la risorsa che li conta, e quando si usa", () => {
  const p = di("rombosogliola").c.classi[0].poteri.find(p => /Recuperare energie/.test(p.nome));
  assert.equal(p.usi.max, 1); assert.equal(p.quando, "azione bonus");
});
test("due classi, due cammini; ogni figura è una di quelle disegnate", () => {
  assert.equal(di("petrus").c.classi.length, 2);
  for (const k of Object.keys(PERSONAGGI)) for (const g of [...di(k).c.classi, ...di(k).c.altri]) for (const p of [...g.poteri, ...(g.poi ? [g.poi] : [])]) assert.ok(FIGURE[p.figura], `${p.nome}: ${p.figura}`);
  assert.equal(figuraDi("Critico migliorato"), "bersaglio"); assert.equal(figuraDi("qualcosa di mai sentito", "razza"), "sole");
});
