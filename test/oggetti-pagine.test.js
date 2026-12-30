/* Le regole che servono alle pagine degli oggetti: la pagina di uno, la ricerca, uno nuovo scritto a mano (js/cose/oggetto.js, js/sceltaOggetti.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { aCariche, cercaOggetti, conosci, definizione, incantesimiDellOggetto, quantoCosta, reparti, risorseOggetti, tornaUsi } from "../js/regole/oggetti.js";
import { conPezzo, incDefinito, nuovoOggetto, scriviOggetto, valoriInc, valoriOggetto } from "../js/regole/oggettoMio.js";
import { conAttaccoDi, valoriDaOggetto } from "../js/regole/attacchi.js";
import { perOggetto, spendiCariche, usoDellOggetto } from "../js/regole/oggetti.js";
import { conMassimo } from "../js/regole/pf.js";
import { righeZaino, rinominaOggetto } from "../js/regole/zaino.js";
import { sottoRisorsa } from "../js/regole/aMano.js";
import { livelloDi } from "../js/regole/magia.js";
import { ELENCO_OGGETTI } from "../js/oggetti/elenco.js";

const S0 = { inv: [], attuned: [], weapons: [], effetti: [], scores: { for: 10, des: 14, cos: 12, int: 10, sag: 10, car: 10 }, styles: [], ca: 12, hp: 20, maxhp: 20, level: 3 };

test("ogni oggetto dell'app sta in un reparto solo, e nessun reparto è vuoto", () => {
  conosci({});
  const r = reparti(), dentro = r.flatMap(x => x.gruppi.flatMap(g => g.lista));
  assert.deepEqual(r.map(x => x.id), ["avventura", "armi", "armature", "pozioni", "magici"]);
  assert.equal(dentro.length, ELENCO_OGGETTI.length);
  assert.equal(new Set(dentro.map(o => o.n)).size, ELENCO_OGGETTI.length);
  assert.ok(r.every(x => x.gruppi.length && x.gruppi.every(g => g.nome && g.lista.length)));
  const di = n => r.find(x => x.gruppi.some(g => g.lista.some(o => o.n === n))).id;
  assert.equal(di("Torcia"), "avventura"); assert.equal(di("Spada lunga"), "armi"); assert.equal(di("Scudo"), "armature");
  assert.equal(di("Pozione di guarigione"), "pozioni"); assert.equal(di("Anello di protezione"), "magici");
});

test("gli oggetti della campagna hanno il loro reparto, e viene per primo", () => {
  conosci({ "lama di cenere": { n: "Lama di cenere", tipo: "arma", raro: "raro", t: "Una lama." } });
  const r = reparti();
  assert.equal(r[0].id, "campagna");
  assert.deepEqual(r[0].gruppi.flatMap(g => g.lista).map(o => o.n), ["Lama di cenere"]);
  assert.equal(cercaOggetti("cenere")[0].da, "campagna");
  conosci({});
});

test("quanto costa lanciare un incantesimo di un oggetto si dice in due parole", () => {
  assert.equal(quantoCosta({ n: "Luce" }), "a volontà");
  assert.equal(quantoCosta({ cariche: true, max: 7 }), "1 carica");
  assert.equal(quantoCosta({ cariche: true, costo: 3, max: 7 }), "3 cariche");
  assert.equal(quantoCosta({ max: 1, riposo: "lungo" }), "una volta al giorno");
  assert.equal(quantoCosta({ max: 3, riposo: "lungo" }), "3 volte al giorno");
  assert.equal(quantoCosta({ max: 1, riposo: "breve" }), "una volta per riposo");
  assert.equal(quantoCosta({ max: 2, riposo: "" }), "2 volte in tutto");
});

test("quando tornano gli usi di un oggetto si legge in una frase", () => {
  assert.equal(tornaUsi({ max: 7, riposo: "lungo", torna: "1d6+1" }), "All'alba ne tornano 1d6 + 1");
  assert.equal(tornaUsi({ max: 7, riposo: "lungo", torna: "1" }), "All'alba ne torna 1");
  assert.equal(tornaUsi({ max: 3, riposo: "lungo" }), "Tornano tutti all'alba");
  assert.equal(tornaUsi({ max: 1, riposo: "lungo" }), "Torna ogni giorno all'alba");
  assert.equal(tornaUsi({ max: 1, riposo: "breve" }), "Torna con un riposo breve");
  assert.equal(tornaUsi({ max: 3, riposo: "" }), "Finiti gli usi, l'oggetto è consumato");
});

test("le cariche tornano tutte, gli usi tornano tutti", () => {
  assert.equal(tornaUsi({ max: 3, riposo: "lungo" }, true), "Tornano tutte all'alba");
  assert.equal(tornaUsi({ max: 3, riposo: "breve" }, true), "Tornano tutte con un riposo breve");
  assert.equal(tornaUsi({ max: 3, riposo: "" }, true), "Finite le cariche, l'oggetto è consumato");
  assert.equal(tornaUsi({ max: 1, riposo: "" }, true), "Finite le cariche, l'oggetto è consumato");
  const S = { ...S0, inv: ["Borsa da guaritore", "Amuleto del guado"], oggetti: { "amuleto del guado": { n: "Amuleto del guado", tipo: "meraviglioso" } } };
  assert.equal(aCariche(definizione(S, "Borsa da guaritore")), false); assert.equal(aCariche(definizione(S, "Amuleto del guado")), true);
});

test("tra le risorse, un oggetto dice che cosa si fa con le sue cariche e quando tornano", () => {
  const sotto = (o, altro = {}) => { const S = { ...S0, inv: [o.n || o], attuned: [o.n || o], oggetti: o.n ? { [o.n.toLowerCase()]: o } : {}, ...altro }; return sottoRisorsa(risorseOggetti(S)[0]); };
  assert.equal(sotto({ n: "Amuleto del guado", tipo: "meraviglioso", t: "Un sasso levigato.", usi: { max: 3, riposo: "lungo" }, inc: [{ n: "Passo asciutto", costo: 1 }] }), "Passo asciutto · tornano all'alba");
  assert.equal(sotto("Perla del potere"), "Azione: recuperi uno slot già speso, fino al 3° livello · torna all'alba");
  assert.equal(sotto("Gemma della visione"), "Azione, con una carica: per 10 minuti, guardando attraverso la gemma, vedi il vero fino a 36 m · ne tornano 1d3 all'alba");
  assert.equal(sotto({ n: "Amuleto del guado", tipo: "meraviglioso", usi: { max: 2, riposo: "breve" } }), "riposo breve", "senza descrizione si dice almeno quando tornano");
  assert.equal(sotto("Bastone del gelo").split(" · ")[0], "Nube di nebbia, Tempesta di ghiaccio, Muro di ghiaccio, Cono di freddo", "«e altri» solo se ne resta fuori più d'uno");
  assert.equal(sotto({ n: "Amuleto del guado", tipo: "meraviglioso", t: "Si spezza e fa luce.", usi: { max: 1, riposo: "" } }), "Si spezza e fa luce · non torna");
  const lungo = sotto("Bacchetta della paralisi").split(" · ")[0]; assert.ok(lungo.length <= 121 && lungo.endsWith("…"), "una frase lunga si accorcia: tutta si legge nella sua pagina"); assert.doesNotMatch(lungo, /[,:;. ]…$/);
});

test("gli incantesimi di un oggetto si leggono anche se adesso non conta", () => {
  const S = { ...S0, inv: ["Bacchetta delle palle di fuoco"] }, v = incantesimiDellOggetto(S, S.inv[0]);
  assert.equal(v[0].n, "Palla di fuoco"); assert.equal(v[0].cariche, true); assert.ok(v[0].t.length > 20, "con il testo dell'elenco");
  assert.deepEqual(incantesimiDellOggetto(S, "Torcia"), []);
});

test("un oggetto nuovo scritto a mano entra nello zaino con la sua descrizione, quanti se ne vuole", () => {
  const { S, i } = nuovoOggetto(S0, { nome: "corno del custode", tipo: "meraviglioso", raro: "raro", sint: true, chi: "", t: "Suona da solo quando arriva un lupo.", max: 1, riposo: "lungo" }, 1);
  assert.equal(S.inv[i], "Corno del custode");
  const d = definizione(S, S.inv[i]);
  assert.equal(d.da, "mano"); assert.equal(d.sint, "sì"); assert.equal(d.usi.max, 1); assert.equal(d.t, "Suona da solo quando arriva un lupo.");
  assert.deepEqual(S0.inv, [], "la scheda di partenza non si tocca");
  const tre = nuovoOggetto(S0, { nome: "Sale benedetto", tipo: "altro", t: "" }, 3);
  assert.equal(tre.S.inv[tre.i], "Sale benedetto ×3");
  assert.equal(righeZaino(tre.S)[0].n, 3);
});

test("se c'è già un oggetto con quel nome il nuovo si aggiunge a quello, e la descrizione vale per tutti e due", () => {
  const { S, i } = nuovoOggetto({ ...S0, inv: ["Corda", "Sale ×2"] }, { nome: "sale", tipo: "altro", t: "Tiene lontani gli spiriti." }, 1);
  assert.deepEqual(S.inv, ["Corda", "Sale ×3"]); assert.equal(i, 1);
  assert.equal(definizione(S, "Sale ×3").t, "Tiene lontani gli spiriti.");
});

test("senza un nome non nasce niente", () => assert.equal(nuovoOggetto(S0, { nome: "  ", tipo: "altro" }, 1), null));

test("i PF seguono il massimo quando un oggetto lo cambia", () => {
  const bonus = { ...S0, effetti: [{ id: "e1", cosa: "pf", come: "piu", n: 5, dura: "sempre" }] };
  assert.equal(conMassimo(S0, bonus).hp, 25); assert.equal(conMassimo(bonus, { ...S0, hp: 25 }).hp, 20);
  const uguale = { ...S0, ca: 13 }; assert.equal(conMassimo(S0, uguale), uguale, "se il massimo non cambia è la scheda com'è");
});

/* ---------- le armi ---------- */
test("un'arma dello zaino diventa un attacco con i suoi numeri già scritti", () => {
  const S = { ...S0, inv: ["Spada lunga +1", "Lingua di fuoco", "Lama del sole", "Corda", "Lama strana"], oggetti: { "lama strana": { n: "Lama strana", tipo: "arma", t: "", arma: { magic: 2 } } } };
  const v = t => valoriDaOggetto(S, t);
  assert.deepEqual([v("Spada lunga +1").nome, v("Spada lunga +1").quanti, v("Spada lunga +1").facce, v("Spada lunga +1").t, v("Spada lunga +1").magic], ["Spada lunga +1", 1, 8, "Taglienti", 1]);
  assert.deepEqual([v("Lingua di fuoco").altroN, v("Lingua di fuoco").altroF, v("Lingua di fuoco").altroT], [2, 6, "Fuoco"]);
  assert.deepEqual([v("Lama del sole").t, v("Lama del sole").ab, v("Lama del sole").magic], ["Radiosi", "fin", 2]);
  assert.deepEqual([v("Lama strana").nome, v("Lama strana").magic], ["Lama strana", 2]);
  assert.equal(v("Corda"), null);
});
test("un'arma dell'elenco messa nello zaino va anche tra gli attacchi, una volta sola", () => {
  const S = { ...S0, inv: ["Stocco", "Corda"] }, N = conAttaccoDi(S, "Stocco");
  assert.deepEqual(N.weapons.map(w => [w.n, w.dice, w.ab]), [["Stocco", [1, 8], "fin"]]); assert.deepEqual(S.weapons, []);
  assert.equal(conAttaccoDi(N, "Stocco ×2"), N, "c'è già"); assert.equal(conAttaccoDi(S, "Corda"), S, "non è un'arma");
});

