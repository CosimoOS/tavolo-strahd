/* Test degli "effetti in corso": bonus temporanei e valori messi a mano che cambiano i numeri della scheda
   senza toccare quelli veri (tolto l'effetto, torna tutto com'era). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { conModifiche, aggiungiEffetto, togliEffetto, dopoRiposoLungo, senzaConcentrazione, descrivi, COSE, correggi, correzione } from "../js/regole/modifiche.js";
import { calcola } from "../js/regole/base.js";

const base = (altro = {}) => ({ level: 6, ca: 18, speed: "9 m", scores: { for: 16, des: 14, cos: 14, int: 10, sag: 10, car: 12 }, res: ["Fulmine"], effetti: [], ...altro });
const con = (...effetti) => base({ effetti: effetti.map((e, i) => ({ id: "e" + i, nome: "prova", come: "piu", dura: "sempre", ...e })) });

test("senza effetti i numeri sono quelli della scheda e niente è segnato come cambiato", () => {
  const m = conModifiche(base(), 1);
  assert.equal(m.ca, 19, "CA scritta + bonus della classe");
  assert.equal(m.vel, "9 m");
  assert.deepEqual(m.scores, base().scores);
  assert.deepEqual(m.res, ["Fulmine"]);
  assert.deepEqual(m.bonus, { ts: 0, colpire: 0, danni: 0, ini: 0 });
  assert.deepEqual(m.segni, {});
});

test("una scheda vecchia senza l'elenco degli effetti funziona lo stesso", () => {
  const S = base(); delete S.effetti;
  assert.equal(conModifiche(S, 0).ca, 18);
});

test("bonus alla CA: si somma e la CA risulta cambiata", () => {
  const m = conModifiche(con({ cosa: "ca", n: 2 }), 0);
  assert.equal(m.ca, 20); assert.equal(m.segni.ca, true);
});

test("due bonus alla stessa cosa si sommano; un malus è un bonus negativo", () => {
  assert.equal(conModifiche(con({ cosa: "ca", n: 2 }, { cosa: "ca", n: 1 }, { cosa: "ca", n: -4 }), 0).ca, 17);
});

test("valore fisso: sostituisce quello della scheda (bonus della classe compreso), poi i bonus si sommano sopra", () => {
  const m = conModifiche(con({ cosa: "ca", come: "fisso", n: 12 }, { cosa: "ca", n: 2 }), 1);
  assert.equal(m.ca, 14);
});

test("due valori fissi sulla stessa cosa: vale l'ultimo aggiunto", () => {
  assert.equal(conModifiche(con({ cosa: "for", come: "fisso", n: 19 }, { cosa: "for", come: "fisso", n: 21 }), 0).scores.for, 21);
});

test("caratteristica cambiata: gli altri punteggi restano, quella è segnata, la scheda vera non si tocca", () => {
  const S = con({ cosa: "for", come: "fisso", n: 21 }), m = conModifiche(S, 0);
  assert.equal(m.scores.for, 21); assert.equal(m.scores.des, 14);
  assert.deepEqual(m.segni, { for: true });
  assert.equal(S.scores.for, 16);
});

test("velocità: bonus in metri, anche con la virgola; non scende sotto zero", () => {
  assert.equal(conModifiche(con({ cosa: "vel", n: 3 }), 0).vel, "12 m");
  assert.equal(conModifiche(base({ speed: "7,5 m", effetti: [{ id: "a", cosa: "vel", come: "piu", n: 1.5 }] }), 0).vel, "9 m");
  assert.equal(conModifiche(con({ cosa: "vel", come: "fisso", n: 4.5 }), 0).vel, "4,5 m");
  assert.equal(conModifiche(con({ cosa: "vel", n: -30 }), 0).vel, "0 m");
});

test("bonus ai tiri salvezza, per colpire, ai danni e all'iniziativa", () => {
  const m = conModifiche(con({ cosa: "ts", n: 1 }, { cosa: "colpire", n: 2 }, { cosa: "danni", n: 3 }, { cosa: "ini", n: 5 }), 0);
  assert.deepEqual(m.bonus, { ts: 1, colpire: 2, danni: 3, ini: 5 });
  assert.deepEqual(m.segni, { ts: true, colpire: true, danni: true, ini: true });
});

test("resistenza in più: si aggiunge alle altre, senza doppioni", () => {
  assert.deepEqual(conModifiche(con({ cosa: "res", testo: "Fuoco" }), 0).res, ["Fulmine", "Fuoco"]);
  assert.deepEqual(conModifiche(con({ cosa: "res", testo: "fulmine" }), 0).res, ["Fulmine"]);
});

test("resistenza tolta (l'armatura che la dava non c'è più): sparisce finché dura l'effetto", () => {
  const m = conModifiche(con({ cosa: "nores", testo: "Fulmine" }), 0);
  assert.deepEqual(m.res, []); assert.equal(m.segni.res, true);
});

test("aggiungere un effetto gli dà un nome-chiave suo e non tocca gli altri", () => {
  const S = base({ effetti: [{ id: "e1", nome: "Scudo della fede", cosa: "ca", come: "piu", n: 2, dura: "conc" }] });
  const r = aggiungiEffetto(S, { nome: "Pozione", cosa: "for", come: "fisso", n: 21, dura: "sempre" });
  assert.equal(r.length, 2); assert.equal(r[0].id, "e1"); assert.notEqual(r[1].id, "e1");
  assert.equal(r[1].nome, "Pozione");
  assert.equal(S.effetti.length, 1, "l'elenco di prima non cambia");
});

test("un effetto senza nome prende il nome di ciò che fa", () => {
  assert.equal(aggiungiEffetto(base(), { nome: "  ", cosa: "ca", come: "piu", n: 2, dura: "sempre" })[0].nome, "CA +2");
});

test("togliere un effetto: tutto torna com'era", () => {
  const S = con({ cosa: "ca", n: 2 });
  assert.equal(conModifiche({ ...S, effetti: togliEffetto(S, "e0") }, 0).ca, 18);
});

test("riposo lungo: finiscono gli effetti 'fino al riposo', restano quelli 'finché li tolgo'", () => {
  const S = con({ cosa: "ca", n: 2, dura: "riposo" }, { cosa: "for", come: "fisso", n: 21, dura: "sempre" }, { cosa: "ts", n: 1, dura: "conc" });
  assert.deepEqual(dopoRiposoLungo(S).map(e => e.cosa), ["for"]);
});

test("finita la concentrazione, finiscono gli effetti legati alla concentrazione", () => {
  const S = con({ cosa: "ca", n: 2, dura: "conc" }, { cosa: "vel", n: 3, dura: "riposo" });
  assert.deepEqual(senzaConcentrazione(S).map(e => e.cosa), ["vel"]);
});

test("le parole di un effetto: cosa cambia e di quanto", () => {
  assert.equal(descrivi({ cosa: "ca", come: "piu", n: 2 }), "CA +2");
  assert.equal(descrivi({ cosa: "ca", come: "piu", n: -1 }), "CA −1");
  assert.equal(descrivi({ cosa: "ca", come: "fisso", n: 12 }), "CA 12");
  assert.equal(descrivi({ cosa: "for", come: "fisso", n: 21 }), "Forza 21");
  assert.equal(descrivi({ cosa: "vel", come: "piu", n: 1.5 }), "Velocità +1,5 m");
  assert.equal(descrivi({ cosa: "ts", come: "piu", n: 1 }), "Tiri salvezza +1");
  assert.equal(descrivi({ cosa: "res", testo: "Fuoco" }), "Resiste: fuoco");
  assert.equal(descrivi({ cosa: "nores", testo: "Fulmine" }), "Non resiste più: fulmine");
});

test("ogni numero che è uno solo si può scrivere a mano; chi ne cambia tanti insieme ha solo il bonus", () => {
  const fissi = new Set(COSE.filter(c => c.fisso).map(c => c.id));
  ["ca", "vel", "ini", "for", "car", "ts:sag", "ab:Furtività", "cd", "magia", "attacchi", "critico", "pp", "comp"].forEach(id => assert.ok(fissi.has(id), id));
  ["pf", "ts", "colpire", "danni", "res", "nores", "nota"].forEach(id => assert.ok(!fissi.has(id), id));
});

/* ---- dentro il calcolo della scheda ---- */
const C = { athlete: () => false, saves: ["for", "cos"], skills: ["Atletica"], roleHit: 0, caBonus: () => 1 };
const scheda = effetti => ({ ...base({ effetti }), weapons: [{ id: "w1", n: "Ascia", ab: "for", dice: [1, 8], magic: 0 }], styles: [], asi: [] });

