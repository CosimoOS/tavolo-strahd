/* Gli oggetti collegati al resto della scheda: l'Armatura Cremesi è un oggetto come gli altri, le cariche si contano, si spendono e
   tornano da sole. js/classi/componi.js, js/regole/datiTurno.js, js/regole/possibilita.js, js/regole/zaino.js */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, clone } from "../js/regole/base.js";
import { definizione, ricarica, risorseOggetti } from "../js/regole/oggetti.js";
import { mettiDaParte, riprendi, rinominaOggetto, togliDalloZaino } from "../js/regole/zaino.js";
import { datiTurno } from "../js/regole/datiTurno.js";
import { possibilita, prezzo, usa } from "../js/regole/possibilita.js";
import { dopoAzione, puoIncantesimo } from "../js/regole/turno.js";

const C = PERSONAGGI.rombosogliola;
const scheda = (altro = {}, inv = []) => { const S = { ...clone(C.def), ...altro }; S.inv = [...S.inv, ...inv]; C.vediStato(S); return S; };
const contate = S => C.contate(S.level, calcola(C, S), S), torna = (S, r) => C.tornaCon(r, S.level, calcola(C, S), S);
const turno = S => { const d = datiTurno(C, S); return { d, p: possibilita(d, { chiave: "s:1:0" }) }; };
const voci = p => ["prima", "colpisci", "incantesimi", "altri", "bonus", "azioni", "reazioni", "sempre"].flatMap(k => p[k].map(v => ({ ...v, dove: k })));

/* ---------- l'Armatura Cremesi ---------- */
test("la resistenza al fulmine la dà la Cremesi: quella scritta sulla scheda da prima se ne va, una volta sola", () => {
  const S = scheda(); assert.deepEqual(S.res, [], "sulla scheda non c'è scritta"); assert.deepEqual(calcola(C, S).res, ["Fulmine"], "ma c'è, finché è in sintonia");
  assert.deepEqual(calcola(C, { ...S, attuned: [] }).res, []);
  const vecchia = scheda({ res: ["Fulmine", "Fuoco"] }); assert.equal(C.correggi(vecchia), true); assert.deepEqual(vecchia.res, ["Fuoco"]);
  vecchia.res.push("Fulmine"); assert.equal(C.correggi(vecchia), false); assert.deepEqual(vecchia.res, ["Fuoco", "Fulmine"], "se poi la si scrive a mano, resta");
  assert.equal(C.correggi(scheda()), false, "chi non ce l'ha non cambia");
});
test("Dardo caotico e Fulmine della Cremesi: i loro usi sono quelli di sempre, e tornano con il riposo lungo", () => {
  const S = scheda({ dardo: 2, fulmine: 1 }), { p } = turno(S), v = n => p.incantesimi.find(x => x.nome === n);
  assert.deepEqual([v("Dardo caotico").uso.restano, v("Dardo caotico").disponibile, v("Fulmine").disponibile], [1, true, false], "quelli spesi prima dell'aggiornamento restano spesi");
  assert.deepEqual(ricarica(S, "lungo").campi, { dardo: 0, fulmine: 0 }); assert.deepEqual(ricarica(S, "breve").campi, {});
});