/* ---------- gli usi, scritti in due posti ---------- */
test("gli usi corretti tra le risorse e quelli scritti nell'oggetto sono gli stessi", () => {
  const t = "Bacchetta dei dardi incantati", k = usoDellOggetto({ ...S0, inv: [t] }, t).k, S = { ...S0, inv: [t], mano: { ris: { [k]: { max: 9, nome: "Le mie cariche" } } } };
  assert.equal(valoriOggetto(S, 0).max, 9, "il modulo parte da quelli veri");
  const N = scriviOggetto(S, 0, { ...valoriOggetto(S, 0), max: 5 }); assert.equal(usoDellOggetto(N, t).max, 5); assert.deepEqual(N.mano.ris[k], { nome: "Le mie cariche" });
  const B = conPezzo(S, 0, "eff", null, { cosa: "ca", come: "piu", n: 1 }); assert.equal(usoDellOggetto(B, t).max, 9, "aggiungere altro non li cambia");
  const solo = scriviOggetto({ ...S, mano: { ris: { [k]: { max: 9 } }, ts: { for: true } } }, 0, { ...valoriOggetto(S, 0), max: 5 }); assert.deepEqual(solo.mano, { ts: { for: true } });
});

test("cambiando nome a un oggetto lo segue anche la correzione dei suoi usi", () => {
  const t = "Bacchetta dei dardi incantati", k = usoDellOggetto({ ...S0, inv: [t] }, t).k, S = { ...S0, inv: [t], [k]: 2, mano: { ris: { [k]: { max: 9, nome: "Cariche" } } } };
  const N = rinominaOggetto(S, 0, "Stecco storto"), u = usoDellOggetto(N, N.inv[0]);
  assert.deepEqual([u.max, u.restano, N.mano.ris[u.k].nome, N.mano.ris[k]], [9, 7, "Cariche", undefined]);
});

