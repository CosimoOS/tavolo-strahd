/* Gli stili di combattimento contano nei numeri, e si possono aggiungere a mano.
   Nato al tavolo: «Duellare» scelto salendo da paladino, l'app non lo proponeva e il +2 non entrava nei danni. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, clone } from "../js/regole/base.js";
import { bonusStile, dueMani } from "../js/regole/stili.js";
import { mancanti, opzioniRiga, applica, togliRiga, aggiunte, conAggiunta } from "../js/regole/percorso.js";
import { sali } from "../js/regole/salita.js";

const { rombosogliola, rex } = PERSONAGGI;
const ascia = { n: "Ascia da battaglia", ab: "for", dice: [1, 8], note: "versatile: 1d10 a due mani" };
const spadone = { n: "Spadone", ab: "for", dice: [2, 6], note: "pesante, a due mani" };
const balestra = { n: "Balestra leggera", ab: "des", dice: [1, 8], ranged: true };
/* Rombosogliola con un livello da paladino: guerriero 6 / paladino 1 */
const conPaladino = (extra = {}) => ({ ...clone(rombosogliola.def), level: 7, livelli: { guerriero: 6, paladino: 1 }, ...extra });
const arma = (S, n) => calcola(rombosogliola, S).atk.find(a => a.n === n);

test("quante mani vuole un'arma: lo dice lei, se no la nota, se no il nome", () => {
  assert.equal(dueMani(ascia), false, "versatile è a una mano finché non si dice il contrario");
  assert.equal(dueMani(spadone), true);
  assert.equal(dueMani({ n: "Spadone" }), true, "senza nota si guarda il nome");
  assert.equal(dueMani({ n: "Spadone +1" }), true, "anche magico");
  assert.equal(dueMani({ ...ascia, mani: 2 }), true, "scritto a mano vince");
  assert.equal(dueMani({ ...spadone, mani: 1 }), false);
  assert.equal(dueMani({ n: "Arma inventata" }), false);
});

test("Duellare: +2 ai danni con un'arma da mischia in una mano, e nient'altro", () => {
  const b = a => { const { colpire, danni } = bonusStile(["Duellare"], a); return [colpire, danni]; };
  assert.deepEqual(b(ascia), [0, 2]);
  assert.deepEqual(b(spadone), [0, 0]);
  assert.deepEqual(b({ ...ascia, mani: 2 }), [0, 0], "la versatile impugnata a due mani no");
  assert.deepEqual(b({ ...ascia, mani: "coppia" }), [0, 0], "con un'altra arma nell'altra mano no");
  assert.deepEqual(b(balestra), [0, 0], "a distanza no");
  assert.deepEqual(b({ n: "Colpo senz'armi", ab: "for", dice: [1, 1] }), [0, 0], "il pugno non è un'arma");
  assert.deepEqual(bonusStile([], ascia), { colpire: 0, danni: 0, da: [] });
});

test("Tiro: +2 per colpire a distanza. Armi da lancio: +2 ai danni con ciò che si lancia", () => {
  assert.equal(bonusStile(["Tiro"], balestra).colpire, 2);
  assert.equal(bonusStile(["Tiro"], ascia).colpire, 0);
  const lancia = { n: "Lancia", ab: "for", dice: [1, 6], note: "lancio 6/18 m" };
  assert.equal(bonusStile(["Combattere con armi da lancio"], { ...lancia, ranged: true }).danni, 2);
  assert.equal(bonusStile(["Combattere con armi da lancio"], lancia).danni, 0, "in mischia non è lanciata");
  assert.equal(bonusStile(["Combattere con armi da lancio"], balestra).danni, 0, "un quadrello non si lancia");
});

test("da dove viene il bonus: lo stile dice il suo nome", () => {
  assert.deepEqual(bonusStile(["Difesa", "Duellare"], ascia).da, [["Duellare", 2]]);
});

test("Duellare scritto sulla scheda entra nei danni degli attacchi giusti", () => {
  const prima = conPaladino({ styles: ["Difesa"] }), dopo = conPaladino({ styles: ["Difesa", "Duellare"] });
  const piu = n => arma(dopo, n).mod - arma(prima, n).mod;
  assert.equal(piu("Ascia da battaglia"), 2);
  assert.equal(piu("Balestra leggera"), 0);
  assert.equal(arma(dopo, "Ascia da battaglia").hit, arma(prima, "Ascia da battaglia").hit, "per colpire non cambia");
});

test("Combattere senz'armi: il pugno tira 1d6, e le arti marziali restano se sono meglio", () => {
  const pugno = { id: "w9", n: "Colpo senz'armi", ab: "for", dice: [1, 1], t: "Contundenti" };
  const S = conPaladino({ styles: ["Combattere senz'armi"], weapons: [pugno] });
  assert.deepEqual(arma(S, "Colpo senz'armi").dice, [1, 6]);
  assert.deepEqual(arma({ ...S, styles: [] }, "Colpo senz'armi").dice, [1, 1]);
});

/* ---------- «Le tue scelte»: ciò che si aggiunge a mano si vede, si cambia e si toglie ---------- */
const riga = (S, val) => rombosogliola.percorso(S).find(r => r.valore === val);