/* ---------- le cariche ---------- */
test("le cariche di un oggetto si contano con le altre risorse, si correggono a mano, e non tornano tutte insieme", () => {
  const S = scheda({}, ["Bacchetta dei dardi incantati", "Borsa da guaritore"]), { k } = risorseOggetti(S).find(r => /bacchetta/i.test(r.nome)), sua = N => contate(N).find(r => r.k === k);
  assert.deepEqual([sua(S).max, sua(S).ogg], [7, "bacchetta dei dardi incantati"]); assert.ok(!contate(S).some(r => /guaritore/i.test(r.nome)), "gli usi di una cosa comune stanno sulla sua pagina");
  assert.equal(sua({ ...S, mano: { ris: { [k]: { max: 10 } } } }).max, 10); assert.equal(sua({ ...S, mano: { ris: { [k]: { via: true } } } }), undefined);
  assert.equal(torna(S, "lungo").includes(k), false, "all'alba ne torna un tot: lo dice il dado"); assert.equal(torna(S, "lungo").includes("dardo"), false, "di ciò che viene da un oggetto si occupa la ricarica degli oggetti");
  assert.ok(torna(S, "lungo").includes("ind") || torna(S, "lungo").includes("re"), "le altre sì");
});
test("corrette a mano, le cariche di un oggetto sono quelle dappertutto: anche per i suoi incantesimi e all'alba", () => {
  const S0 = scheda({}, ["Bacchetta dei dardi incantati"]), { k } = risorseOggetti(S0)[0], S = { ...S0, mano: { ris: { [k]: { max: 10 } } }, [k]: 9 };
  const d = turno(S).p; const v = voci(d).find(x => x.nome === "Dardo incantato"); assert.deepEqual([v.uso.max, v.uso.restano], [10, 1]);
});
test("un incantesimo che costa tre cariche: si lancia solo se ce ne sono tre, e ne spende tre", () => {
  const S = scheda({ attuned: ["Bastone del fuoco"] }, ["Bastone del fuoco"]), { k } = risorseOggetti(S).find(r => /fuoco/i.test(r.nome));
  const { d, p } = turno(S), palla = d.opzioni.find(o => o.n === "Palla di fuoco"), v = voci(p).find(x => x.nome === "Palla di fuoco"), mani = voci(p).find(x => x.nome === "Mani brucianti");
  assert.deepEqual([palla.uso, palla.max, palla.usiRimasti, palla.costo, palla.cariche, palla.disponibile], [k, 10, 10, 3, true, true]);
  assert.equal(prezzo(v.uso), "3 cariche"); assert.equal(prezzo(mani.uso), "1 carica"); assert.equal(usa(S, v, { chiave: "s:1:0" })[k], 3); assert.equal(usa(S, mani, { chiave: "s:1:0" })[k], 1);
  const poche = turno({ ...S, [k]: 8 }), q = n => voci(poche.p).find(x => x.nome === n);
  assert.deepEqual([q("Palla di fuoco").disponibile, q("Palla di fuoco").perche, q("Mani brucianti").disponibile], [false, "Restano 2 cariche", true]); assert.equal(poche.d.opzioni.find(o => o.n === "Palla di fuoco").disponibile, false);
  assert.equal(voci(turno({ ...S, [k]: 10 }).p).find(x => x.nome === "Mani brucianti").perche, "Cariche finite");
  assert.ok(!voci(p).some(x => x.nome === "Bastone del fuoco"), "il bastone da solo non è una voce: lo sono i suoi incantesimi");
});
test("un incantesimo di un oggetto che si lancia con la reazione o con l'azione bonus spende le sue cariche", () => {
  const S = scheda({ attuned: ["Bastone prova"], oggetti: { "bastone prova": { n: "Bastone prova", tipo: "bastone", sint: "sì", t: "Un bastone di prova.", usi: { max: 5, riposo: "lungo" }, inc: [{ n: "Scudo", costo: 2 }, { n: "Passo velato", costo: 1 }] } } }, ["Bastone prova"]);
  const { d } = turno(S), s = d.reazioni.find(r => r.n === "Scudo"), b = d.bonus.find(r => r.n === "Passo velato");
  assert.deepEqual([s.uso, s.costo, s.cariche, s.usiRimasti, s.disponibile], ["og_bastone-prova", 2, true, 5, true]); assert.deepEqual([b.uso, b.costo], ["og_bastone-prova", 1]);
  assert.equal(turno({ ...S, "og_bastone-prova": 4 }).d.reazioni.find(r => r.n === "Scudo").disponibile, false);
});
test("il potere di un oggetto non è un incantesimo: si usa anche dopo averne lanciato uno, e non ferma quelli che vengono dopo", () => {
  const S = scheda({ attuned: ["Corno prova"], oggetti: { "corno prova": { n: "Corno prova", tipo: "meraviglioso", sint: "sì", t: "Un corno di prova.", usi: { max: 5, riposo: "lungo" },
    inc: [{ n: "Fermare il lupo", potere: true, tempo: "Azione bonus", costo: 2, t: "Il lupo si ferma." }, { n: "Passo velato", costo: 1 }] } } }, ["Corno prova"]);
  const { d, p } = turno(S), v = voci(p).find(x => x.nome === "Fermare il lupo");
  assert.deepEqual([v.tipo, v.costo, v.uso.costo, prezzo(v.uso), v.disponibile], ["oggetto", "bonus", 2, "2 cariche", true]);
  assert.equal(d.bonus.find(r => r.n === "Fermare il lupo").tipo, "oggetto");
  const dopo = turno({ ...S, az: dopoAzione(null, "s:1:0", { livello: 2 }) }).p, q = n => voci(dopo).find(x => x.nome === n);
  assert.deepEqual([q("Fermare il lupo").disponibile, q("Passo velato").disponibile], [true, false], "un incantesimo con l'azione bonus invece no");
  const N = { ...S, ...usa(S, v, { chiave: "s:1:0" }) }; assert.equal(puoIncantesimo(N.az, "s:1:0", { come: "azione", livello: 3 }), true);
});
test("il potere di un'arma che scatta quando si colpisce sta tra ciò che si aggiunge ai colpi: costa le sue cariche, non un'azione", () => {
  const S = scheda({ attuned: ["Verga prova"], oggetti: { "verga prova": { n: "Verga prova", tipo: "verga", sint: "sì", t: "Una verga di prova.", usi: { max: 3, riposo: "lungo" },
    inc: [{ n: "Morso", potere: true, tempo: "Quando colpisci", costo: 1, t: "Recuperi 5 PF." }, { n: "Voce più forte", potere: true, tempo: "Quando scacci i non morti", costo: 3, t: "Ti sentono da lontano." }] } } }, ["Verga prova"]);
  const v = voci(turno(S).p), m = v.find(x => x.nome === "Morso"), f = v.find(x => x.nome === "Voce più forte");
  assert.deepEqual([m.dove, m.costo, m.uso.costo, m.segna], ["colpisci", null, 1, true]); assert.deepEqual([f.dove, f.costo, f.uso.costo], ["sempre", null, 3]);
  const N = usa(S, m, { chiave: "s:1:0" }); assert.equal(N[m.uso.k], 1); assert.equal((N.az || {}).azioni || 0, 0, "l'azione resta");
});
test("un oggetto magico che si usa con un'azione compare nel turno, con i suoi usi; quello che conta da solo no", () => {
  const S = scheda({ attuned: ["Perla del potere", "Anello di protezione"] }, ["Perla del potere", "Anello di protezione", "Torcia"]), { p } = turno(S), v = voci(p).find(x => x.nome === "Perla del potere");
  assert.deepEqual([v.dove, v.costo, v.uso.restano, v.uso.max], ["azioni", "azione", 1, 1]); assert.doesNotMatch(v.testo, /^Azione/); assert.ok(!voci(p).some(x => /Anello di protezione|Torcia/.test(x.nome)));
  const N = { ...S, ...usa(S, v, { chiave: "s:1:0" }) }; assert.equal(N[v.uso.k], 1); assert.equal(voci(turno({ ...N, az: null }).p).find(x => x.nome === "Perla del potere").disponibile, false);
});

