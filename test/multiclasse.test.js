/* Test del multiclasse aperto a tutti: requisiti del manuale, classe nuova nel passaggio di livello. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { normalizza } from "../js/regole/base.js";
import { calcola } from "../js/regole/base.js";
import { applica, chiaveRiga, mancanti } from "../js/regole/percorso.js";
import { opzioniDi, ripulisci } from "../js/regole/scelte.js";
import { classiPrendibili, competenzeInPiu } from "../js/regole/multiclasse.js";
import { componi } from "../js/classi/componi.js";
import { CLASSI } from "../js/classi/index.js";

const R = PERSONAGGI.rombosogliola, stato = (P, extra = {}) => normalizza(P.def, extra);
const voce = (lista, id) => lista.find(c => c.id === id);

test("tutte le classi si possono prendere: di quelle che il manuale non darebbe si dice che cosa servirebbe", () => {
  const l = classiPrendibili({ for: 20, des: 14, cos: 14, int: 11, sag: 10, car: 14 }, ["guerriero"], ["guerriero", "paladino", "ranger", "druido"]);
  assert.deepEqual([voce(l, "paladino").ok, voce(l, "paladino").manca], [true, ""]);
  assert.deepEqual([voce(l, "ranger").ok, voce(l, "ranger").manca], [true, "Saggezza 13"]);
  assert.equal(voce(l, "druido").ok, true);
  assert.equal(voce(l, "guerriero"), undefined, "la classe che ha già non è nuova");
});

test("requisiti: servirebbe 13 anche nella propria classe, e si dice quale", () => {
  const l = classiPrendibili({ for: 10, des: 10, cos: 10, int: 10, sag: 16, car: 10 }, ["guerriero"], ["guerriero", "druido"]);
  assert.equal(voce(l, "druido").ok, true);
  assert.equal(voce(l, "druido").manca, "Forza o Destrezza 13 (per lasciare il Guerriero)");
});

test("le classi che l'app non conosce ancora compaiono come segnaposto", () => {
  const l = classiPrendibili({ for: 13, des: 13, cos: 13, int: 13, sag: 13, car: 13 }, ["guerriero"], ["guerriero", "druido"]);
  assert.equal(voce(l, "ladro").inArrivo, true);
  assert.equal(voce(l, "ladro").ok, false);
  assert.equal(l.length, 12, "le altre undici del manuale, e l'artefice");
});

test("una classe sola: salire nella propria classe non crea livelli separati", () => {
  assert.equal(R.livelliDopo(stato(R), "guerriero"), null);
});

test("classe nuova: Rombosogliola Guerriero 6 prende un livello da Paladino", () => {
  const S = stato(R);
  assert.deepEqual(R.livelliDopo(S, "paladino"), { guerriero: 6, paladino: 1 });
  const p = R.passo(S, "paladino");
  assert.equal(p.nome, "Paladino"); assert.equal(p.livello, 1); assert.equal(p.dado, 10);
});

test("dopo il livello nuovo la scheda mostra le due classi e i dadi vita di entrambe", () => {
  const S = stato(R, { level: 7, livelli: { guerriero: 6, paladino: 1 } });
  R.vediStato(S);
  assert.equal(R.multiclasse, true);
  assert.equal(R.classe, "Guerriero 6 · Paladino 1");
  assert.equal(R.dadiVita(S), "7d10", "guerriero e paladino hanno lo stesso dado: è una riserva sola");
  assert.equal(R.dadiVita(stato(R, { level: 9, livelli: { guerriero: 6, mago: 2, paladino: 1 } })), "7d10 + 2d6", "i dadi diversi restano divisi, prima quelli della prima classe");
  const riga = X => R.contate(X.level, calcola(R, X), X).find(r => r.k === "dv");
  assert.deepEqual([riga(S).nome, riga(S).testo, riga(S).max], ["Dadi vita d10", "Durante un riposo breve: 1d10 + 2 PF ciascuno", 7], "sulla scheda, come per chi ha una classe sola");
  assert.deepEqual(R.livelliDopo(S, "paladino"), { guerriero: 6, paladino: 2 });
  R.vediStato(stato(R));
  assert.equal(R.multiclasse, false, "con lo stato di prima torna a una classe sola");
});

test("le classi tra cui salire: le proprie, poi le nuove con i requisiti; i seguaci non fanno multiclasse", () => {
  const nuove = R.classiNuove(stato(R));
  assert.equal(voce(nuove, "paladino").ok, true);
  assert.equal(voce(nuove, "seguace-guerriero"), undefined);
  assert.deepEqual(PERSONAGGI.ireena.classiNuove(stato(PERSONAGGI.ireena)), []);
});

test("classe nuova: il passaggio di livello elenca i privilegi che si ricevono al 1° livello", async () => {
  const S = stato(R), p = R.passo(S, "paladino");
  assert.ok(p.novita.length > 0, "almeno un privilegio da mostrare");
  assert.ok(p.novita.every(([t, d]) => t && d), "ognuno con titolo e spiegazione");
});

/* ---------- ciò che dà una seconda classe: meno di quello che ha chi ci nasce, e solo se non si ha già ---------- */
const nuovo = (classe, extra) => { const def = { ...PERSONAGGI.rombosogliola.def, livelli: null, scelte: [], styles: [], asi: [], sottoclassi: {}, ...extra }, C = componi({ id: "prova", name: "Prova", classe, def, skills: [], kv: [] }, CLASSI); return { C, S: normalizza(def, {}) }; };

