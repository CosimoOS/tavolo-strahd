/* Gli oggetti dello zaino: che cosa sono, quando contano, che cosa danno. js/regole/oggetti.js, js/oggetti/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definizione, conosci, cercaOggetti, inUso, serve, effettiOggetti, incantesimiOggetti, risorseOggetti, difesaDi, armaDi, sottoOggetto, ricarica, bevi, beviECura, radici, CATEGORIE } from "../js/regole/oggetti.js";
import { ELENCO_OGGETTI } from "../js/oggetti/elenco.js";
import { calcola, quantita } from "../js/regole/base.js";
import { conModifiche, coseDi, descrivi, pezziPf, pfInPiu } from "../js/regole/modifiche.js";
import { massimo } from "../js/regole/pf.js";
import { numero, conNumero } from "../js/regole/numeri.js";
import { altriIncantesimi } from "../js/regole/magieScelte.js";
import { rinominaOggetto } from "../js/regole/zaino.js";
import { DOTAZIONI } from "../js/regole/equipaggiamento.js";
import { BACKGROUND } from "../js/regole/creazione.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import { CLASSI } from "../js/classi/index.js";
import { PERSONAGGI } from "../js/personaggi/index.js";

const scheda = (inv = [], altro = {}) => ({ level: 5, ca: 15, speed: "9 m", maxhp: 40, hp: 40, scores: { for: 10, des: 14, cos: 12, int: 10, sag: 10, car: 10 }, res: [], effetti: [], styles: [], asi: [], weapons: [], inv, attuned: [], ...altro });
const semplice = { vediStato() {}, saves: [], skills: [], athlete: () => false, resOggetto: [] };
const prima = (d, k = "ca") => (d.da[k] || []).map(x => x[0]);

/* ---------- che cos'è ---------- */
test("un oggetto si riconosce dal nome, comunque sia scritto", () => {
  const S = scheda(), n = t => (definizione(S, t) || {}).n;
  assert.equal(n("Torcia"), "Torcia"); assert.equal(n("10 torce"), "Torcia"); assert.equal(n("Torce ×10"), "Torcia"); assert.equal(n("TORCIA"), "Torcia");
  assert.equal(n("15 metri di corda di canapa"), "Corda di canapa"); assert.equal(n("Corda di canapa (15 m)"), "Corda di canapa");
  assert.equal(n("Razioni ×5"), "Razioni"); assert.equal(n("anello di protezione"), "Anello di protezione"); assert.equal(n("Ring of Protection"), "Anello di protezione", "anche in inglese");
  assert.equal(definizione(S, "Il quaderno di mia nonna"), null, "di questo non sa niente"); assert.equal(definizione(S, ""), null);
});
test("armi e armature si riconoscono anche con il +1, un materiale o una nota accanto", () => {
  const S = scheda(), a = definizione(S, "Spada lunga +1");
  assert.equal(a.tipo, "arma"); assert.equal(a.raro, "non comune"); assert.match(a.t, /\+1/); assert.deepEqual(armaDi(S, "Spada lunga +1"), { da: "Spada lunga", magic: 1 });
  assert.equal(definizione(S, "Ascia d'argento").tipo, "arma"); assert.match(definizione(S, "Ascia d'argento").t, /argento/i);
  assert.equal(definizione(S, "Cotta di maglia +2").raro, "molto raro"); assert.match(definizione(S, "Cotta di maglia +2").t, /18/, "la CA con il bonus dentro");
  assert.equal(definizione(S, "Scudo con simbolo sacro").tipo, "scudo"); assert.equal(definizione(S, "Frecce d'argento ×12").tipo, "munizioni");
  assert.equal(definizione(S, "Scudo (+1)").raro, "non comune", "il +1 vale anche tra parentesi"); assert.equal(definizione(S, "Cotta di maglia elfica").n, "Cotta elfica", "non è una cotta di maglia");
  assert.equal(definizione(S, "Scudiero"), null); assert.equal(definizione(S, "Lettera all'arco"), null, "la parola in mezzo non basta");
});
test("la parola «scudo» in un gioiello non ne fa uno scudo", () => {
  const S = scheda(["Fermaglio dello scudo", "Anello di scudo mentale"], { indossati: ["fermaglio dello scudo", "anello di scudo mentale"] });
  assert.equal(difesaDi(S, "Fermaglio dello scudo"), null); assert.equal(difesaDi(S, "Anello di scudo mentale"), null); assert.equal(calcola(semplice, S).ca, 12);
  assert.equal(difesaDi(S, "La vecchia cotta di maglia di zio").base, 16, "un'armatura si riconosce anche con altre parole attorno"); assert.equal(definizione(S, "La vecchia cotta di maglia di zio").tipo, "armatura");
});
test("pozioni e pergamene: la qualità tra parentesi conta, e una pergamena sa che incantesimo ha sopra", () => {
  const S = scheda(), p = definizione(S, "Pergamena di Palla di fuoco");
  assert.equal(definizione(S, "Pozione di guarigione (superiore)").n, "Pozione di guarigione superiore"); assert.equal(definizione(S, "2 pozioni di guarigione").n, "Pozione di guarigione");
  assert.deepEqual([p.tipo, p.raro, p.n], ["pergamena", "non comune", "Pergamena di Palla di fuoco"]); assert.match(p.t, /CD 15/); assert.match(p.t, /\+7/);
  assert.equal(definizione(S, "Pergamena di Desiderio").raro, "leggendario"); assert.equal(definizione(S, "Pergamena del conte"), null, "senza un incantesimo che l'app conosce non inventa");
});
test("vale prima quello che si è scritto a mano, poi la campagna, poi il dizionario dell'app", () => {
  conosci({ "anello di protezione": { n: "Anello di protezione", tipo: "anello", t: "Quello della campagna" }, "coppa nera": { n: "Coppa nera", di: ["idolo del conte", "calice"], tipo: "meraviglioso", t: "Una coppa" } });
  const S = scheda([], { oggetti: { "anello di protezione": { n: "Anello di protezione", tipo: "anello", t: "Il mio" } } });
  assert.deepEqual([definizione(S, "Anello di protezione").t, definizione(S, "Anello di protezione").da], ["Il mio", "mano"]);
  assert.deepEqual([definizione(scheda(), "Anello di protezione").t, definizione(scheda(), "Anello di protezione").da], ["Quello della campagna", "campagna"]);
  assert.equal(definizione(scheda(), "Idolo del Conte").n, "Coppa nera", "un oggetto della campagna si trova anche con l'altro nome"); assert.equal(definizione(scheda(), "coppe nere").n, "Coppa nera");
  conosci({}); assert.equal(definizione(scheda(), "Anello di protezione").da, "app"); assert.equal(definizione(scheda(), "calice"), null, "cambiata campagna non resta niente");
});
test("la riga sotto il nome dice che cos'è: tipo, rarità, sintonia", () => {
  assert.equal(sottoOggetto(definizione(scheda(), "Anello di protezione")), "Anello · raro · richiede sintonia");
  const dice = (tipo, raro) => sottoOggetto({ n: "X", tipo, raro });
  assert.deepEqual([dice("pozione", "raro"), dice("arma", "molto raro"), dice("armatura", "leggendario"), dice("bacchetta", "non comune"), dice("munizioni", "non comune"), dice("munizioni", "molto raro"), dice("arma", "artefatto"), dice("bastone", "raro")],
    ["Pozione · rara", "Arma · molto rara", "Armatura · leggendaria", "Bacchetta · non comune", "Munizioni · non comuni", "Munizioni · molto rare", "Arma · artefatto", "Bastone · raro"], "la rarità va d'accordo con la parola che la precede");
  assert.equal(sottoOggetto({ n: "X", tipo: "meraviglioso", raro: "leggendario", sint: "una creatura buona" }), "Oggetto meraviglioso · leggendario · richiede sintonia (una creatura buona)");
  assert.equal(sottoOggetto(definizione(scheda(), "Torcia")), "Equipaggiamento da avventura"); assert.equal(sottoOggetto(null), "");
});

