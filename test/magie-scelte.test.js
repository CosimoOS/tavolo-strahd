/* Gli incantesimi e i trucchetti che ci si mette sulla scheda: dall'elenco della classe, da qualunque altro elenco,
   o scritti a mano. Il limite avvisa ma non blocca: al tavolo decide il master. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { calcola, clone } from "../js/regole/base.js";
import { ELENCO, incantesimiDi, trucchettiDi } from "../js/classi/incantesimi.js";
import { MANUALI, AGGIUNTE_TASHA } from "../js/classi/incantesimiManuali.js";
import { conto, metti, togli, cercaIncantesimi, mio, togliMio, daScegliere, fraseMancanti, invitoMagie, residuo } from "../js/regole/magieScelte.js";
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

/* ---------- correggere, riportare com'era, togliere; e gli incantesimi che non vengono dalla classe ---------- */
import { altriIncantesimi, riportaIncantesimo, riscrivi, togliIncantesimo } from "../js/regole/magieScelte.js";
const conCura = () => ({ ...clone(petrus.def), preparati_druido: ["Cura ferite", "Intralciare"] });

test("riscrivere un incantesimo dell'elenco: resta al suo posto con le tue parole, e si riporta com'era", () => {
  const S = Object.freeze(conCura()), N = riscrivi(S, { n: "Cura ferite" }, { n: "Cura ferite", liv: 1, t: "Cura 2d8: regola del nostro tavolo" }, "preparati_druido");
  const [i] = magie(N)[1].scelti; assert.deepEqual([i.n, i.t, i.mio], ["Cura ferite", "Cura 2d8: regola del nostro tavolo", true]);
  assert.deepEqual(N.preparati_druido, S.preparati_druido);
  const R = riportaIncantesimo(N, "Cura ferite"); assert.ok(!magie(R)[1].scelti[0].mio); assert.deepEqual(R.preparati_druido, S.preparati_druido);
});
test("cambiandogli nome prende il posto di quello di prima, dove stava", () => {
  const N = riscrivi(conCura(), { n: "Cura ferite" }, { n: "Mani di Lia", liv: 1, t: "Cura" }, "preparati_druido");
  assert.deepEqual(N.preparati_druido, ["Mani di Lia", "Intralciare"]); assert.equal(magie(N)[1].scelti[0].mio, true);
  const due = riscrivi(N, { n: "Mani di Lia", mio: true }, { n: "Mani di Eva", liv: 2, t: "Cura" }, "preparati_druido");
  assert.deepEqual(due.preparati_druido, ["Mani di Eva", "Intralciare"]); assert.deepEqual(due.incantesimiMiei.map(i => i.n), ["Mani di Eva"], "quello di prima non resta in giro");
});
test("uno sempre pronto si riscrive, si rinomina e si toglie", () => {
  const { rex } = PERSONAGGI, S = clone(rex.def), di = N => rex.magie(N.level, calcola(rex, N), N), fissi = N => di(N).flatMap(m => m.fissi);
  const [fisso] = fissi(S), { chiave } = di(S)[0]; assert.ok(fisso, "Rex ne ha, dal suo giuramento");
  assert.equal(fissi(riscrivi(S, { ...fisso, fisso: true }, { ...fisso, t: "Mio" }, chiave)).find(i => i.n === fisso.n).t, "Mio");
  const N = riscrivi(S, { ...fisso, fisso: true }, { ...fisso, n: "Nebbia di Ugo" }, chiave);
  assert.ok(!fissi(N).some(i => i.n === fisso.n)); assert.ok(N[chiave].includes("Nebbia di Ugo"));
  assert.ok(!fissi(togliIncantesimo(S, { ...fisso, fisso: true })).some(i => i.n === fisso.n));
});
test("togliendone uno scelto se ne va dalla scheda, ma la tua versione resta da ripescare", () => {
  const N = riscrivi(conCura(), { n: "Cura ferite" }, { n: "Cura ferite", liv: 1, t: "Mia" }, "preparati_druido"), T = togliIncantesimo(N, { n: "Cura ferite", mio: true });
  assert.deepEqual(T.preparati_druido, ["Intralciare"]); assert.equal(T.incantesimiMiei.length, 1);
});
test("un incantesimo che viene da un oggetto o da un dono: per chiunque, con i suoi usi, che tornano con il riposo", () => {
  const { rombosogliola } = PERSONAGGI, S = Object.freeze({ ...clone(rombosogliola.def), attuned: [] });   // senza la Cremesi, che ne porta di suoi
  const N = riscrivi(S, null, { n: "Passo velato", liv: 2, t: "Ti teletrasporti di 9 m", extra: true, max: 2, riposo: "lungo" });
  const [i] = altriIncantesimi(N); assert.deepEqual([i.n, i.max, i.riposo, i.extra], ["Passo velato", 2, "lungo", true]); assert.equal(N[i.k], 0);
  const X = calcola(rombosogliola, N); assert.ok(rombosogliola.tornaCon("lungo", N.level, X, N).includes(i.k)); assert.ok(!rombosogliola.tornaCon("breve", N.level, X, N).includes(i.k));
  const due = riscrivi(N, null, { n: "Luce", liv: 0, t: "Fa luce", extra: true }); assert.equal(altriIncantesimi(due).length, 2); assert.ok(!altriIncantesimi(due)[1].k, "senza usi contati");
  const cambiato = riscrivi(due, i, { ...i, n: "Passo di nebbia", max: 3 }); assert.equal(altriIncantesimi(cambiato).find(x => x.n === "Passo di nebbia").k, i.k, "la sua chiave resta: gli usi spesi non si perdono");
  assert.deepEqual(altriIncantesimi(togliIncantesimo(due, i)).map(x => x.n), ["Luce"]);
  assert.ok(!magie(riscrivi(conCura(), null, { n: "Luce lunare", liv: 1, t: "", extra: true })).some(m => m.scelti.some(x => x.n === "Luce lunare")), "non conta tra quelli della classe");
});

