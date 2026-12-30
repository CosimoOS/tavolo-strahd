/* Tutto quello che la scheda sa da sola si può correggere a mano, e riportare com'era. S.mano tiene solo le differenze. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, clone, normalizza } from "../js/regole/base.js";
import { conMano, manoDi, conCompetenza, conTs, conResistenza, nuovaRisorsa, cambiaRisorsa, togliRisorsa, conSlot, cambiaPrivilegio, nuovoPrivilegio, nascosti, conLimite, sottoRisorsa } from "../js/regole/aMano.js";
import { conClassi } from "../js/regole/classiAMano.js";
import { cambiaAsi, etichettaAsi } from "../js/regole/aumenti.js";
import { cambiaSintonia, maxSintonia } from "../js/regole/zaino.js";
import { datiTurno } from "../js/regole/datiTurno.js";

const { rombosogliola, petrus, rex } = PERSONAGGI;
const di = (P, extra = {}) => normalizza(P.def, extra);
const X = (P, S) => calcola(P, S);
const gelo = o => { Object.values(o).forEach(v => v && typeof v === "object" && gelo(v)); return Object.freeze(o); };
const crea = (classe, L, extra = {}) => { const P = { id: "x", name: "X", classe, stemma: "P", tags: [], kv: [], skills: [], def: { level: L, maxhp: 30, hp: 30, ca: 13, speed: "9 m",
  scores: { for: 16, des: 14, cos: 14, int: 12, sag: 15, car: 17 }, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], ...extra } };
  return componi(P, CLASSI, () => ({ tasha: true })); };

test("una correzione si segna, si legge e si riporta com'era senza lasciare tracce", () => {
  const S = gelo(di(rombosogliola)), N = conMano(S, "ts", "sag", true);
  assert.deepEqual(N.mano, { ts: { sag: true } }); assert.equal(manoDi(N, "ts", "sag"), true); assert.equal(S.mano, undefined);
  assert.deepEqual(conMano(N, "ts", "sag", null).mano, {});
  assert.deepEqual(conMano(conMano(N, "ts", "car", false), "ts", "sag", null).mano, { ts: { car: false } });
});

/* ---------- competenze ---------- */
test("il grado di un'abilità: si segna solo se è diverso da quello che la scheda sa da sola", () => {
  const S = gelo(di(rombosogliola)), grado = (S, n) => X(rombosogliola, S).skills.find(s => s.n === n).grado;
  const N = conCompetenza(rombosogliola, S, "Furtività", 1);
  assert.equal(grado(N, "Furtività"), 1);
  assert.equal(grado(conCompetenza(rombosogliola, N, "Furtività", 2), "Furtività"), 2);
  assert.deepEqual(conCompetenza(rombosogliola, N, "Furtività", 0).mano, {}, "tornata com'era: non resta niente di scritto");
  const T = conCompetenza(rombosogliola, S, "Atletica", 0);
  assert.equal(grado(T, "Atletica"), 0, "anche una data dal personaggio si toglie");
  assert.deepEqual(conCompetenza(rombosogliola, T, "Atletica", 1).mano, {});
});

test("la competenza in un tiro salvezza, allo stesso modo", () => {
  const S = gelo(di(rombosogliola)), N = conTs(rombosogliola, S, "sag", true);
  assert.equal(X(rombosogliola, N).tsComp.sag, true);
  assert.deepEqual(conTs(rombosogliola, N, "sag", false).mano, {});
  assert.deepEqual(conTs(rombosogliola, S, "for", false).mano, { ts: { for: false } });
});

/* ---------- risorse con usi ---------- */
const ris = (P, S, k) => P.contate(S.level, X(P, S), S).find(r => r.k === k);
test("le risorse stanno tutte in un elenco solo, anche quelle del guerriero e i dadi vita", () => {
  const S = di(rombosogliola, { level: 9 }), k = rombosogliola.contate(9, X(rombosogliola, S), S).map(r => r.k);
  ["re", "ai", "ind", "dv"].forEach(x => assert.ok(k.includes(x), x));
  assert.equal(ris(rombosogliola, S, "ai").max, rombosogliola.surges(9)); assert.equal(ris(rombosogliola, S, "dv").max, 9);
  assert.ok(!k.some(x => /^slot/.test(x)), "gli slot stanno con gli incantesimi");
  assert.ok(!petrus.contate(6, X(petrus, petrus.def), petrus.def).some(r => ["re", "ai", "ind"].includes(r.k)), "chi non le ha non le vede");
  rombosogliola.contate(9, X(rombosogliola, S), S).forEach(r => assert.ok(r.nome && r.testo && r.max > 0 && "riposo" in r, JSON.stringify(r)));
});