/* ---------- quando conta ---------- */
test("chi richiede la sintonia conta solo con la sintonia, chi si indossa solo addosso, il resto basta averlo", () => {
  const S = scheda(["Anello di protezione", "Stivali molleggiati", "Pietra della buona sorte", "Torcia"]), nomi = N => inUso(N).map(x => x.d.n);
  assert.deepEqual(nomi(S), ["Torcia"], "in fondo allo zaino non danno niente");
  assert.deepEqual(nomi({ ...S, attuned: ["Anello di protezione"] }), ["Anello di protezione", "Torcia"]);
  const occhiali = scheda(["Occhiali della notte"]); assert.deepEqual(nomi(occhiali), []); assert.deepEqual(nomi({ ...occhiali, addosso: ["occhiali della notte"] }), ["Occhiali della notte"]);
  assert.deepEqual(nomi({ ...occhiali, inv: [], addosso: ["occhiali della notte"] }), [], "perso: non conta più");
  assert.equal(serve(S, "Anello di protezione"), "sintonia"); assert.equal(serve(S, "Occhiali della notte"), "addosso"); assert.equal(serve(S, "Torcia"), ""); assert.equal(serve({ ...S, attuned: ["Anello di protezione"] }, "Anello di protezione"), "");
});
test("un'armatura in sintonia ma non addosso non dà niente, quando la CA la calcola l'app", () => {
  const S = scheda(["Armatura completa Cremesi", "Cotta di maglia"], { attuned: ["Armatura completa Cremesi"] }), t = "Armatura completa Cremesi";
  assert.equal(inUso(S).some(x => x.t === t), true, "CA scritta a mano: vale la sintonia"); assert.equal(serve(S, t), "");
  const altra = { ...S, indossati: ["cotta di maglia"] }; assert.equal(inUso(altra).some(x => x.t === t), false); assert.equal(serve(altra, t), "addosso"); assert.deepEqual(calcola(semplice, altra).res, []);
  const sua = { ...S, indossati: ["armatura completa cremesi"] }; assert.deepEqual(calcola(semplice, sua).res, ["Fulmine"]); assert.equal(calcola(semplice, sua).ca, 18);
  assert.equal(serve({ ...sua, attuned: [] }, t), "sintonia");
});
test("Anello di protezione: in sintonia dà +1 alla CA e a tutti i tiri salvezza, e si legge da dove viene", () => {
  const S = scheda(["Anello di protezione"]), X0 = calcola(semplice, S), X = calcola(semplice, { ...S, attuned: ["Anello di protezione"] });
  assert.equal(X.ca, X0.ca + 1); for (const k of ["for", "des", "cos", "int", "sag", "car"]) assert.equal(X.saves[k], X0.saves[k] + 1);
  assert.ok(prima(X).includes("Anello di protezione")); assert.ok(prima(X, "ts:sag").includes("Anello di protezione")); assert.deepEqual(X.segni, {}, "non è un effetto passeggero: il numero non si segna come cambiato");
});
test("Pietra della buona sorte: +1 a tutte le prove, iniziativa e percezione passiva comprese, e ai tiri salvezza", () => {
  const S = scheda(["Pietra della buona sorte"]), A = calcola(semplice, S), B = calcola(semplice, { ...S, attuned: ["Pietra della buona sorte"] });
  B.skills.forEach((s, i) => assert.equal(s.v, A.skills[i].v + 1, s.n)); assert.equal(B.ini, A.ini + 1); assert.equal(B.pp, A.pp + 1); assert.equal(B.saves.cos, A.saves.cos + 1); assert.equal(B.ca, A.ca);
  assert.equal(descrivi({ cosa: "prove", come: "piu", n: 1 }), "Tutte le prove +1"); assert.ok(coseDi("prove"));
});
test("«almeno»: i Guanti del potere orchesco portano la Forza a 19, e a chi ne ha già di più non tolgono niente", () => {
  const S = scheda(["Guanti del potere orchesco"], { attuned: ["Guanti del potere orchesco"] });
  assert.equal(calcola(semplice, S).scores.for, 19); assert.equal(calcola(semplice, { ...S, scores: { ...S.scores, for: 20 } }).scores.for, 20);
  assert.equal(calcola(semplice, { ...S, effetti: [{ id: "e1", nome: "Pozione", cosa: "for", come: "piu", n: 2 }] }).scores.for, 19, "12 con la pozione, 19 con i guanti: non si sommano");
  assert.equal(calcola(semplice, { ...S, effetti: [{ id: "e1", nome: "Cintura", cosa: "for", come: "fisso", n: 21 }] }).scores.for, 21);
  assert.equal(descrivi({ cosa: "for", come: "almeno", n: 19 }), "Forza almeno 19");
  assert.deepEqual(conModifiche(scheda([], { effetti: [{ id: "a", nome: "Pelle di corteccia", cosa: "ca", come: "almeno", n: 16 }] })).ca, 16); assert.deepEqual(conModifiche(scheda([], { ca: 18, effetti: [{ id: "a", nome: "Pelle di corteccia", cosa: "ca", come: "almeno", n: 16 }] })).ca, 18);
});
test("un bonus con un tetto si ferma lì: la Cintura dei nani porta la Costituzione al massimo a 20", () => {
  const con = n => calcola(semplice, scheda(["Cintura dei nani"], { attuned: ["Cintura dei nani"], scores: { for: 10, des: 14, cos: n, int: 10, sag: 10, car: 10 } })).scores.cos;
  assert.deepEqual([con(14), con(19), con(20), con(22)], [16, 20, 20, 22]);
});
test("un punteggio alzato da un oggetto si corregge ancora a mano: la differenza va sopra", () => {
  const S = scheda(["Guanti del potere orchesco"], { attuned: ["Guanti del potere orchesco"] }), N = conNumero(semplice, S, "for", 20);
  assert.equal(calcola(semplice, N).scores.for, 20); assert.equal(N.scores.for, 10, "il punteggio della scheda resta il suo"); assert.equal(numero(semplice, N, calcola(semplice, N), "for").corretto, 1);
});
test("Bracciali della difesa: +2 alla CA solo senza armatura e senza scudo", () => {
  const S = scheda(["Bracciali della difesa", "Scudo", "Cotta di maglia"], { attuned: ["Bracciali della difesa"] }), ca = N => calcola(semplice, N).ca;
  assert.equal(ca(S), 17, "CA scritta a mano: non si sa che cosa indossa, si contano"); assert.equal(ca({ ...S, indossati: [] }), 14); assert.equal(ca({ ...S, indossati: ["scudo"] }), 14); assert.equal(ca({ ...S, indossati: ["cotta di maglia"] }), 16);
});
test("Costituzione più alta: anche i PF massimi, un punto di modificatore per livello", () => {
  const S = scheda(["Amuleto della salute"]), con = { ...S, attuned: ["Amuleto della salute"] };
  assert.equal(pfInPiu(S), 0); assert.equal(pfInPiu(con), 15, "da 12 a 19: +3 di modificatore, per 5 livelli"); assert.equal(massimo(con), 55);
  assert.equal(pfInPiu({ ...S, effetti: [{ id: "a", nome: "Debole", cosa: "cos", come: "piu", n: -4 }] }), -10);
  assert.deepEqual(pezziPf(con), [["Costituzione 19", 15]], "e si legge da dove vengono"); assert.deepEqual(pezziPf({ ...S, effetti: [{ id: "a", nome: "Aiuto", cosa: "pf", come: "piu", n: 5 }] }), [["Aiuto", 5]]);
});
test("una resistenza data da un oggetto c'è finché lo si porta", () => {
  const S = scheda(["Anello di resistenza"], { oggetti: { "anello di resistenza": { n: "Anello di resistenza", tipo: "anello", sint: "sì", eff: [{ cosa: "res", come: "piu", testo: "Freddo" }] } } });
  assert.deepEqual(calcola(semplice, S).res, []); assert.deepEqual(calcola(semplice, { ...S, attuned: ["Anello di resistenza"] }).res, ["Freddo"]);
});