test("scheda: una Forza cambiata cambia modificatore, tiro salvezza, abilità e attacchi", () => {
  const prima = calcola(C, scheda([])), dopo = calcola(C, scheda([{ id: "a", cosa: "for", come: "fisso", n: 20, dura: "sempre" }]));
  assert.equal(prima.M.for, 3); assert.equal(dopo.M.for, 5);
  assert.equal(dopo.saves.for, prima.saves.for + 2);
  assert.equal(dopo.skills.find(s => s.n === "Atletica").v, prima.skills.find(s => s.n === "Atletica").v + 2);
  assert.equal(dopo.atk[0].hit, prima.atk[0].hit + 2); assert.equal(dopo.atk[0].mod, prima.atk[0].mod + 2);
});

test("scheda: bonus a tiri salvezza, per colpire, danni e iniziativa arrivano ai numeri", () => {
  const prima = calcola(C, scheda([]));
  const dopo = calcola(C, scheda([{ id: "a", cosa: "ts", come: "piu", n: 1 }, { id: "b", cosa: "colpire", come: "piu", n: 2 }, { id: "c", cosa: "danni", come: "piu", n: 3 }, { id: "d", cosa: "ini", come: "piu", n: 5 }]));
  assert.equal(dopo.saves.sag, prima.saves.sag + 1);
  assert.equal(dopo.atk[0].hit, prima.atk[0].hit + 2); assert.equal(dopo.atk[0].mod, prima.atk[0].mod + 3);
  assert.equal(dopo.ini, prima.ini + 5);
});

