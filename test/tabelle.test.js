/* Le tabelle della versione per computer: gli stessi numeri del telefono, divisi in colonne. Funzioni pure (js/regole/tabelle.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { datiTurno } from "../js/regole/datiTurno.js";
import { possibilita } from "../js/regole/possibilita.js";
import { nuovaRisorsa } from "../js/regole/aMano.js";
import { mio, riscrivi } from "../js/regole/magieScelte.js";
import { cerca } from "../js/regole/cerca.js";
import { conPronta } from "../js/regole/attacchi.js";
import { nelTurno, pezziCa, tabellaAttacchi, tabellaMagie, tabellaRisorse, tabellaZaino, vociScheda } from "../js/regole/tabelle.js";

const { rombosogliola, petrus, rex } = PERSONAGGI;
const di = (P, extra = {}) => normalizza(P.def, extra);
const X = (P, S) => calcola(P, S);
const crea = (classe, L, extra = {}) => { const P = { id: "x", name: "Ada", classe, stemma: "P", tags: [], kv: [], skills: [], def: { level: L, maxhp: 30, hp: 30, ca: 13, speed: "9 m",
  scores: { for: 16, des: 14, cos: 14, int: 12, sag: 15, car: 17 }, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], ...extra } };
  return componi(P, CLASSI, () => ({ tasha: true })); };

/* ---------- di che cosa è fatta la CA ---------- */
test("la CA contata dice tutti i suoi pezzi, e tornano sempre: armatura, scudo, stile, oggetti, incantesimi e correzioni a mano", () => {
  const vestito = { inv: ["Cotta di maglia", "Scudo", "Anello di protezione"], attuned: [], indossati: ["cotta di maglia", "scudo"], styles: ["Difesa"] }, pezzi = extra => pezziCa(X(rombosogliola, di(rombosogliola, { ...vestito, ...extra })));
  assert.deepEqual(pezzi({}), [["Cotta di maglia", "16"], ["Scudo", "2"], ["Stile Difesa", "1"]]);
  const fede = { id: "e1", nome: "Scudo della fede", cosa: "ca", come: "piu", n: 2, dura: "conc" }, mano = { id: "e2", nome: "Corretto a mano", cosa: "ca", come: "piu", n: -1, dura: "sempre", mano: true };
  assert.deepEqual(pezzi({ attuned: ["Anello di protezione"], effetti: [fede, mano] }).slice(3).map(p => p.join(" ")).sort(), ["Anello di protezione +1", "Corretto a mano −1", "Scudo della fede +2"]);
  assert.deepEqual(pezzi({ indossati: [], scores: { ...rombosogliola.def.scores, des: 8 } }), [["Senza armatura", "10"], ["Destrezza", "−1"]], "il meno è quello vero");
});
test("una CA scritta a mano non ha pezzi da dire", () => { assert.equal(pezziCa(X(rombosogliola, di(rombosogliola, { indossati: undefined }))), null); });