test("competenze in più: solo quelle che le classi di prima non davano già", () => {
  assert.deepEqual(competenzeInPiu(["mago"], "ladro"), ["armature leggere", "arnesi da scasso"]);
  assert.deepEqual(competenzeInPiu(["guerriero"], "paladino"), [], "un guerriero le ha già tutte");
  assert.deepEqual(competenzeInPiu(["mago", "ladro"], "guerriero"), ["armature medie", "scudi", "armi semplici", "armi da guerra"]);
  assert.deepEqual(competenzeInPiu(["guerriero"], "monaco"), [], "le spade corte sono armi da guerra");
  assert.deepEqual(competenzeInPiu(["guerriero"], "mago"), []);
});

test("la seconda classe dice che competenze porta, e chiede l'abilità quando il manuale ne dà una", () => {
  const { C, S } = nuovo("mago", { level: 4 }), p = C.passo(S, "ladro");
  assert.equal(p.novita[0][0], "Competenze in più"); assert.match(p.novita[0][1], /^Armature leggere e arnesi da scasso\./);
  const scelta = p.scelte.find(c => c.id === "abilita-multiclasse");
  assert.deepEqual([scelta.tipo, scelta.quante, scelta.titolo], ["abilita", 1, "Un'abilità da ladro"]);
  assert.ok(scelta.tra.includes("Furtività") && !scelta.tra.includes("Arcano"));
  /* salire nella propria classe, o al 2° livello di quella nuova, non chiede niente */
  assert.ok(!C.passo(S, "mago").novita.some(n => n[0] === "Competenze in più"));
  const S2 = { ...S, level: 5, livelli: { mago: 4, ladro: 1 } };
  assert.ok(!C.passo(S2, "ladro").novita.some(n => n[0] === "Competenze in più") && !C.passo(S2, "ladro").scelte.some(c => c.id === "abilita-multiclasse"));
  /* il 1° livello di chi nasce ladro */
  const L = nuovo("ladro", { level: 0 }); assert.ok(!L.C.passo(L.S, "ladro").scelte.some(c => c.id === "abilita-multiclasse"));
  assert.ok(!R.passo(stato(R), "paladino").novita.some(n => n[0] === "Competenze in più"), "un guerriero non riceve niente di nuovo dal paladino");
});

test("l'abilità presa con la seconda classe conta, si rivede tra «Le tue scelte» e si può cambiare", () => {
  const { C, S } = nuovo("mago", { level: 5, livelli: { mago: 4, ladro: 1 } });
  const manca = mancanti(C.percorso(S)).find(r => r.def.id === "abilita-multiclasse"); assert.ok(manca, "da scegliere, finché non si sceglie");
  const N = applica(C, S, manca, ["Furtività"]), riga = C.percorso(N).find(r => chiaveRiga(r) === chiaveRiga(manca));
  assert.equal(riga.etichetta, "Furtività"); assert.equal(calcola(C, N).skills.find(s => s.n === "Furtività").p, true);
  /* al personaggio che ha una classe sola non si chiede niente */
  const L = nuovo("ladro", { level: 3 }); assert.ok(!L.C.percorso(L.S).some(r => r.def.id === "abilita-multiclasse"));
});

test("le competenze della seconda classe si leggono tra i suoi privilegi", () => {
  const { C, S } = nuovo("mago", { level: 5, livelli: { mago: 4, ladro: 1 } }), X = calcola(C, S);
  const ladro = C.gruppiPrivilegi(5, X, S).find(g => g.titolo === "Ladro"); assert.equal(ladro.voci[0][0], "Competenze in più");
  assert.ok(!C.gruppiPrivilegi(5, X, S).find(g => g.titolo === "Mago").voci.some(v => v[0] === "Competenze in più"));
});

test("le armature che si sanno portare: una seconda classe non dà quelle pesanti", () => {
  const { C, S } = nuovo("mago", { level: 5, livelli: { mago: 4, guerriero: 1 } }); calcola(C, S);
  assert.deepEqual([...C.armature].sort(), ["leggera", "media"]);
  const G = nuovo("guerriero", { level: 5, livelli: { guerriero: 4, mago: 1 } }); calcola(G.C, G.S);
  assert.ok(G.C.armature.includes("pesante"));
});

test("la maestria può andare anche all'abilità scelta nello stesso passaggio; cambiandola, la maestria su quella se ne va", () => {
  const maestria = { id: "maestria-1", tipo: "maestria", titolo: "Maestria", quante: 2 }, abilita = { id: "abilita-multiclasse", tipo: "abilita", titolo: "Un'abilità", quante: 1, tra: ["Furtività", "Inganno"] };
  const chi = scelta => ({ abilita: ["Arcano", "Storia", "Furtività", "Inganno"], competenti: ["Arcano", "Storia"], maestrie: [], appena: scelta });
  assert.deepEqual(opzioniDi(maestria, chi(["Furtività"])).map(o => o.id), ["Arcano", "Storia", "Furtività"]);
  assert.deepEqual(opzioniDi(abilita, chi(["Furtività"])).map(o => o.id), ["Furtività", "Inganno"], "la sua resta tra le possibili");
  const fatte = { "abilita-multiclasse": ["Inganno"], "maestria-1": ["Arcano", "Furtività"] };
  assert.deepEqual(ripulisci([abilita, maestria], fatte, chi(["Inganno"])), { "abilita-multiclasse": ["Inganno"], "maestria-1": ["Arcano"] });
});