test("si aggiunge una risorsa con i suoi usi, e torna con il riposo che si è detto", () => {
  const S = gelo(di(rombosogliola)), N = nuovaRisorsa(S, { nome: " Dono del Lupo ", testo: "Ululato", max: "3", riposo: "lungo" });
  const r = ris(rombosogliola, N, "mia1");
  assert.deepEqual([r.nome, r.testo, r.max, r.riposo, r.mia], ["Dono del Lupo", "Ululato", 3, "lungo", true]);
  const M = nuovaRisorsa(N, { nome: "Altra", max: 1, riposo: "breve" }); assert.equal(M.risorseMie[1].k, "mia2");
  const torna = quando => rombosogliola.tornaCon(quando, 6, X(rombosogliola, M), M);
  assert.ok(torna("lungo").includes("mia1") && torna("lungo").includes("mia2") && torna("breve").includes("mia2") && !torna("breve").includes("mia1"));
  assert.ok(datiTurno(rombosogliola, M).risorse.some(x => x.nome === "Dono del Lupo" && x.restano === 3), "la vede anche «Tocca a te»");
  assert.equal(ris(rombosogliola, nuovaRisorsa(S, { nome: "Mai", max: 1, riposo: "" }), "mia1").riposo, "");
  assert.equal(nuovaRisorsa(S, { nome: "  ", max: 2 }), null, "senza nome no");
});

test("le risorse che ci sono già si correggono: usi, nome, riposo; e si riportano com'erano", () => {
  const S = gelo(di(rombosogliola)), N = cambiaRisorsa(rombosogliola, S, "ai", { max: 2, riposo: "lungo" }), r = ris(rombosogliola, N, "ai");
  assert.deepEqual([r.max, r.riposo, r.nome, r.cambiata], [2, "lungo", "Azione impetuosa", true]);
  assert.equal(datiTurno(rombosogliola, N).impetuose.max, 2);
  assert.ok(!rombosogliola.tornaCon("breve", 6, X(rombosogliola, N), N).includes("ai") && rombosogliola.tornaCon("lungo", 6, X(rombosogliola, N), N).includes("ai"));
  assert.deepEqual(cambiaRisorsa(rombosogliola, N, "ai", null).mano, {});
  assert.deepEqual(cambiaRisorsa(rombosogliola, S, "ai", { max: 1, nome: "Azione impetuosa" }).mano, {}, "scritto uguale a prima: niente da segnare");
  /* una scritta da me si cambia al suo posto */
  const M = cambiaRisorsa(rombosogliola, nuovaRisorsa(S, { nome: "Dono", max: 3, riposo: "lungo" }), "mia1", { max: 5 });
  assert.equal(ris(rombosogliola, M, "mia1").max, 5); assert.equal(M.mano, undefined);
});

test("una risorsa si toglie: quella della classe si nasconde e si può rimettere, la mia sparisce", () => {
  const S = gelo(di(rombosogliola)), N = togliRisorsa(S, "re");
  assert.equal(ris(rombosogliola, N, "re"), undefined);
  assert.ok(!datiTurno(rombosogliola, N).bonus.some(b => b.uso === "re"));
  assert.deepEqual(nascosti(rombosogliola, N, X(rombosogliola, N)).map(v => [v.tipo, v.chiave, v.nome]), [["ris", "re", "Recuperare energie"]]);
  assert.ok(ris(rombosogliola, conMano(N, "ris", "re", null), "re"));
  assert.deepEqual(togliRisorsa(nuovaRisorsa(S, { nome: "Dono", max: 3 }), "mia1").risorseMie, []);
});

test("gli slot si correggono come il resto, anche di un livello che la classe non dà", () => {
  const slot = S => petrus.risorse(6, X(petrus, S), S).filter(r => /^slot/.test(r.k)).map(r => [r.k, r.max]);
  const S = gelo(di(petrus)); assert.deepEqual(slot(S), [["slot1", 4], ["slot2", 2]]);
  const N = cambiaRisorsa(petrus, cambiaRisorsa(petrus, S, "slot2", { max: 3 }), "slot3", { max: 1 });
  assert.deepEqual(slot(N), [["slot1", 4], ["slot2", 3], ["slot3", 1]]);
  assert.equal(datiTurno(petrus, N).slot.length, 3);
  const G = cambiaRisorsa(rombosogliola, di(rombosogliola), "slot1", { max: 2 });
  assert.deepEqual(rombosogliola.risorse(6, X(rombosogliola, G), G).filter(r => /^slot/.test(r.k)).map(r => [r.k, r.max]), [["slot1", 2]], "anche chi non lancia incantesimi");
});