/* ---------- attacchi ---------- */
test("gli attacchi: per colpire, danni, tipo e note ognuno nella sua colonna, dal più forte", () => {
  const S = di(petrus), righe = tabellaAttacchi(X(petrus, S));
  assert.equal(righe[0].nome, "Arco lungo · freccia +1");
  assert.deepEqual(righe.find(r => r.id === "w4"), { id: "w4", nome: "Pugnale +1", magico: 0, colpire: "+8", danni: "1d4+5", anche: [], tipo: "perforanti", note: "lancio 6/18 m", distanza: false });
  assert.equal(righe.find(r => r.id === "w1").distanza, true);
});
test("accanto a un attacco le cariche del suo oggetto; se ancora non contano, che cosa manca", () => {
  const armi = [{ id: "w1", n: "Mazza del Terrore", t: "Contundenti", ab: "for", dice: [1, 6], magic: 0 }, { id: "w2", n: "Maglio", t: "Contundenti", ab: "for", dice: [2, 6], magic: 0 }];
  const cariche = extra => { const S = di(rombosogliola, { weapons: armi, inv: ["Mazza del terrore"], attuned: [], ...extra }); return tabellaAttacchi(X(rombosogliola, S), S).map(r => [r.nome, r.cariche && [r.cariche.max, r.cariche.restano, r.cariche.manca]]); };
  assert.deepEqual(cariche({ attuned: ["Mazza del terrore"] }).sort(), [["Maglio", undefined], ["Mazza del Terrore", [3, 3, ""]]]);
  assert.deepEqual(cariche({}).sort(), [["Maglio", undefined], ["Mazza del Terrore", [3, 3, "sintonia"]]], "senza sintonia non si spendono, ma si sa che ci sono");
});
test("i dadi in più di un'arma stanno accanto ai suoi danni, con il loro tipo", () => {
  const S = di(rombosogliola, { weapons: [{ id: "w1", n: "Lama ardente", t: "Taglienti", note: "", ab: "for", dice: [1, 8], magic: 0, altri: [{ n: 1, f: 6, t: "Fuoco" }] }] });
  const [r] = tabellaAttacchi(X(rombosogliola, S));
  assert.deepEqual(r.anche, ["+1d6 fuoco"]); assert.equal(r.danni, "1d8+5"); assert.equal(r.tipo, "taglienti");
});
test("chi non fa danni non ha né un numero né un tipo; con i soli dadi in più si leggono quelli, senza il segno più", () => {
  const con = w => tabellaAttacchi(X(rombosogliola, di(rombosogliola, { weapons: [{ id: "w1", n: "Rete di spago", t: "Contundenti", note: "", ab: "", dice: [0, 6], magic: 0, ...w }] })))[0];
  assert.deepEqual([con({}).danni, con({}).tipo, con({}).anche], ["", "", []]);
  const fuoco = con({ altri: [{ n: 1, f: 6, t: "Fuoco" }, { n: 1, f: 4, t: "Acido" }] });
  assert.deepEqual([fuoco.danni, fuoco.tipo, fuoco.anche], ["1d6", "fuoco", ["+1d4 acido"]]);
});

/* ---------- risorse ---------- */
test("le risorse: quante ne restano, quando tornano e che cosa fanno, senza ripetere il riposo nel testo", () => {
  const S = di(rombosogliola, { re: 1 }), righe = tabellaRisorse(rombosogliola, S, X(rombosogliola, S));
  assert.deepEqual(righe.find(r => r.k === "re"), { k: "re", nome: "Recuperare energie", testo: "Azione bonus: 1d10 + 6 PF", max: 1, restano: 0, torna: "riposo breve", numeri: false });
  assert.equal(righe.find(r => r.k === "dv").torna, "metà col riposo lungo");
});
test("una risorsa che non torna da sola lo dice, e tanti punti si contano a numeri", () => {
  const S = nuovaRisorsa(di(rombosogliola), { nome: "Favori della strega", testo: "", max: 3, riposo: "" }), N = nuovaRisorsa(S, { nome: "Punti destino", testo: "Uno per tiro", max: 20, riposo: "lungo" });
  const righe = tabellaRisorse(rombosogliola, N, X(rombosogliola, N));
  assert.equal(righe.find(r => r.nome === "Favori della strega").torna, "");
  assert.equal(righe.find(r => r.nome === "Punti destino").numeri, true);
  assert.equal(righe.find(r => r.nome === "Punti destino").torna, "riposo lungo");
});
test("le mani del paladino si contano a punti, e il riposo scritto in coda al testo non si legge due volte", () => {
  const S = di(rex), r = tabellaRisorse(rex, S, X(rex, S)).find(x => /mani/i.test(x.nome));
  assert.equal(r.numeri, true); assert.doesNotMatch(r.testo, /riposo/i); assert.equal(r.torna, "riposo lungo");
});