/* ---------- gli incantesimi di un oggetto ---------- */
test("un incantesimo dato da un oggetto si legge nel modulo e si riscrive com'era", () => {
  const palla = { n: "Palla di fuoco", costo: 3, cd: 15 }, v = valoriInc(palla);
  assert.deepEqual([v.n, v.liv, v.come, v.costo, v.cd, v.colpire], ["Palla di fuoco", 3, "cariche", 3, 15, ""]); assert.ok(v.t.length > 20);
  assert.deepEqual(incDefinito(v, palla), palla);
  const dardo = { n: "Dardo caotico", liv: 1, max: 3, riposo: "lungo", k: "dardo", colpire: 5, t: "Un dardo.", att: { tipo: "attacco" } };
  assert.deepEqual(incDefinito(valoriInc(dardo), dardo), dardo, "tiene anche quello che il modulo non mostra");
  assert.deepEqual(incDefinito({ ...valoriInc({ n: "Luce" }) }, null), { n: "Luce" });
});
test("uno inventato tiene livello, tempo e testo; uno del manuale solo ciò che si è cambiato", () => {
  const v = { ...valoriInc({ n: "" }), n: " Canto delle brume ", liv: 2, tempo: "Azione bonus", t: "Sale la nebbia.", conc: true, come: "volte", max: 1, riposo: "lungo" };
  const d = incDefinito(v, null); assert.deepEqual(d, { n: "Canto delle brume", liv: 2, tempo: "Azione bonus", t: "Sale la nebbia.", conc: true, max: 1, riposo: "lungo" });
  const S = nuovoOggetto(S0, { nome: "Corno", tipo: "meraviglioso", t: "" }, 1).S, N = conPezzo(S, 0, "inc", null, d), [i] = incantesimiDellOggetto(N, N.inv[0]);
  assert.deepEqual([i.n, i.liv, i.conc, i.tempo, i.max], ["Canto delle brume", 2, true, "Azione bonus", 1]);
  assert.deepEqual(incDefinito({ ...valoriInc({ n: "Palla di fuoco" }), t: "Più grande." }, { n: "Palla di fuoco" }), { n: "Palla di fuoco", t: "Più grande." });
  assert.deepEqual(incDefinito({ ...valoriInc({ n: "Dardo caotico", liv: 1, k: "dardo", max: 3, att: { tipo: "attacco" } }), n: "Palla di fuoco" }, { n: "Dardo caotico", k: "dardo", max: 3, att: {} }).att, undefined, "cambiato incantesimo, l'attacco di prima non vale più");
});