/* ---------- privilegi ---------- */
const priv = (P, S) => P.gruppiPrivilegi(null, X(P, S), S).flatMap(g => g.voci);
test("un privilegio della classe si riscrive, si nasconde e si riporta com'era", () => {
  const S = gelo(di(rombosogliola)), v = priv(rombosogliola, S).find(x => /Recuperare energie/.test(x[0])), k = v[2].chiave;
  const N = cambiaPrivilegio(S, v[2], { n: "Recuperare energie", t: "Come dice il master: 2d10." });
  assert.equal(priv(rombosogliola, N).find(x => x[2].chiave === k)[1], "Come dice il master: 2d10.");
  assert.equal(priv(rombosogliola, N).find(x => x[2].chiave === k)[2].cambiata, true);
  assert.ok(rombosogliola.feats(6, X(rombosogliola, N), N).some(f => /2d10/.test(f[1])), "lo leggono anche la ricerca e il turno");
  const T = cambiaPrivilegio(S, v[2], null);
  assert.ok(!priv(rombosogliola, T).some(x => x[2].chiave === k));
  assert.deepEqual(nascosti(rombosogliola, T, X(rombosogliola, T)).map(x => [x.tipo, x.chiave]), [["priv", k]]);
  assert.deepEqual(conMano(T, "priv", k, null).mano, {});
});

test("un privilegio scritto da me si cambia e si toglie davvero", () => {
  const S = gelo(di(rombosogliola, { privilegi: [["Uno", "primo"], ["Due", "secondo"]] })), v = priv(rombosogliola, S).find(x => x[0] === "Due");
  assert.deepEqual(cambiaPrivilegio(S, v[2], { n: "Due!", t: "nuovo" }).privilegi, [["Uno", "primo"], ["Due!", "nuovo"]]);
  assert.deepEqual(cambiaPrivilegio(S, v[2], null).privilegi, [["Uno", "primo"]]);
  assert.deepEqual(cambiaPrivilegio(S, null, { n: "Tre", t: "terzo" }).privilegi.at(-1), ["Tre", "terzo"], "senza una voce: è nuovo");
});

test("lo stesso privilegio di due classi diverse si corregge una alla volta", () => {
  const C = crea("guerriero", 10, { livelli: { guerriero: 5, ranger: 5 } }), S = C.def, extra = priv(C, S).filter(v => v[0] === "Attacco extra");
  assert.equal(extra.length, 2); assert.notEqual(extra[0][2].chiave, extra[1][2].chiave);
  assert.equal(priv(C, cambiaPrivilegio(S, extra[0][2], null)).filter(v => v[0] === "Attacco extra").length, 1);
});

/* ---------- incantesimi ---------- */
test("quanti incantesimi si possono avere si decide a mano; uno sempre pronto si nasconde o si riscrive", () => {
  const S = gelo(di(petrus)), m = S => petrus.magie(6, X(petrus, S), S);
  const N = conLimite(S, "conosciuti", 7); assert.equal(m(N)[0].limite, 7); assert.equal(m(N)[0].limiteDaSolo, 4);
  assert.deepEqual(conLimite(N, "conosciuti", null).mano, {});
  const C = crea("chierico", 5, { sottoclassi: { chierico: "vita" } }), f = S => C.magie(5, calcola(C, S), S)[0].fissi, primo = f(C.def)[0].n;
  assert.ok(!f(conMano(C.def, "inc", primo, { via: true })).some(i => i.n === primo));
  assert.deepEqual(nascosti(C, conMano(C.def, "inc", primo, { via: true }), calcola(C, C.def)).map(v => v.nome), [primo]);
  const mio = { ...C.def, incantesimiMiei: [{ n: primo, liv: 1, t: "riscritto" }] };
  assert.equal(f(mio).find(i => i.n === primo).t, "riscritto");
});