test("le cariche di un oggetto tornano all'alba, e accanto si legge che cosa ci si fa", () => {
  const inv = ["Anello dell'ariete", "Bastone del potere", "Bastone del colpire", "Amuleto del guado"];
  const S = di(rombosogliola, { inv, attuned: inv, oggetti: { "amuleto del guado": { n: "Amuleto del guado", tipo: "meraviglioso", t: "Un sasso levigato dal fiume.", usi: { max: 3, riposo: "breve" }, inc: [{ n: "Passo asciutto", costo: 1 }] } } });
  const righe = tabellaRisorse(rombosogliola, S, X(rombosogliola, S)), di2 = n => { const r = righe.find(x => x.nome === n); return [r.torna, r.testo]; };
  assert.deepEqual(di2("Anello dell'ariete"), ["1d3 all'alba", "Azione: da 1 a 3 cariche per colpire una creatura che vedi entro 18 m, con +7"]);
  assert.deepEqual(di2("Bastone del potere"), ["2d8 + 4 all'alba", "Dardo incantato, Raggio di affaticamento, Levitazione e altri 6"]);
  assert.equal(di2("Bastone del colpire")[0], "1d6 + 4 all'alba"); assert.match(di2("Bastone del colpire")[1], /caric/, "la frase che parla delle cariche, non quella sull'arma");
  assert.deepEqual(di2("Amuleto del guado"), ["riposo breve", "Passo asciutto"]);
});

/* ---------- incantesimi ---------- */
test("gli incantesimi: una classe per riga in cima, poi i livelli con i loro slot", () => {
  const S = di(petrus, { slot1: 1 }), t = tabellaMagie(petrus, S, X(petrus, S));
  assert.deepEqual(t.classi.map(c => c.nome), ["Ranger", "Druido"]);
  assert.equal(t.classi[0].colpire, "+5"); assert.equal(t.classi[0].cd, 13);
  const conti = c => c.conti.map(x => [x.parte, x.che, x.limite]);
  assert.deepEqual(conti(t.classi[0]), [["incantesimi", "conosciuti", 4]]); assert.deepEqual(conti(t.classi[1]), [["trucchetti", "trucchetti", 2], ["incantesimi", "preparati", 3]]);
  assert.deepEqual(t.livelli.map(l => l.liv), [0, 1, 2]);
  const uno = t.livelli.find(l => l.liv === 1);
  assert.equal(uno.titolo, "1° livello"); assert.equal(uno.slot.restano, uno.slot.max - 1); assert.equal(uno.slot.k, "slot1");
  assert.equal(t.livelli[0].titolo, "Trucchetti"); assert.equal(t.livelli[0].slot, null);
});
test("un incantesimo: come si lancia, se vuole concentrazione, di che classe è e che cosa si può fare", () => {
  const S = di(petrus), v = tabellaMagie(petrus, S, X(petrus, S)).livelli.flatMap(l => l.voci), m = v.find(i => i.nome === "Marchio del cacciatore");
  assert.equal(m.apri, "inc:ranger:Marchio del cacciatore"); assert.equal(m.tempo, "Azione bonus"); assert.equal(m.conc, true); assert.equal(m.rituale, false);
  assert.equal(m.classe, "Ranger"); assert.equal(m.fa, "lancia"); assert.equal(m.liv, 1);
  assert.doesNotMatch(m.testo, /^azione bonus/i, "il tempo di lancio è già nella sua colonna");
  assert.equal(v.find(i => i.liv === 0 && !i.conc).fa, "", "un trucchetto senza concentrazione non segna niente");
});
test("con una classe sola il nome della classe non si ripete a ogni riga; la concentrazione in corso si vede", () => {
  const S = di(rex, { conc: "Marchio del cacciatore" }), t = tabellaMagie(rex, S, X(rex, S)), v = t.livelli.flatMap(l => l.voci);
  assert.ok(v.every(i => i.classe === "")); assert.equal(v.find(i => i.nome === "Marchio del cacciatore").fa, "attivo");
});
test("quando mancano incantesimi da scegliere la classe lo dice", () => {
  const P = crea("chierico", 3), S = normalizza(P.def, {}), t = tabellaMagie(P, S, X(P, S));
  assert.equal(t.classi[0].manca, true);
  assert.deepEqual(t.classi[0].conti.map(c => [c.parte, c.n, c.mancano === c.limite]), [["trucchetti", 0, true], ["incantesimi", 0, true]], "quanti ne ha e quanti ne mancano, uno per uno");
  const vuoto = t.livelli.find(l => l.liv === 2); assert.deepEqual(vuoto.voci.filter(v => !v.pronto), []);
});
test("quelli di un oggetto stanno sotto il suo nome, con le cariche; quelli di un dono in un gruppo loro", () => {
  const S = riscrivi(di(rombosogliola), null, { n: "Volare", liv: 3, t: "Voli.", conc: true, extra: true, max: 1, riposo: "lungo" }), t = tabellaMagie(rombosogliola, S, X(rombosogliola, S));
  assert.equal(t.classi.length, 0); assert.ok(t.oggetti.length >= 1);
  const g = t.oggetti[0]; assert.match(g.apri, /^ogg:\d+$/); assert.ok(g.voci.every(v => /^oin:\d+\.\d+$/.test(v.apri)));
  assert.deepEqual(t.doni.map(d => [d.nome, d.apri, d.usi && d.usi.max]), [["Volare", "inc::Volare", 1]]);
});
test("chi non lancia niente ha una tabella vuota", () => {
  const P = crea("barbaro", 3), S = normalizza(P.def, {}), t = tabellaMagie(P, S, X(P, S));
  assert.deepEqual([t.classi, t.livelli, t.oggetti, t.doni], [[], [], [], []]);
  assert.equal(t.vuota, true);
});
test("un incantesimo riscritto a mano resta nella sua riga con il testo nuovo", () => {
  const S = mio(di(petrus), { n: "Cura ferite", liv: 1, t: "Cura come dice il master." }), v = tabellaMagie(petrus, S, X(petrus, S)).livelli.flatMap(l => l.voci).filter(i => i.nome === "Cura ferite");
  assert.equal(v.length <= 1, true); if (v.length) assert.equal(v[0].testo, "Cura come dice il master.");
});