test("uno stile in più di quelli che dà la classe non sparisce: è una riga «aggiunto a mano»", () => {
  const S = conPaladino({ styles: ["Difesa", "Duellare"] }), r = riga(S, "Duellare");
  assert.ok(r, "la riga c'è");
  assert.equal(r.mano, true);
  assert.equal(riga(S, "Difesa").mano, undefined, "quello del guerriero resta una scelta di livello");
  assert.deepEqual(mancanti(rombosogliola.percorso(S)).filter(x => x.def.tipo === "stile"), [], "e non risulta niente da fare");
});

test("lo stile aggiunto a mano si cambia e si toglie", () => {
  const S = conPaladino({ styles: ["Difesa", "Duellare"] }), r = riga(S, "Duellare");
  assert.ok(opzioniRiga(rombosogliola, S, r).some(o => o.id === "Protezione"));
  assert.deepEqual(applica(rombosogliola, S, r, "Protezione").styles, ["Difesa", "Protezione"]);
  assert.deepEqual(togliRiga(rombosogliola, S, r).styles, ["Difesa"]);
  assert.deepEqual(S.styles, ["Difesa", "Duellare"], "la scheda di partenza non cambia");
});

test("si toglie anche uno stile dato dal livello: la riga torna da scegliere", () => {
  const S = conPaladino({ styles: ["Difesa"] }), N = togliRiga(rombosogliola, S, riga(S, "Difesa"));
  assert.deepEqual(N.styles, []);
  assert.ok(mancanti(rombosogliola.percorso(N)).some(r => r.def.tipo === "stile"));
});

test("cosa si può aggiungere a mano: tra gli stili ci sono tutti, prima quelli delle proprie classi", () => {
  const S = conPaladino({ styles: ["Difesa"] }), stile = aggiunte(rombosogliola, S).find(a => a.id === "stile");
  assert.equal(stile.titolo, "Stile di combattimento");
  const nomi = stile.opzioni.map(o => o.id);
  assert.ok(nomi.includes("Duellare") && !nomi.includes("Difesa"), "quello che c'è già non si ripropone");
  assert.ok(nomi.includes("Guerriero druidico"), "anche quelli che il manuale non darebbe: decide chi gioca");
  assert.ok(nomi.indexOf("Duellare") < nomi.indexOf("Guerriero druidico"));
  assert.match(stile.opzioni.find(o => o.id === "Guerriero druidico").nota, /ranger/i, "e lo dice");
  assert.deepEqual(conAggiunta(rombosogliola, S, "stile", "Duellare").styles, ["Difesa", "Duellare"]);
});
test("degli stili che la propria classe non dà si dice di chi sono, come si scrive una lista", () => {
  const mago = { ...rombosogliola, partiDi: () => [{ id: "mago", cl: {}, sub: {} }] }, stile = aggiunte(mago, conPaladino({ styles: [] })).find(a => a.id === "stile");
  const nota = n => stile.opzioni.find(o => o.nome === n).nota;
  assert.equal(nota("Duellare"), "Nel manuale è del guerriero, del paladino e del ranger");
  assert.equal(nota("Protezione"), "Nel manuale è del guerriero e del paladino");
});

test("salito al 2° da paladino, lo stile messo a mano prima diventa la scelta del livello: non se ne chiede un altro", () => {
  const S = conPaladino({ styles: ["Difesa", "Duellare"] });
  const st = rombosogliola.passo(S, "paladino");
  assert.equal(st.livello, 2); assert.equal(st.stile, true);
  assert.equal(st.stilePronto, "Duellare", "la finestra del livello lo trova già scelto");
  const { stato } = sali(S, st, { stile: "Duellare" }, { guerriero: 6, paladino: 2 });
  assert.deepEqual(stato.styles, ["Difesa", "Duellare"], "una volta sola");
  const righe = rombosogliola.percorso(stato).filter(r => r.def.tipo === "stile");
  assert.deepEqual(righe.map(r => [r.classe, r.livello, r.valore, !!r.mano]), [["guerriero", 1, "Difesa", false], ["paladino", 2, "Duellare", false]]);
});

test("senza uno stile messo prima, la finestra del livello lo chiede come sempre", () => {
  assert.equal(rombosogliola.passo(conPaladino({ styles: ["Difesa"] }), "paladino").stilePronto, null);
  assert.equal(rex.passo(rex.def, rex.classeId).stilePronto ?? null, null);
});

test("gli stili si leggono una volta sola anche con due classi che ne danno uno", () => {
  const S = { ...conPaladino({ styles: ["Difesa", "Duellare"] }), level: 8, livelli: { guerriero: 6, paladino: 2 } };
  const nomi = rombosogliola.feats(8, calcola(rombosogliola, S), S).map(f => f[0]).filter(n => /Difesa|Duellare/.test(n));
  assert.deepEqual(nomi.length, 2, nomi.join(" · "));
  const gruppo = rombosogliola.gruppiPrivilegi(8, calcola(rombosogliola, S), S).find(g => /stil/i.test(g.titolo));
  assert.deepEqual(gruppo.voci.map(v => v[0]), ["Difesa", "Duellare"]);
});
