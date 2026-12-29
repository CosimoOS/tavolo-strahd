/* Gli incantesimi e i trucchetti che ci si mette sulla scheda: dall'elenco della classe, da qualunque altro elenco,
   o scritti a mano. Il limite avvisa ma non blocca: al tavolo decide il master. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, clone } from "../js/regole/base.js";
import { ELENCO, incantesimiDi, trucchettiDi } from "../js/classi/incantesimi.js";
import { MANUALI, AGGIUNTE_TASHA } from "../js/classi/incantesimiManuali.js";
import { conto, metti, togli, cercaIncantesimi, mio, togliMio, daScegliere, fraseMancanti } from "../js/regole/magieScelte.js";
import { comeSiLancia } from "../js/regole/magia.js";

const { petrus } = PERSONAGGI;
const magie = S => petrus.magie(S.level, calcola(petrus, S), S);

test("un incantesimo fuori dall'elenco della classe si può avere lo stesso, segnato", () => {
  const S = clone(petrus.def); S.preparati_druido = ["Cura ferite", "Palla di fuoco"];
  const d = magie(S)[1];
  assert.deepEqual(d.scelti.map(i => [i.n, i.liv, !!i.fuori]), [["Cura ferite", 1, false], ["Palla di fuoco", 3, true]]);
  S.trucchetti_druido = ["Guida", "Dardo di fuoco"];
  assert.deepEqual(magie(S)[1].trucchetti.scelti.map(i => [i.n, !!i.fuori]), [["Guida", false], ["Dardo di fuoco", true]]);
});

test("un incantesimo scritto a mano si comporta come gli altri", () => {
  const S = clone(petrus.def);
  S.incantesimiMiei = [{ n: "Scintilla del mercante", liv: 1, t: "Una moneta diventa una lucciola.", conc: true }];
  S.preparati_druido = ["Scintilla del mercante"];
  const [i] = magie(S)[1].scelti;
  assert.deepEqual([i.n, i.liv, i.conc, i.mio], ["Scintilla del mercante", 1, true, true]);
});

test("un nome che non esiste più non rompe la scheda", () => {
  const S = clone(petrus.def); S.preparati_druido = ["Sparito nel nulla"];
  const [i] = magie(S)[1].scelti;
  assert.equal(i.n, "Sparito nel nulla"); assert.equal(typeof i.t, "string"); assert.ok(Number.isInteger(i.liv));
});

test("il conto dice quanti ne mancano o quanti sono in più, senza bloccare", () => {
  assert.deepEqual(conto(1, 3), { n: 1, limite: 3, mancano: 2, inPiu: 0, testo: "1 di 3" });
  assert.deepEqual(conto(3, 3), { n: 3, limite: 3, mancano: 0, inPiu: 0, testo: "3 di 3" });
  assert.deepEqual(conto(5, 3), { n: 5, limite: 3, mancano: 0, inPiu: 2, testo: "5 di 3" });
});

test("mettere e togliere: senza doppioni, e senza toccare la scheda di partenza", () => {
  const S = { preparati_druido: ["Cura ferite"] };
  assert.deepEqual(metti(S, "preparati_druido", "Intralciare").preparati_druido, ["Cura ferite", "Intralciare"]);
  assert.deepEqual(metti(S, "preparati_druido", "Cura ferite").preparati_druido, ["Cura ferite"]);
  assert.deepEqual(togli(S, "preparati_druido", "Cura ferite").preparati_druido, []);
  assert.deepEqual(metti({}, "trucchetti_mago", "Luce").trucchetti_mago, ["Luce"]);
  assert.deepEqual(S.preparati_druido, ["Cura ferite"]);
});

test("cercare: maiuscole e accenti non contano, e cerca anche nel testo", () => {
  const l = [{ n: "Cecità/Sordità", liv: 2, t: "Una creatura." }, { n: "Cura ferite", liv: 1, t: "Recupera PF." }, { n: "Bacche benefiche", liv: 1, t: "Ognuna cura 1 PF." }];
  assert.deepEqual(cercaIncantesimi(l, "cecita").map(i => i.n), ["Cecità/Sordità"]);
  assert.deepEqual(cercaIncantesimi(l, "CURA").map(i => i.n), ["Cura ferite", "Bacche benefiche"], "prima chi ce l'ha nel nome");
  assert.equal(cercaIncantesimi(l, "  ").length, 3);
});

test("scriverne uno a mano: pulito, con un livello valido, e chi ha lo stesso nome si aggiorna", () => {
  const S = mio({}, { n: "  Lume   di Vallaki ", liv: "2", t: " Fa luce. ", conc: false, rituale: true });
  assert.deepEqual(S.incantesimiMiei, [{ n: "Lume di Vallaki", liv: 2, t: "Fa luce.", rituale: true }]);
  assert.deepEqual(mio(S, { n: "Lume di Vallaki", liv: 12, t: "Più forte." }).incantesimiMiei, [{ n: "Lume di Vallaki", liv: 9, t: "Più forte." }]);
  assert.equal(mio(S, { n: "   ", liv: 1, t: "x" }), S, "senza nome non si salva");
  /* toglierlo lo toglie anche da dove era scelto */
  const T = togliMio({ ...S, preparati_druido: ["Lume di Vallaki", "Cura ferite"], trucchetti_druido: ["Guida"] }, "Lume di Vallaki");
  assert.deepEqual([T.incantesimiMiei, T.preparati_druido, T.trucchetti_druido], [[], ["Cura ferite"], ["Guida"]]);
});