test("il residuo di una classe si legge a parole, e cala a ogni scelta", () => {
  const t = (n, limite) => ({ parte: "trucchetti", ...conto(n, limite) }), i = (n, limite) => ({ parte: "incantesimi", ...conto(n, limite) });
  assert.deepEqual([0, 1, 2].map(n => residuo([i(n, 3)])), ["3 da scegliere", "2 da scegliere", "1 da scegliere"]);
  assert.equal(residuo([i(4, 4)]), "4 su 4 scelti"); assert.equal(residuo([t(2, 2), i(5, 4)]), "5 su 4 scelti", "uno in più si vede, e non blocca");
  assert.equal(residuo([t(1, 2), i(3, 3)]), "1 trucchetto da scegliere"); assert.equal(residuo([t(1, 2), i(0, 3)]), "1 trucchetto e 3 incantesimi da scegliere");
});
test("il pulsante dopo il livello dice quanti incantesimi si vanno a scegliere", () => {
  const v = (parte, mancano) => ({ parte, mancano });
  assert.equal(invitoMagie([v("incantesimi", 4)]), "Scegli i 4 incantesimi"); assert.equal(invitoMagie([v("incantesimi", 1)]), "Scegli l'incantesimo");
  assert.equal(invitoMagie([v("incantesimi", 3), v("incantesimi", 1)]), "Scegli i 4 incantesimi", "due classi insieme");
  assert.equal(invitoMagie([v("trucchetti", 1)]), "Scegli il trucchetto"); assert.equal(invitoMagie([v("trucchetti", 2)]), "Scegli i 2 trucchetti");
  assert.equal(invitoMagie([v("trucchetti", 1), v("incantesimi", 3)]), "Scegli trucchetti e incantesimi");
});