/* ---------- zaino ---------- */
test("lo zaino: ogni oggetto con ciò che si può fare senza aprirlo", () => {
  const S = di(rombosogliola), t = tabellaZaino(S), righe = t.gruppi.flatMap(g => g.righe);
  assert.equal(righe.length, S.inv.length);
  const scudo = righe.find(r => r.nome === "Scudo"); assert.equal(scudo.indossa, true); assert.equal(scudo.apri, `ogg:${S.inv.indexOf("Scudo")}`);
  const torce = righe.find(r => r.nome === "Torce"); assert.equal(torce.n, 10); assert.equal(torce.indossa, false);
  assert.ok(t.gruppi.every(g => g.righe.length > 0), "nessun gruppo vuoto");
});
test("i titoli dello zaino vanno bene per chi lo porta e per il master che lo guarda", () => {
  const titoli = extra => tabellaZaino(di(rombosogliola, { attuned: [], indossati: [], addosso: [], ...extra })).gruppi.map(g => g.titolo);
  assert.deepEqual(titoli({ inv: ["Corda"] }), ["Nello zaino"]);
  assert.deepEqual(titoli({ inv: ["Corda", "Scudo"], indossati: ["scudo"] }), ["Addosso e in sintonia", "Nello zaino"]);
});
test("lo zaino vuoto non ha gruppi; la sintonia si può dare solo a chi la richiede o ce l'ha già", () => {
  assert.deepEqual(tabellaZaino(di(rombosogliola, { inv: [], attuned: [] })).gruppi, []);
  const S = di(rombosogliola, { inv: ["Scudo", "Corda"], attuned: ["Corda"] }), r = tabellaZaino(S).gruppi.flatMap(g => g.righe);
  assert.equal(r.find(x => x.nome === "Corda").puoSintonia, true); assert.equal(r.find(x => x.nome === "Scudo").puoSintonia, false);
});