/* i poteri che non sono incantesimi: «Fermare il lupo», non «Luce». Non hanno livello, e il testo è solo il loro */
test("un potere che non è un incantesimo non ha livello, e non prende niente dall'elenco anche se si chiama come uno", () => {
  const luce = { n: "Luce", potere: true, costo: 1, t: "Il bastone si accende." }, v = valoriInc(luce);
  assert.deepEqual([v.n, v.liv, v.t, v.tempo, v.come], ["Luce", "", "Il bastone si accende.", "Azione", "cariche"]);
  assert.deepEqual(incDefinito(v, luce), luce);
  const S = nuovoOggetto(S0, { nome: "Bastone acceso", tipo: "bastone", t: "" }, 1).S, N = conPezzo(S, 0, "inc", null, luce), [i] = incantesimiDellOggetto(N, N.inv[0]);
  assert.deepEqual([i.potere, i.liv, i.t], [true, 0, "Il bastone si accende."]); assert.equal(livelloDi(i), "Potere");
  assert.deepEqual([livelloDi({ liv: 0 }), livelloDi({ liv: 3 })], ["Trucchetto", "3° livello"]);
});
test("un incantesimo diventa un potere, e un potere un incantesimo, scegliendo il livello", () => {
  const p = incDefinito({ ...valoriInc({ n: "Fermare il lupo", liv: 1, t: "Si ferma." }), liv: "" }, null);
  assert.deepEqual(p, { n: "Fermare il lupo", potere: true, t: "Si ferma." });
  assert.deepEqual(incDefinito({ ...valoriInc(p), liv: "2" }, p), { n: "Fermare il lupo", liv: 2, t: "Si ferma." });
});