/* ---------- armature e armi ---------- */
test("un'armatura scritta a mano ha i suoi numeri, e la CA li usa", () => {
  const S = scheda(["Corazza del drago"], { indossati: ["corazza del drago"], oggetti: { "corazza del drago": { n: "Corazza del drago", tipo: "armatura", difesa: { tipo: "armatura", nome: "Corazza del drago", base: 14, des: "max2", bonus: 1 } } } });
  assert.deepEqual(difesaDi(S, "Corazza del drago"), { tipo: "armatura", nome: "Corazza del drago", base: 14, des: "max2", bonus: 1 }); assert.equal(calcola(semplice, S).ca, 17);
  assert.equal(difesaDi(S, "Scudo +1").bonus, 1, "le altre si leggono dal nome"); assert.equal(difesaDi(S, "Torcia"), null);
});

test("rinominare un oggetto porta con sé tutto quello che gli è legato", () => {
  const S = scheda(["Anello ×2", "Scudo"], { attuned: ["Anello ×2"], indossati: ["scudo", "anello"], addosso: ["anello"], oggetti: { anello: { n: "Anello", tipo: "anello", t: "Un anello" } },
    effetti: [{ id: "e1", nome: "Forte", cosa: "for", come: "piu", n: 1, dura: "oggetto", oggetto: "anello" }], weapons: [{ id: "w1", n: "Anello" }] });
  const N = rinominaOggetto(S, 0, "Anello di Elsa");
  assert.deepEqual([N.inv, N.attuned, N.indossati, N.addosso], [["Anello di Elsa ×2", "Scudo"], ["Anello di Elsa ×2"], ["scudo", "anello di elsa"], ["anello di elsa"]]);
  assert.deepEqual(Object.keys(N.oggetti), ["anello di elsa"]); assert.equal(N.oggetti["anello di elsa"].n, "Anello di Elsa"); assert.equal(N.effetti[0].oggetto, "anello di elsa"); assert.equal(N.weapons[0].n, "Anello di Elsa");
  assert.deepEqual(S.inv, ["Anello ×2", "Scudo"], "quella di partenza non si tocca"); assert.equal(rinominaOggetto(S, 0, "  "), S, "senza un nome non cambia niente");
});