test("gli incantesimi dei loro manuali: forma giusta, nessun nome doppio, testi brevi", () => {
  assert.equal(new Set(ELENCO.map(i => i.n)).size, ELENCO.length, `doppi: ${ELENCO.map(i => i.n).filter((n, k, a) => a.indexOf(n) !== k)}`);
  assert.ok(MANUALI.length >= 60, `sono ${MANUALI.length}`);
  for (const i of MANUALI) {
    assert.ok(i.n && Number.isInteger(i.liv) && i.liv >= 0 && i.liv <= 9 && Array.isArray(i.classi) && i.classi.length, i.n);
    assert.ok(i.t.length >= 30 && i.t.length <= 260, `${i.n}: ${i.t.length} caratteri`);
    assert.ok(["PHB", "Tasha"].includes(i.fonte), i.n);
  }
});

test("Tasha allarga gli elenchi delle classi solo se è acceso", () => {
  assert.ok(!incantesimiDi("druido").some(i => i.n === "Rinascita"));
  assert.ok(incantesimiDi("druido", { tasha: true }).some(i => i.n === "Rinascita"));
  assert.ok(!trucchettiDi("mago").some(i => i.n === "Lama roboante"));
  assert.ok(trucchettiDi("mago", { tasha: true }).some(i => i.n === "Lama roboante"));
  assert.ok(trucchettiDi("warlock").some(i => i.n === "Amicizia"), "quelli del Manuale del Giocatore ci sono sempre");
  assert.ok(incantesimiDi("warlock").some(i => i.n === "Sortilegio"));
  for (const [classe, nomi] of Object.entries(AGGIUNTE_TASHA)) nomi.forEach(n => assert.ok(ELENCO.some(i => i.n === n), `${classe}: ${n}`));
});

test("quando si lancia: si può dire anche per quelli scritti a mano", () => {
  const S = mio({}, { n: "Schermo", liv: 1, t: "Para.", tempo: "Reazione" });
  assert.equal(S.incantesimiMiei[0].tempo, "Reazione");
  assert.equal(comeSiLancia(S.incantesimiMiei[0]), "Reazione");
  assert.ok(!("tempo" in mio({}, { n: "Lampo", liv: 1, t: "", tempo: "Azione" }).incantesimiMiei[0]), "l'azione è il caso normale: non si scrive");
});

test("che cosa resta da scegliere, classe per classe, e come si dice", () => {
  const S = clone(petrus.def); S.trucchetti_druido = ["Guida"]; S.preparati_druido = ["Cura ferite"];
  const m = daScegliere(magie(S));
  assert.deepEqual(m.map(x => [x.classe, x.parte, x.mancano]), [["druido", "trucchetti", 1], ["druido", "incantesimi", 2]]);
  assert.equal(fraseMancanti(m), "1 trucchetto e 2 incantesimi");
  assert.equal(fraseMancanti([{ parte: "incantesimi", mancano: 1 }]), "1 incantesimo");
  assert.equal(fraseMancanti([{ parte: "trucchetti", mancano: 2 }, { parte: "incantesimi", mancano: 1 }, { parte: "incantesimi", mancano: 3 }]), "2 trucchetti e 4 incantesimi");
  assert.equal(fraseMancanti([]), "");
  S.trucchetti_druido = ["Guida", "Luce"]; S.preparati_druido = ["Cura ferite", "Intralciare", "Amicizia con gli animali", "Onda tonante"];
  assert.deepEqual(daScegliere(magie(S)), [], "chi ne ha di più non ha niente da scegliere");
});