/* ---------- nel tuo turno ---------- */
const turno = (P, S) => possibilita(datiTurno(P, S, {}), { chiave: "x:1:0", reazione: true, vivi: [], pozioniBonus: false });
test("che cosa puoi fare nel tuo turno, diviso per ciò che costa; ogni voce porta alla sua pagina", () => {
  const S = di(petrus), g = nelTurno(petrus, S, X(petrus, S), turno(petrus, S)), nomi = k => g.find(x => x.k === k).voci.map(v => v.nome);
  assert.deepEqual(g.map(x => x.k), ["azione", "bonus", "reazione", "colpisci"]);
  assert.ok(nomi("bonus").includes("Marchio del cacciatore")); assert.ok(nomi("azione").includes("Guida")); assert.ok(nomi("colpisci").includes("Uccisore di colossi"));
  const v = (k, n) => g.find(x => x.k === k).voci.find(x => x.nome === n);
  assert.equal(v("bonus", "Marchio del cacciatore").apri, "inc:ranger:Marchio del cacciatore");
  assert.match(v("colpisci", "Uccisore di colossi").apri, /^priv:\d+\.\d+$/);
  assert.equal(v("azione", "Scatto").apri, "", "un'azione di tutti non ha una pagina: basta il suo testo");
  assert.equal(v("azione", "Scatto").comune, true); assert.ok(v("azione", "Scatto").testo.length > 10);
});
test("le azioni di tutti stanno in fondo al loro gruppo, e i gruppi vuoti non ci sono", () => {
  const S = di(rombosogliola), g = nelTurno(rombosogliola, S, X(rombosogliola, S), turno(rombosogliola, S));
  assert.ok(!g.some(x => x.k === "colpisci" || x.k === "sempre"));
  for (const x of g) { const c = x.voci.map(v => !!v.comune); assert.deepEqual(c, [...c].sort((a, b) => a - b), x.k); }
  assert.equal(g.find(x => x.k === "bonus").voci[0].apri, "ris:re");
});

/* ---------- la ricerca ---------- */
test("la ricerca legge la scheda dai dati: numeri, attacchi, risorse, incantesimi, privilegi, oggetti, monete", () => {
  const S = di(petrus, { coins: { mo: 12 } }), v = vociScheda(petrus, S, X(petrus, S)), uno = n => cerca(v, n)[0];
  assert.deepEqual([uno("furtiv").apri, uno("furtiv").tipo, uno("furtiv").valore], ["num:ab:Furtività", "Abilità", "+7"]);
  assert.equal(uno("destrezza").apri, "num:des"); assert.match(uno("destrezza").sotto, /punteggio \d+ · tiro salvezza \+7/);
  assert.equal(uno("arco lungo").tipo, "Attacco"); assert.equal(uno("marchio").apri, "inc:ranger:Marchio del cacciatore");
  assert.equal(uno("focus").tipo, "Inventario"); assert.equal(uno("oro").valore, "12"); assert.equal(uno("classe armatura").apri, "num:ca");
  assert.ok(v.every(x => x.nome && x.tipo && (x.apri || x.sez)), "ogni voce porta da qualche parte");
});
test("un'arma riposta si trova lo stesso, una volta sola: dal suo oggetto, o dal suo attacco se l'oggetto non c'è", () => {
  const S = conPronta(di(rombosogliola), "Balestra leggera", false), v = cerca(vociScheda(rombosogliola, S, X(rombosogliola, S)), "balestra");
  assert.deepEqual(v.filter(x => /^(atk|ogg):/.test(x.apri)).map(x => [x.nome, x.tipo, x.apri.slice(0, 4)]), [["Balestra leggera", "Inventario", "atk:"]]);
  const T = conPronta(S, "Ascia d'argento", false), a = cerca(vociScheda(rombosogliola, T, X(rombosogliola, T)), "ascia d'argento").filter(x => /^(atk|ogg):/.test(x.apri)); assert.deepEqual(a.map(x => x.apri.slice(0, 4)), ["ogg:"]);
});
test("le note si trovano da ciò che c'è scritto; ancora vuote, si trovano per nome e portano dove si scrivono", () => {
  const S = di(rombosogliola, { notes: "La strega vive nel mulino" }), v = vociScheda(rombosogliola, S, X(rombosogliola, S));
  assert.equal(cerca(v, "mulino")[0].nome, "Note di sessione"); assert.equal(cerca(v, "mulino")[0].sez, "note");
  const vuote = cerca(vociScheda(rombosogliola, di(rombosogliola, { notes: " " }), X(rombosogliola, S)), "note")[0];
  assert.equal(vuote.nome, "Note di sessione"); assert.equal(vuote.sez, "note"); assert.equal(vuote.sotto, "ancora vuote"); assert.ok(!vuote.testo);
});