/* ---------- incantesimi e usi ---------- */
test("gli incantesimi di un oggetto: ci sono finché si porta, con i loro usi, la loro CD e il testo dell'elenco", () => {
  const S = scheda(["Bacchetta dei dardi incantati", "Bastone di guarigione"], { attuned: [] });
  const b = incantesimiOggetti(S); assert.deepEqual(b.map(i => i.n), ["Dardo incantato"], "la bacchetta non chiede sintonia, il bastone sì");
  assert.ok(b[0].extra && b[0].t.length > 20); assert.equal(b[0].ogg, "bacchetta dei dardi incantati"); assert.equal(b[0].max, 7);
  assert.equal(altriIncantesimi(S).length, 1, "stanno con quelli che non vengono da una classe");
  const con = incantesimiOggetti({ ...S, attuned: ["Bastone di guarigione"] }).filter(i => i.ogg === "bastone di guarigione");
  assert.ok(con.length >= 2); assert.equal(new Set(con.map(i => i.k)).size, 1, "un bastone ha le cariche in comune"); assert.ok(con.some(i => i.costo > 1), "e certi incantesimi ne costano di più");
});
test("gli usi di un oggetto si contano come una risorsa, e tornano da soli", () => {
  const S = scheda(["Bacchetta dei dardi incantati"]), r = risorseOggetti(S); assert.equal(r.length, 1); assert.equal(r[0].max, 7); assert.match(r[0].nome, /dardi incantati/i);
  const k = r[0].k, usata = { ...S, [k]: 6 };
  assert.deepEqual(ricarica(usata, "breve", () => 5), { campi: {}, detti: [] }); assert.deepEqual(ricarica(usata, "lungo", () => 5), { campi: { [k]: 1 }, detti: ["Bacchetta dei dardi incantati: tornano 5 cariche"] });
  assert.deepEqual(ricarica({ ...S, [k]: 3 }, "lungo", () => 7).campi, { [k]: 0 }, "mai più di quante ne ha"); assert.deepEqual(ricarica(S, "lungo", () => 5), { campi: {}, detti: [] }, "piena: niente da dire");
});
test("un oggetto tolto di dosso o messo da parte si ricarica lo stesso: all'alba non conta chi lo porta", () => {
  const k = risorseOggetti(scheda(["Bastone di guarigione"], { attuned: ["Bastone di guarigione"] }))[0].k;
  assert.deepEqual(ricarica(scheda(["Bastone di guarigione"], { [k]: 4 }), "lungo", () => 5).campi, { [k]: 0 });
  assert.deepEqual(ricarica(scheda([], { [k]: 4, daParte: [{ id: "p1", t: "Bastone di guarigione", armi: [] }] }), "lungo", () => 5).campi, { [k]: 0 });
});