/* ---------- sintonia ---------- */
test("il numero di oggetti in sintonia si decide a mano (l'Artefice arriva a sei)", () => {
  assert.equal(maxSintonia({}), 3); assert.equal(maxSintonia({ mano: { sintonia: { max: 4 } } }), 4);
  assert.equal(cambiaSintonia(["a", "b", "c"], "d").esito, "piena");
  assert.equal(cambiaSintonia(["a", "b", "c"], "d", 4).esito, "messa");
});

/* ---------- talenti e aumenti dei punteggi ---------- */
test("un talento si aggiunge a mano: conta come preso salendo", () => {
  const S = gelo(di(rombosogliola)), N = cambiaAsi(S, null, { feat: "robusto" });
  assert.equal(N.maxhp, S.maxhp + 2 * 6); assert.equal(N.hp, S.hp + 12); assert.equal(N.asi[0].mano, true); assert.equal(N.asi[0].level, 6);
  const T = cambiaAsi(N, 0, null); assert.equal(T.maxhp, S.maxhp); assert.deepEqual(T.asi, []);
});

test("un aumento dei punteggi si aggiunge, si cambia e si toglie; il tetto di 20 non fa perdere punti", () => {
  const S = gelo(di(rombosogliola, { scores: { for: 19, des: 14, cos: 14, int: 11, sag: 10, car: 14 } }));
  const N = cambiaAsi(S, null, { abil: ["for"], step: 2 }); assert.equal(N.scores.for, 20, "non passa il 20");
  assert.equal(cambiaAsi(N, 0, null).scores.for, 19, "e tornando indietro è come prima");
  const T = cambiaAsi(N, 0, { abil: ["des", "sag"], step: 1 });
  assert.deepEqual([T.scores.for, T.scores.des, T.scores.sag], [19, 15, 11]); assert.equal(T.asi.length, 1);
});

test("se cambia la Costituzione i PF massimi la seguono, per tutti i livelli", () => {
  const S = gelo(di(rombosogliola)), N = cambiaAsi(S, null, { abil: ["cos"], step: 2 });
  assert.equal(N.maxhp, S.maxhp + 6); assert.equal(cambiaAsi(N, 0, null).maxhp, S.maxhp);
});

test("un talento con +1 a una caratteristica, e uno inventato dal master", () => {
  const S = gelo(di(rombosogliola)), N = cambiaAsi(S, null, { feat: "resiliente", scelta: "sag" });
  assert.equal(N.scores.sag, 11); assert.equal(X(rombosogliola, N).tsComp.sag, true);
  assert.equal(cambiaAsi(N, 0, { feat: "mobile" }).scores.sag, 10);
  const M = cambiaAsi(S, null, { feat: "Occhio del corvo", testo: "Vedi attraverso i corvi." });
  assert.deepEqual(rombosogliola.gruppiPrivilegi(6, X(rombosogliola, M), M).find(g => g.id === "talento").voci.map(v => v.slice(0, 2)), [["Occhio del corvo", "Vedi attraverso i corvi."]]);
});

test("i talenti e gli aumenti stanno tra «Le tue scelte», ognuno con il suo nome", () => {
  assert.equal(etichettaAsi({ abil: ["for"], step: 2 }), "Forza +2");
  assert.equal(etichettaAsi({ abil: ["for", "cos"], step: 1 }), "Forza +1 e Costituzione +1");
  assert.equal(etichettaAsi({ feat: "resiliente", scelta: "sag" }), "Resiliente (Saggezza)");
  const S = di(rombosogliola, { asi: [{ level: 4, feat: "robusto" }, { level: 6, abil: ["for"], step: 2, mano: true }] });
  const righe = rombosogliola.percorso(S).filter(r => r.def.tipo === "asi");
  assert.deepEqual(righe.map(r => [r.etichetta, r.livello, !!r.mano, r.indice]), [["Robusto", 4, false, 0], ["Forza +2", 6, true, 1]]);
  assert.ok(!rombosogliola.percorso(di(rombosogliola)).some(r => r.def.tipo === "asi"), "chi non ne ha segnati non ha niente «da fare»");
});