test("scheda: il calcolo dà anche CA, velocità, resistenze e i segni di ciò che è cambiato", () => {
  const X = calcola(C, scheda([{ id: "a", cosa: "ca", come: "piu", n: 2 }]));
  assert.equal(X.ca, 21); assert.equal(X.vel, "9 m"); assert.deepEqual(X.res, ["Fulmine"]); assert.deepEqual(X.segni, { ca: true });
  assert.equal(X.scores.for, 16);
});

test("riposo lungo: gli effetti di un oggetto restano", () => {
  const S = { effetti: [{ id: "a", dura: "oggetto", oggetto: "scudo" }, { id: "b", dura: "riposo" }] };
  assert.deepEqual(dopoRiposoLungo(S).map(e => e.id), ["a"]);
});

/* ---------- la correzione a mano di un numero ---------- */
test("correggi: una sola per numero, si somma, si cambia e a zero sparisce", () => {
  const S = { effetti: [{ id: "e1", nome: "Benedizione", cosa: "ts", come: "piu", n: 2, dura: "conc" }] };
  const uno = { effetti: correggi(S, "ab:Furtività", 2) };
  assert.deepEqual(correzione(uno, "ab:Furtività"), { id: "e2", nome: "Corretto a mano", cosa: "ab:Furtività", come: "piu", n: 2, dura: "sempre", mano: true });
  const due = { effetti: correggi(uno, "ab:Furtività", -1) };
  assert.equal(due.effetti.length, 2); assert.equal(correzione(due, "ab:Furtività").n, -1);
  const tolta = correggi(due, "ab:Furtività", 0);
  assert.deepEqual(tolta, S.effetti); assert.equal(correzione({ effetti: tolta }, "ab:Furtività"), null);
  assert.equal(correzione(S, "ts"), null, "un effetto con lo stesso numero non è una correzione");
});
test("descrivi: anche il critico corretto a mano si legge", () => {
  assert.equal(descrivi({ cosa: "critico", come: "piu", n: -1 }), "Critico −1");
  assert.equal(descrivi({ cosa: "critico", come: "fisso", n: 19 }), "Critico con 19–20");
});
