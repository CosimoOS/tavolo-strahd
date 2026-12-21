/* Test dell'elenco vivo dei personaggi e dei profili: parte da quelli scritti nel codice e segue il gruppo
   che il master cambia dall'app (js/personaggi/index.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI, PROFILI, profilo, impostaGruppo, suGruppo, gruppoAttuale, infoScheda, tessere } from "../js/personaggi/index.js";
import { calcola, normalizza } from "../js/regole/base.js";

const LIA = { id: "lia", name: "Lia", classe: "guerriero", stemma: "L-viola-scudo", femminile: true, tags: ["Umana"], kv: [], skills: ["Atletica"],
  def: { level: 1, maxhp: 12, hp: 12, ca: 16, speed: "9 m", scores: { for: 16, des: 12, cos: 14, int: 10, sag: 10, car: 8 },
    styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [] } };
const conLia = (extra = {}) => ({ giocatori: [{ id: "rombosogliola", nome: "Rombosogliola" }, { id: "petrus", nome: "Petrus" }, { id: "rex", nome: "Rex" }, { id: "marta", nome: "Marta" }],
  personaggi: { rombosogliola: { di: "rombosogliola" }, ireena: { di: "rombosogliola" }, petrus: { di: "petrus" }, rex: { di: "rex" }, lia: { di: "rex", P: LIA, ...extra } } });

test("all'avvio ci sono i personaggi e i profili di sempre", () => {
  impostaGruppo(null);
  assert.deepEqual(Object.keys(PERSONAGGI), ["rombosogliola", "ireena", "petrus", "rex"]);
  assert.deepEqual(PROFILI.map(p => [p.id, p.nome, p.stemma, !!p.master]), [["dm", "Master", "dm", true], ["rombosogliola", "Rombosogliola", "pesce", false], ["petrus", "Petrus", "P", false], ["rex", "Rex", "R", false]]);
  assert.deepEqual(profilo("dm").personaggi, ["rombosogliola", "ireena", "petrus", "rex"]);
  assert.deepEqual(profilo("rombosogliola").personaggi, ["rombosogliola", "ireena"]);
  assert.equal(profilo("rombosogliola").sotto, "con Ireena");
  assert.equal(profilo("nessuno"), null);
  assert.equal(gruppoAttuale().nome, "La maledizione di Strahd");
  assert.deepEqual(tessere().map(t => t.nome), ["Rombosogliola", "Petrus", "Rex", "Master"]);
});

test("un personaggio nato nell'app entra nell'elenco, con le regole della sua classe", () => {
  const stessoElenco = PERSONAGGI, stessiProfili = PROFILI, rex = PERSONAGGI.rex;
  impostaGruppo(conLia());
  assert.equal(PERSONAGGI, stessoElenco, "l'elenco è lo stesso oggetto: chi l'ha già in mano vede i cambiamenti");
  assert.equal(PROFILI, stessiProfili);
  assert.equal(PERSONAGGI.rex, rex, "le schede scritte nel codice restano le stesse");
  const C = PERSONAGGI.lia;
  assert.equal(C.name, "Lia"); assert.equal(C.classe, "Guerriero"); assert.equal(C.id, "lia");
  const S = normalizza(C.def, {}), X = calcola(C, S);
  assert.equal(X.saves.for, 3 + 2, "tiro salvezza su Forza con la competenza del guerriero");
  assert.deepEqual(profilo("rex").personaggi, ["rex", "lia"]);
  assert.deepEqual(profilo("dm").personaggi, ["rombosogliola", "ireena", "petrus", "rex", "lia"]);
  assert.deepEqual(profilo("marta").personaggi, []);
  assert.equal(profilo("marta").nome, "Marta");
  assert.deepEqual(infoScheda("lia"), { nome: "Lia", stemma: "L-viola-scudo", sotto: "Guerriero", png: false });
  assert.deepEqual(tessere().filter(t => t.accesso === "rex").map(t => t.nome), ["Rex", "Lia"]);
});

test("la stessa scheda resta lo stesso oggetto; se cambia, viene ricomposta", () => {
  impostaGruppo(conLia()); const prima = PERSONAGGI.lia;
  impostaGruppo(conLia());
  assert.equal(PERSONAGGI.lia, prima);
  impostaGruppo({ ...conLia(), personaggi: { ...conLia().personaggi, lia: { di: "rex", P: { ...LIA, name: "Lia la Rossa" } } } });
  assert.notEqual(PERSONAGGI.lia, prima);
  assert.equal(PERSONAGGI.lia.name, "Lia la Rossa");
});

test("una scheda archiviata sparisce dai profili ma resta ritrovabile", () => {
  impostaGruppo(conLia({ archiviato: true }));
  assert.deepEqual(profilo("rex").personaggi, ["rex"]);
  assert.deepEqual(profilo("dm").personaggi, ["rombosogliola", "ireena", "petrus", "rex"]);
  assert.equal(PERSONAGGI.lia.name, "Lia");
});

test("una scheda con una classe che l'app non conosce non rompe niente: si salta", () => {
  impostaGruppo({ ...conLia(), personaggi: { ...conLia().personaggi, strano: { di: "rex", P: { ...LIA, id: "strano", classe: "classe-che-non-esiste" } } } });
  assert.equal("strano" in PERSONAGGI, false);
  assert.deepEqual(profilo("rex").personaggi, ["rex", "lia"]);
});

test("chi ascolta viene avvisato a ogni cambio, finché non smette", () => {
  let n = 0; const smetti = suGruppo(() => n++);
  impostaGruppo(conLia()); impostaGruppo(null);
  assert.equal(n, 2);
  smetti(); impostaGruppo(conLia());
  assert.equal(n, 2);
  impostaGruppo(null);
  assert.deepEqual(Object.keys(PERSONAGGI), ["rombosogliola", "ireena", "petrus", "rex"]);
});
