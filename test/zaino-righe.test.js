/* Lo zaino com'è da mostrare (che cosa si porta addosso, che cosa c'è dentro) e gli oggetti scritti o corretti a mano.
   js/regole/zaino.js, js/regole/oggettoMio.js */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, clone } from "../js/regole/base.js";
import { definizione, difesaDi, ricarica, risorseOggetti, serve } from "../js/regole/oggetti.js";
import { aggiungiAlloZaino, gruppiZaino, indossaOggetto, righeZaino } from "../js/regole/zaino.js";
import { comEra, conPezzo, definito, eQuesto, scriviOggetto, valoriOggetto } from "../js/regole/oggettoMio.js";

const C = PERSONAGGI.rombosogliola;
const scheda = (altro = {}) => { const S = { ...clone(C.def), ...altro }; C.vediStato(S); return S; };
const vuota = (inv, altro = {}) => scheda({ inv, attuned: [], indossati: [], addosso: [], weapons: [], ...altro });
const riga = (S, n) => righeZaino(S).find(r => r.nome === n);

/* ---------- le righe ---------- */
test("ogni riga dice che cos'è solo quando serve: un'armatura, un oggetto magico, una pozione; una torcia no", () => {
  const S = vuota(["Torce ×10", "Cotta di maglia +1", "Scudo", "Anello di protezione", "Pozione di guarigione ×2", "Idolo di legno", "Spada lunga +1", "Mezza armatura"]);
  assert.equal(riga(S, "Torce").sotto, ""); assert.equal(riga(S, "Torce").n, 10); assert.equal(riga(S, "Idolo di legno").d, null);
  assert.equal(riga(S, "Cotta di maglia +1").sotto, "CA 17"); assert.equal(riga(S, "Mezza armatura").sotto, "CA 15 + Destrezza, fino a +2"); assert.equal(riga(S, "Scudo").sotto, "+2 alla CA");
  assert.equal(riga(S, "Anello di protezione").sotto, "Anello · raro · richiede sintonia"); assert.equal(riga(S, "Pozione di guarigione").sotto, "Cura 2d4 + 2 PF"); assert.equal(riga(S, "Spada lunga +1").sotto, "Arma · non comune");
});
test("una cosa che nessuno ha descritto lo dice già dalla riga; di quelle note c'è anche la descrizione", () => {
  const S = vuota(["Idolo di legno", "Torce ×10"]);
  assert.deepEqual([riga(S, "Idolo di legno").sotto, riga(S, "Idolo di legno").testo], ["da descrivere", ""]);
  assert.deepEqual([riga(S, "Torce").sotto, riga(S, "Torce").testo], ["", definizione(S, "Torcia").t]); assert.ok(riga(S, "Torce").testo.length > 20);
  const N = { ...S, oggetti: { "idolo di legno": { n: "Idolo di legno", tipo: "altro", t: "Porta fortuna." } } };
  assert.deepEqual([riga(N, "Idolo di legno").sotto, riga(N, "Idolo di legno").testo], ["", "Porta fortuna."]);
});
test("accanto alla descrizione la riga piccola non ripete i numeri che si leggono lì: resta che cos'è, quanto è raro e che cosa gli manca", () => {
  const S = vuota(["Cotta di maglia +1", "Scudo", "Pozione di guarigione ×2", "Anello di protezione", "Torcia", "Idolo di legno", "Bacchetta dei dardi incantati"]), accanto = n => riga(S, n).accanto;
  assert.deepEqual(["Scudo", "Torcia", "Idolo di legno"].map(accanto), ["", "", ""]);
  assert.equal(accanto("Cotta di maglia +1"), "Armatura · rara"); assert.equal(accanto("Pozione di guarigione"), "Pozione · comune");
  assert.equal(accanto("Anello di protezione"), riga(S, "Anello di protezione").sotto); assert.equal(accanto("Bacchetta dei dardi incantati"), "Bacchetta · non comune · 7 cariche su 7");
});
test("in sintonia non serve più ripeterlo; le cariche si leggono sulla riga", () => {
  const S = vuota(["Anello dell'ariete", "Bacchetta dei dardi incantati"], { attuned: ["Anello dell'ariete"] }), k = risorseOggetti(S).find(r => /ariete/.test(r.ogg)).k;
  assert.deepEqual([riga(S, "Anello dell'ariete").sotto, riga(S, "Anello dell'ariete").sintonia], ["Anello · raro · 3 cariche su 3", true]);
  assert.equal(riga({ ...S, [k]: 2 }, "Anello dell'ariete").sotto, "Anello · raro · 1 carica su 3"); assert.equal(riga(S, "Bacchetta dei dardi incantati").sotto, "Bacchetta · non comune · 7 cariche su 7");
});
test("due gruppi: ciò che si ha addosso o in sintonia, e il resto dello zaino; ognuno ricorda il suo posto", () => {
  const S = vuota(["Corda", "Scudo", "Anello di protezione", "Mantello del ciarlatano", "Guanti ladreschi"], { indossati: ["scudo"], attuned: ["Anello di protezione"], addosso: ["guanti ladreschi"] }), g = gruppiZaino(S);
  assert.deepEqual(g.addosso.map(r => [r.nome, r.i, r.addosso, r.sintonia]), [["Scudo", 1, true, false], ["Anello di protezione", 2, false, true], ["Guanti ladreschi", 4, true, false]]);
  assert.deepEqual(g.zaino.map(r => r.nome), ["Corda", "Mantello del ciarlatano"]);
});
test("un'armatura che vuole la sintonia: addosso senza sintonia non conta, e la riga lo dice", () => {
  const S = vuota(["Armatura completa Cremesi"], { indossati: ["armatura completa cremesi"] }); assert.equal(riga(S, "Armatura completa Cremesi").serve, "sintonia");
  assert.match(riga(S, "Armatura completa Cremesi").sotto, /richiede sintonia/);
});