test("bere una pozione: ne resta una in meno, i PF li dicono i dadi, e l'effetto si scrive tra quelli in corso", () => {
  const S = scheda(["Pozione di guarigione ×2", "Pozione della forza dei giganti del fuoco"]);
  assert.deepEqual(bevi(S, 0).cura, { n: 2, f: 4, piu: 2 }); assert.deepEqual(bevi(S, 0).campi.inv, ["Pozione di guarigione", "Pozione della forza dei giganti del fuoco"]);
  const f = bevi(S, 1); assert.deepEqual(f.campi.inv, ["Pozione di guarigione ×2"]); assert.equal(f.cura, null); assert.equal(f.dura, "1 ora");
  assert.deepEqual(f.campi.effetti.map(({ nome, cosa, come, n, dura }) => ({ nome, cosa, come, n, dura })), [{ nome: "Pozione della forza dei giganti del fuoco", cosa: "for", come: "almeno", n: 25, dura: "riposo" }]);
  assert.equal(calcola(semplice, { ...S, ...f.campi }).scores.for, 25); assert.equal(bevi(scheda(["Torcia"]), 0), null, "una torcia non si beve");
});

/* ---------- la ricerca ---------- */
test("cercare: per nome, anche a pezzi e senza accenti; prima quelli della campagna", () => {
  conosci({ "coppa nera": { n: "Coppa nera", tipo: "meraviglioso", t: "Una coppa" } });
  assert.equal(cercaOggetti("coppa")[0].n, "Coppa nera"); assert.equal(cercaOggetti("coppa")[0].da, "campagna");
  assert.ok(cercaOggetti("protez").some(o => o.n === "Anello di protezione")); assert.ok(cercaOggetti("protection").some(o => o.n === "Anello di protezione")); assert.ok(cercaOggetti("spada").some(o => o.n === "Spada lunga"));
  assert.deepEqual(cercaOggetti("zzzz"), []); assert.ok(cercaOggetti("").length > 150, "senza una parola, tutto"); conosci({});
});