/* ---------- classi e livelli ---------- */
test("le classi e i livelli si cambiano a mano", () => {
  const S = gelo(di(rombosogliola)), N = conClassi(rombosogliola, S, [{ id: "guerriero", lv: 6 }, { id: "paladino", lv: 1 }]);
  assert.equal(N.level, 7); assert.deepEqual(N.livelli, { guerriero: 6, paladino: 1 });
  assert.equal(N.maxhp, S.maxhp + 6 + 2, "la media del d10 più la Costituzione");
  assert.equal(conClassi(rombosogliola, S, [{ id: "guerriero", lv: 6 }, { id: "paladino", lv: 1 }], { pf: false }).maxhp, S.maxhp);
  X(rombosogliola, N); assert.equal(rombosogliola.classe, "Guerriero 6 · Paladino 1");
  const G = conClassi(rombosogliola, N, [{ id: "guerriero", lv: 6 }]); assert.equal(G.livelli, null); assert.equal(G.level, 6); assert.equal(G.maxhp, S.maxhp);
});

test("la classe di partenza si può cambiare del tutto: dado vita, tiri salvezza e privilegi sono della nuova", () => {
  const S = gelo(di(rombosogliola)), N = conClassi(rombosogliola, S, [{ id: "barbaro", lv: 6 }]), x = X(rombosogliola, N);
  assert.equal(rombosogliola.classe, "Barbaro"); assert.equal(rombosogliola.hitDie, 12); assert.deepEqual(rombosogliola.saves, CLASSI.barbaro.ts);
  assert.equal(x.L, 6); assert.ok(!priv(rombosogliola, N).some(v => /Recuperare energie/.test(v[0]))); assert.ok(priv(rombosogliola, N).some(v => v[0] === "Ira"));
  assert.deepEqual(N.livelli, { barbaro: 6 });
  X(rombosogliola, S); assert.equal(rombosogliola.classe, "Guerriero", "e la scheda di prima resta com'era");
});

test("scendendo di livello a mano lo storico non riporta a livelli più alti, e una classe tolta si porta via la sottoclasse", () => {
  const S = di(petrus, { level: 8, livelli: { ranger: 5, druido: 3 }, sottoclassi: { druido: "terra" }, history: [{ level: 6 }, { level: 7 }] });
  const N = conClassi(petrus, S, [{ id: "ranger", lv: 5 }, { id: "druido", lv: 2 }]);
  assert.deepEqual(N.history.map(h => h.level), [6]);
  const T = conClassi(petrus, S, [{ id: "ranger", lv: 5 }]);
  assert.deepEqual(T.sottoclassi, null); assert.equal(T.level, 5); assert.deepEqual(T.livelli, { ranger: 5 });
  assert.equal(conClassi(petrus, S, []), null, "almeno una classe"); assert.equal(conClassi(petrus, S, [{ id: "ranger", lv: 21 }]), null, "mai oltre il 20");
});

test("un personaggio appena creato, ancora da completare, resta com'era", () => {
  const S = { ...clone(rex.def), level: 0 }; calcola(rex, { ...S, level: 1 });
  assert.ok(rex.hitDie > 0);
});

/* ---------- gli slot, tutti insieme ---------- */
test("gli slot si scrivono livello per livello: resta solo ciò che è diverso da quello della classe", () => {
  const C = crea("paladino", 5), S = gelo(clone(C.def)), max = N => Object.fromEntries(C.risorse(N.level, X(C, N), N).filter(r => /^slot/.test(r.k)).map(r => [r.k, r.max]));
  assert.deepEqual(max(S), { slot1: 4, slot2: 2 });
  assert.deepEqual(conSlot(C, S, { 1: 4, 2: 2, 3: 0 }).mano, {}, "uguali a quelli della classe: niente da ricordare");
  const N = conSlot(C, S, { 1: 5, 2: 0, 3: 1 });
  assert.deepEqual(max(N), { slot1: 5, slot3: 1 });
  assert.deepEqual(conSlot(C, N, { 1: 4, 2: 2, 3: 0 }).mano, {}, "e si torna com'era");
  assert.equal(conSlot(C, { ...S, slot1: 4 }, { 1: 2 }).slot1, 2, "quelli spesi non superano quelli che si hanno");
});