/* ---------- il nome, metterlo da parte, toglierlo ---------- */
test("rinominato, un oggetto magico resta quello che era, con le cariche che ha già speso", () => {
  const S = scheda({ attuned: ["Anello di protezione"] }, ["Anello di protezione", "Bacchetta dei dardi incantati"]), i = S.inv.indexOf("Anello di protezione"), N = rinominaOggetto(S, i, "L'anello di nonna");
  assert.equal(calcola(C, N).ca, calcola(C, S).ca); assert.equal(calcola(C, N).ca, calcola(C, { ...S, attuned: [] }).ca + 1, "il bonus c'è ancora");
  const d = definizione(N, "L'anello di nonna"); assert.deepEqual([d.n, d.da, d.sint, d.raro], ["L'anello di nonna", "mano", "sì", "raro"]);
  const k = risorseOggetti(S)[0].k, B = rinominaOggetto({ ...S, [k]: 4 }, i + 1, "Bacchetta di Ugo"), k2 = risorseOggetti(B)[0].k; assert.notEqual(k, k2); assert.equal(B[k2], 4); assert.equal(B[k], 0, "il conto vecchio si azzera, non sparisce: l'archivio vuole un valore");
  assert.equal(rinominaOggetto(S, i, "Anello di protezione d'oro").oggetti["anello di protezione d'oro"].n, "Anello di protezione d'oro");
});
test("messo da parte e ripreso, un oggetto che si indossa torna addosso; tolto per sempre, non lascia niente", () => {
  const S = scheda({ addosso: ["occhiali della notte"] }, ["Occhiali della notte"]), i = S.inv.length - 1, via = { ...S, ...mettiDaParte(S, { i }).campi };
  assert.deepEqual(via.addosso, []); const p = riprendi(via, via.daParte[0].id); assert.equal(p.indossato, true); assert.deepEqual(p.campi.addosso, ["occhiali della notte"]);
  const T = togliDalloZaino(S, i); assert.ok(!T.campi.inv.includes("Occhiali della notte")); assert.deepEqual(T.campi.addosso, []); assert.equal(T.tolto, "Occhiali della notte");
  const due = scheda({ addosso: ["occhiali della notte"] }, ["Occhiali della notte", "Occhiali della notte"]); assert.deepEqual(togliDalloZaino(due, due.inv.length - 1).campi.addosso, ["occhiali della notte"], "ne resta uno uguale");
});