/* ---------- indossare ---------- */
test("indossare: armature e scudi fanno la CA, il resto conta solo se è addosso", () => {
  const S = vuota(["Cotta di maglia", "Corazza di piastre", "Guanti ladreschi"], { indossati: ["cotta di maglia"] });
  const a = indossaOggetto(S, 1); assert.deepEqual([a.messo, a.nome, a.campi], [true, "Corazza di piastre", { indossati: ["corazza di piastre"] }], "un'armatura prende il posto dell'altra");
  const g = indossaOggetto(S, 2); assert.deepEqual([g.messo, g.campi], [true, { addosso: ["guanti ladreschi"] }]); assert.deepEqual(indossaOggetto({ ...S, ...g.campi }, 2), { nome: "Guanti ladreschi", messo: false, campi: { addosso: [] } });
  assert.equal(serve({ ...S, ...g.campi }, "Guanti ladreschi"), "");
  const mano = { ...S }; delete mano.indossati; assert.deepEqual(indossaOggetto(mano, 0).campi, { indossati: ["cotta di maglia"] }, "chi aveva la CA scritta a mano comincia da qui");
});

/* ---------- aggiungere ---------- */
test("aggiungere allo zaino: un oggetto, uno che c'è già, una dotazione che si apre in quello che contiene", () => {
  const S = vuota(["Torcia ×2"]);
  assert.deepEqual(aggiungiAlloZaino(S, "Torcia").campi.inv, ["Torcia ×3"]); assert.deepEqual(aggiungiAlloZaino(S, { n: "Corda di seta" }), { nomi: ["Corda di seta"], campi: { inv: ["Torcia ×2", "Corda di seta"] } });
  const d = definizione({}, "Dotazione da esploratore") || definizione({}, "Dotazione da avventuriero"); assert.ok(d.dentro.length > 3); const r = aggiungiAlloZaino(vuota([]), d);
  assert.equal(r.nomi.length, d.dentro.length); assert.ok(!r.campi.inv.some(t => /dotazione/i.test(t)), "la scatola non resta"); assert.ok(r.campi.inv.some(t => /×/.test(t)), "le quantità sì");
  assert.equal(aggiungiAlloZaino(S, "   ").campi.inv.length, 1, "senza un nome non aggiunge niente");
  assert.deepEqual(aggiungiAlloZaino(vuota(["Torce ×10", "Spada lunga"]), "Torcia").campi.inv, ["Torce ×11", "Spada lunga"], "singolare e plurale sono la stessa cosa");
  assert.deepEqual(aggiungiAlloZaino(vuota(["Spada lunga"]), "Spada lunga +1").campi.inv, ["Spada lunga", "Spada lunga +1"], "una magica no");
  const due = aggiungiAlloZaino(vuota(["Anello di protezione"], { attuned: ["Anello di protezione"] }), "Anello di protezione");
  assert.deepEqual(due.campi, { inv: ["Anello di protezione ×2"], attuned: ["Anello di protezione ×2"] }, "chi era in sintonia ci resta");
});