/* ---------- la pagina degli incantesimi ---------- */
test("gli incantesimi degli oggetti stanno sotto il loro oggetto, con le sue cariche e il suo posto nello zaino", () => {
  const S = { inv: ["Torce ×10", "Bacchetta dei dardi incantati", "Bastone del fuoco"], attuned: ["Bastone del fuoco"], og_x: 0 }, g = perOggetto(S);
  assert.deepEqual(g.map(x => [x.nome, x.posto, x.uso.max]), [["Bacchetta dei dardi incantati", 1, 7], ["Bastone del fuoco", 2, 10]]);
  assert.ok(g[1].lista.some(i => i.n === "Palla di fuoco")); assert.deepEqual(perOggetto({ ...S, attuned: [] }).map(x => x.nome), ["Bacchetta dei dardi incantati"], "solo gli oggetti che adesso contano");
});
test("un oggetto con incantesimi che hanno ognuno i propri usi non ha cariche sue", () => {
  const [g] = perOggetto({ inv: ["Armatura completa Cremesi"], attuned: ["Armatura completa Cremesi"], indossati: ["armatura completa cremesi"] }); assert.equal(g.uso, null); assert.equal(g.lista.length, 3);
});
test("un oggetto che si usa ma i cui incantesimi non spendono quegli usi non li mostra accanto agli incantesimi", () => {
  const S = { inv: ["Statuetta"], attuned: [], oggetti: { statuetta: { n: "Statuetta", tipo: "meraviglioso", usi: { max: 1, riposo: "lungo" }, inc: [{ n: "Cura ferite", max: 1, riposo: "lungo" }] } } }, [g] = perOggetto(S);
  assert.equal(g.lista.length, 1); assert.equal(g.uso, null);
  const [c] = perOggetto({ ...S, oggetti: { statuetta: { ...S.oggetti.statuetta, inc: [{ n: "Cura ferite", costo: 1 }] } } }); assert.equal(c.uso.max, 1);
});
test("lanciarne uno spende le sue cariche; se non bastano dice quante ne restano, o quando tornano", () => {
  const S = { inv: ["Bastone del fuoco"], attuned: ["Bastone del fuoco"] }, palla = perOggetto(S)[0].lista.find(i => i.n === "Palla di fuoco");
  assert.deepEqual(spendiCariche(S, palla), { campi: { [palla.k]: 3 }, restano: 7 }); assert.deepEqual(spendiCariche({ ...S, [palla.k]: 8 }, palla), { perche: "Servono 3 cariche, ne restano 2" });
  assert.deepEqual(spendiCariche({ ...S, [palla.k]: 9 }, palla), { perche: "Servono 3 cariche, ne resta 1" }); assert.deepEqual(spendiCariche({ ...S, [palla.k]: 10 }, palla), { perche: "Cariche finite: tornano all'alba" });
  assert.equal(spendiCariche({ x: 1 }, { k: "x", max: 1, riposo: "" }).perche, "Cariche finite"); assert.equal(spendiCariche({ x: 1 }, { k: "x", max: 1, riposo: "breve" }).perche, "Cariche finite: tornano con un riposo breve");
});