/* ---------- il dizionario è scritto bene ---------- */
test("ogni oggetto che l'app può mettere in uno zaino ha la sua descrizione", () => {
  const tutti = [...Object.values(DOTAZIONI).flat(), ...Object.values(BACKGROUND).flatMap(b => b.oggetti || []), ...Object.values(CLASSI).flatMap(c => c.creazione ? [...(c.creazione.equip.oggetti || []), ...(c.creazione.equip.armi || [])] : []), ...Object.values(PERSONAGGI).flatMap(p => p.def.inv)]
    .filter(t => !DOTAZIONI[t] && t !== "Colpo senz'armi");
  assert.deepEqual([...new Set(tutti.filter(t => !(definizione(scheda(), t) || {}).t).map(t => quantita(t).nome))], []);
});
test("il dizionario: niente doppioni, tutto con un tipo, un testo e numeri che l'app capisce", () => {
  const visti = new Map(), incNoti = new Set(ELENCO.map(i => i.n));
  for (const o of ELENCO_OGGETTI) {
    assert.ok(o.n && o.t && o.t.length >= 12, `${o.n}: manca la descrizione`); assert.ok(CATEGORIE[o.tipo], `${o.n}: tipo ${o.tipo}`); assert.ok(!/[“”]|\.\.\.|  /.test(o.t), `${o.n}: scrittura`);
    for (const n of [o.n, ...(o.di || [])]) { const k = n.toLowerCase(); assert.ok(!visti.has(k), `${n}: c'è due volte (${visti.get(k)}, ${o.n})`); visti.set(k, o.n); }
    if (o.raro) assert.ok(["comune", "non comune", "raro", "molto raro", "leggendario", "artefatto"].includes(o.raro), `${o.n}: ${o.raro}`);
    for (const e of o.eff || []) { const c = coseDi(e.cosa); assert.ok(c, `${o.n}: ${e.cosa}`); assert.ok(["piu", "fisso", "almeno"].includes(e.come), o.n); assert.ok(c.testo ? e.testo : Number.isFinite(e.n), `${o.n}: ${e.cosa}`); }
    for (const i of o.inc || []) assert.ok(incNoti.has(i.n) || i.t, `${o.n}: l'incantesimo «${i.n}» non è nell'elenco e non ha un testo`);
    if (o.usi) assert.ok(o.usi.max > 0 && ["breve", "lungo", ""].includes(o.usi.riposo), o.n);
  }
  assert.ok(ELENCO_OGGETTI.length > 180, `solo ${ELENCO_OGGETTI.length}`);
});
test("due oggetti diversi non si confondono: singolare e plurale portano a uno solo", () => {
  const viste = new Map();
  for (const o of ELENCO_OGGETTI) for (const n of [o.n, ...(o.di || [])]) { const k = radici(n); assert.ok(!viste.has(k) || viste.get(k) === o.n, `«${n}» (${o.n}) si confonde con ${viste.get(k)}`); viste.set(k, o.n); assert.equal((definizione(scheda(), n) || {}).n, o.n, n); }
});

test("bere una pozione che cura: una in meno, e i PF partono da quelli di adesso", () => {
  const S = { ...scheda(["Torcia", "Pozione di guarigione ×2"]), hp: 5, deathS: 1, deathF: 2 }, m = massimo(S);
  const N = beviECura(S, 1, 9);
  assert.equal(N.hp, Math.min(m, 14)); assert.deepEqual(N.inv, ["Torcia", "Pozione di guarigione"]);
  assert.deepEqual([N.deathS, N.deathF], [1, 2], "non era a terra: quei conti non si toccano");
  assert.equal(beviECura({ ...S, hp: 2 }, 1, 9).hp, Math.min(m, 11), "se intanto il master ha segnato un danno, si riparte da lì");
  const T = beviECura({ ...S, hp: 0 }, 1, 9); assert.deepEqual([T.hp, T.deathS, T.deathF], [Math.min(m, 9), 0, 0], "chi era a terra si rialza");
  assert.equal(beviECura(S, 0, 9), null, "una torcia non si beve"); assert.equal(beviECura(S, -1, 9), null, "non c'è più");
});