/* ---------- resistenze ---------- */
test("una resistenza si accende e si spegne da qualunque parte venga", () => {
  const C = crea("barbaro", 3), S = gelo({ ...clone(C.def), res: ["Fuoco"] }), res = N => X(C, N).res;
  assert.deepEqual(res(conResistenza(C, S, "Fuoco", false)), []);
  assert.deepEqual(res(conResistenza(C, S, "Freddo", true)), ["Fuoco", "Freddo"]);
  /* una che arriva da un effetto: per toglierla si segna che non c'è più, e riaccendendola torna senza lasciare niente in giro */
  const conEff = gelo({ ...S, effetti: [{ id: "e1", nome: "Anello", cosa: "res", come: "piu", testo: "Veleno", dura: "sempre" }] });
  const via = conResistenza(C, conEff, "Veleno", false); assert.deepEqual(res(via), ["Fuoco"]);
  const torna = conResistenza(C, via, "Veleno", true);
  assert.deepEqual(res(torna), ["Fuoco", "Veleno"]); assert.deepEqual(torna.res, ["Fuoco"]); assert.equal(torna.effetti.length, 1);
  assert.deepEqual(res(conResistenza(C, S, "Fuoco", true)), ["Fuoco"], "già accesa: non si raddoppia");
});

/* ---------- un privilegio nuovo con i suoi usi e il suo bonus ---------- */
test("un privilegio scritto a mano può portare i suoi usi e un numero che cambia", () => {
  const C = crea("paladino", 5), S = gelo(clone(C.def));
  const N = nuovoPrivilegio(S, { n: "Dono del Lupo", t: "Ululato", max: 2, riposo: "breve", cosa: "ini", quanto: 2 });
  assert.deepEqual(N.privilegi, [["Dono del Lupo", "Ululato"]]);
  assert.deepEqual(ris(C, N, "mia1"), { k: "mia1", nome: "Dono del Lupo", testo: "", max: 2, riposo: "breve", mia: true });
  assert.equal(X(C, N).ini, X(C, S).ini + 2); assert.equal(N.effetti[0].nome, "Dono del Lupo");
  const solo = nuovoPrivilegio(S, { n: "Tratto", t: "Vede al buio" });
  assert.deepEqual([solo.privilegi.length, solo.risorseMie, solo.effetti], [1, undefined, undefined]);
  assert.equal(nuovoPrivilegio(S, { n: "  ", t: "x" }), null);
  /* un bonus ai PF massimi: anche quelli di adesso salgono */
  const F = nuovoPrivilegio(S, { n: "Robusto", t: "", cosa: "pf", quanto: 10 }); assert.equal(F.hp, 40);
});

/* ---------- la riga sotto una risorsa ---------- */
test("sotto una risorsa si legge che cosa fa e quando torna, anche se il riposo è stato cambiato a mano", () => {
  const riga = (testo, riposo, extra = {}) => sottoRisorsa({ k: "x", testo, riposo, ...extra });
  assert.equal(riga("Azione bonus: teletrasporto di 18 m · riposo lungo", "lungo"), "Azione bonus: teletrasporto di 18 m · riposo lungo", "lo dice già il testo della classe");
  assert.equal(riga("Ripeti un tiro salvezza fallito", "lungo"), "Ripeti un tiro salvezza fallito · riposo lungo");
  assert.equal(riga("Slot per 6 livelli in tutto · una volta al giorno", "lungo"), "Slot per 6 livelli in tutto · una volta al giorno");
  assert.equal(riga("Azione bonus: teletrasporto di 18 m · riposo lungo", "breve"), "Azione bonus: teletrasporto di 18 m · riposo breve", "cambiato a mano: quello della classe non vale più");
  assert.equal(riga("Azione bonus: teletrasporto di 18 m · riposo lungo", ""), "Azione bonus: teletrasporto di 18 m", "le rimette chi gioca");
  assert.equal(riga("Durante un riposo breve: slot per 6 livelli", "lungo"), "Durante un riposo breve: slot per 6 livelli · riposo lungo", "un riposo nel mezzo della frase non è quando torna");
  assert.equal(riga("", "breve"), "riposo breve"); assert.equal(riga("", ""), "");
  assert.equal(riga("Durante un riposo breve: 1d10 + 3 PF ciascuno", "lungo", { k: "dv" }), "Durante un riposo breve: 1d10 + 3 PF ciascuno", "dei dadi vita ne torna la metà");
});

test("le ispirazioni date a mano valgono anche nello scontro", () => {
  const { ireena } = PERSONAGGI, S = di(ireena, { insp: 1 });
  assert.equal(datiTurno(ireena, S).insp, 0, "un seguace non le tiene");
  assert.equal(datiTurno(ireena, conLimite(S, "insp", 2)).insp, 1);
  assert.equal(datiTurno(rombosogliola, conLimite(di(rombosogliola, { insp: 2 }), "insp", 0)).insp, 0);
});