/* ---------- scriverlo a mano ---------- */
test("un oggetto sconosciuto: si scrive che cos'è e da lì in poi conta", () => {
  const S = vuota(["Idolo di legno"]), v = valoriOggetto(S, 0); assert.deepEqual([v.nome, v.tipo, v.sint, v.max], ["Idolo di legno", "altro", false, 0]);
  const N = scriviOggetto(S, 0, { ...v, tipo: "meraviglioso", raro: "raro", sint: true, chi: "una creatura buona", t: "Un idolo di prova.", max: 3, riposo: "lungo", torna: "1d3" });
  assert.deepEqual(N.oggetti["idolo di legno"], { n: "Idolo di legno", tipo: "meraviglioso", raro: "raro", sint: "una creatura buona", t: "Un idolo di prova.", usi: { max: 3, riposo: "lungo", torna: "1d3" } });
  assert.equal(serve(N, "Idolo di legno"), "sintonia"); assert.equal(risorseOggetti({ ...N, attuned: ["Idolo di legno"] })[0].max, 3); assert.equal(S.oggetti, undefined, "la scheda di prima non si tocca");
  assert.deepEqual(comEra(N, 0).oggetti, {});
});
test("aprire il modulo e salvare senza cambiare niente non scrive niente", () => {
  const S = vuota(["Anello di protezione", "Cotta di maglia +1", "Torce ×3", "Spada lunga +1", "Bacchetta dei dardi incantati", "Boh"]);
  S.inv.forEach((_, i) => assert.equal(scriviOggetto(S, i, valoriOggetto(S, i)), S, S.inv[i]));
});
test("correggere un oggetto che l'app conosce ne fa una copia sulla scheda, con dentro anche ciò che il modulo non mostra", () => {
  const S = vuota(["Anello di protezione"], { attuned: ["Anello di protezione"] }), N = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), t: "Quello di famiglia." });
  assert.equal(N.oggetti["anello di protezione"].t, "Quello di famiglia."); assert.equal(calcola(C, N).ca, calcola(C, S).ca, "i suoi +1 restano"); assert.equal(definizione(N, "Anello di protezione").da, "mano"); assert.equal("da" in N.oggetti["anello di protezione"], false);
});
test("cambiandogli solo il nome resta quello che era, e non serve una copia se l'app lo riconosce ancora", () => {
  const S = vuota(["Cotta di maglia"], { indossati: ["cotta di maglia"] }), N = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), nome: "La vecchia cotta di maglia" });
  assert.deepEqual([N.inv, N.indossati, N.oggetti], [["La vecchia cotta di maglia"], ["la vecchia cotta di maglia"], undefined]); assert.equal(calcola(C, N).ca, calcola(C, S).ca);
  const M = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), nome: "Pelle di drago" }); assert.equal(calcola(C, M).ca, calcola(C, S).ca, "e se non la riconosce più se lo ricorda");
});
test("un'armatura e uno scudo inventati: i numeri scritti sono quelli che contano", () => {
  const S = vuota(["Corazza di ossa", "Disco d'ottone"], { indossati: [] });
  let N = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), tipo: "armatura", base: 15, des: "max2", bonus: 1 }); N = scriviOggetto(N, 1, { ...valoriOggetto(N, 1), tipo: "scudo", base: 2, bonus: 1 });
  assert.deepEqual(difesaDi(N, "Corazza di ossa"), { tipo: "armatura", nome: "Corazza di ossa", base: 15, des: "max2", bonus: 1 }); assert.deepEqual(difesaDi(N, "Disco d'ottone"), { tipo: "scudo", nome: "Disco d'ottone", base: 2, des: "no", bonus: 1 });
  assert.equal(valoriOggetto(N, 0).base, 15); assert.equal(riga(N, "Corazza di ossa").sotto, "CA 16 + Destrezza, fino a +2"); assert.equal(riga(N, "Disco d'ottone").sotto, "+3 alla CA");
});
test("un'arma: di che arma si tratta e quanto è magica", () => {
  const S = vuota(["La Zanna"]), N = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), tipo: "arma", da: "Pugnale", magic: 2 }); assert.deepEqual(N.oggetti["la zanna"].arma, { da: "Pugnale", magic: 2 });
  const M = scriviOggetto(N, 0, { ...valoriOggetto(N, 0), tipo: "altro" }); assert.equal("arma" in M.oggetti["la zanna"], false, "se non è più un'arma non ne ha i numeri");
});
test("i bonus e gli incantesimi di un oggetto si aggiungono, si cambiano e si tolgono uno per uno", () => {
  const S = vuota(["Spilla"], { addosso: [] }); let N = conPezzo(S, 0, "eff", null, { cosa: "ca", come: "piu", n: 1 });
  assert.equal(calcola(C, N).ca, calcola(C, S).ca + 1); N = conPezzo(N, 0, "eff", 0, { cosa: "ca", come: "piu", n: 2 }); assert.equal(calcola(C, N).ca, calcola(C, S).ca + 2);
  N = conPezzo(N, 0, "inc", null, { n: "Luce" }); assert.deepEqual(N.oggetti.spilla.inc, [{ n: "Luce" }]); N = conPezzo(N, 0, "eff", 0, null); assert.equal("eff" in N.oggetti.spilla, false); assert.equal(N.oggetti.spilla.inc.length, 1);
});
test("le cariche scese sotto quelle già spese si fermano al massimo nuovo; «all'alba ne torna 1» è un numero, non un tiro", () => {
  const S = vuota(["Verga"], {}), A = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), tipo: "verga", max: 6, riposo: "lungo", torna: "1" }), B = { ...A, og_verga: 5 };
  assert.deepEqual(ricarica(B, "lungo"), { campi: { og_verga: 4 }, detti: ["Verga: torna 1 carica"] }); assert.equal(scriviOggetto(B, 0, { ...valoriOggetto(B, 0), max: 3 }).og_verga, 3);
});
test("la definizione da un modulo è pulita: niente voci vuote, niente undefined (il database le rifiuta)", () => {
  const d = definito({ nome: " Prova ", tipo: "altro", raro: "", sint: false, chi: "x", t: "  ", su: true, base: 0, des: "no", bonus: 0, da: "", magic: 0, max: 0, riposo: "lungo", torna: "" }, null);
  assert.deepEqual(d, { n: "Prova", tipo: "altro", su: true, t: "" }); assert.ok(Object.values(d).every(x => x !== undefined));
});
test("«è questo»: un nome che l'app non conosce prende la descrizione di un oggetto trovato nell'elenco, e resta com'è scritto", () => {
  const S = vuota(["Vecchia corazza del nonno", "Il cerchietto"]), N = eQuesto(S, 0, definizione({}, "Corazza di piastre")); assert.deepEqual(difesaDi(N, "Vecchia corazza del nonno"), { tipo: "armatura", nome: "Vecchia corazza del nonno", base: 14, des: "max2", bonus: 0 });
  const M = eQuesto(N, 1, definizione({}, "Anello di protezione")); assert.equal(serve(M, "Il cerchietto"), "sintonia"); assert.equal(calcola(C, { ...M, attuned: ["Il cerchietto"] }).ca, calcola(C, M).ca + 1); assert.deepEqual(M.inv, S.inv);
});
