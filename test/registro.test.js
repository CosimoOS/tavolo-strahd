/* Test dell'elenco vivo dei personaggi e dei profili: parte da quelli scritti nel codice e segue il gruppo
   che il master cambia dall'app (js/personaggi/index.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI, PROFILI, profilo, impostaGruppo, scegliCampagna, suGruppo, gruppoAttuale, infoScheda, cartaAttuale, nomeDi, gruppoSalvato } from "../js/personaggi/index.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { tessere } from "../js/regole/campagne.js";
import { ritrattoDi } from "../js/disegno/ritratti.js";

const LIA = { id: "lia", name: "Lia", classe: "guerriero", stemma: "L-viola-scudo", femminile: true, tags: ["Umana"], kv: [], skills: ["Atletica"],
  def: { level: 1, maxhp: 12, hp: 12, ca: 16, speed: "9 m", scores: { for: 16, des: 12, cos: 14, int: 10, sag: 10, car: 8 },
    styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [] } };
const conLia = (extra = {}) => ({ giocatori: [{ id: "rombosogliola" }, { id: "petrus" }, { id: "rex" }, { id: "marta" }], nomi: { marta: "Marta" },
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
  assert.deepEqual(tessere(cartaAttuale()).map(t => t.titolo), ["Master", "Rombosogliola", "Petrus", "Rex"]);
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
  assert.deepEqual(cartaAttuale().persone.rex.personaggi.map(p => p.nome), ["Rex", "Lia"]);
});

test("la stessa scheda resta lo stesso oggetto; se cambia, viene ricomposta", () => {
  impostaGruppo(conLia()); const prima = PERSONAGGI.lia;
  impostaGruppo(conLia());
  assert.equal(PERSONAGGI.lia, prima);
  impostaGruppo({ ...conLia(), personaggi: { ...conLia().personaggi, lia: { di: "rex", P: { ...LIA, name: "Lia la Rossa" } } } });
  assert.notEqual(PERSONAGGI.lia, prima);
  assert.equal(PERSONAGGI.lia.name, "Lia la Rossa");
});

test("il ritratto arriva con il gruppo: lo stemma lo richiama, dovunque lo si disegni", () => {
  const FOTO = `data:image/jpeg;base64,${"AbC9+/".repeat(20)}==`, g = conLia({ ritratto: FOTO }); g.personaggi.rex.ritratto = FOTO; impostaGruppo(g);
  assert.equal(PERSONAGGI.lia.stemma, "L-viola-scudo@lia"); assert.equal(PERSONAGGI.rex.stemma, "R@rex"); assert.equal(infoScheda("rex").stemma, "R@rex"); assert.equal(profilo("rex").stemma, "R@rex"); assert.equal(ritrattoDi("rex"), FOTO);
  assert.equal(PERSONAGGI.petrus.stemma, "P"); assert.ok(!JSON.stringify(cartaAttuale()).includes("@"));
  scegliCampagna("miniera"); assert.equal(ritrattoDi("rex"), "", "un'altra campagna non lo vede");
  impostaGruppo(null); scegliCampagna(""); assert.equal(PERSONAGGI.rex.stemma, "R");
});
test("un personaggio congedato sparisce dalle schede ma resta ritrovabile", () => {
  impostaGruppo(conLia({ congedo: { motivo: "in viaggio", dal: 5 } }));
  assert.deepEqual(profilo("rex").personaggi, ["rex"]);
  assert.deepEqual(profilo("rex").congedati, ["lia"]);
  assert.deepEqual(profilo("dm").personaggi, ["rombosogliola", "ireena", "petrus", "rex"]);
  assert.deepEqual(profilo("dm").congedati, ["lia"]);
  assert.equal(PERSONAGGI.lia.name, "Lia");
});

test("la persona e il personaggio: il profilo porta il nome di chi gioca, quando lo ha scritto", () => {
  impostaGruppo({ ...conLia(), nomi: { rex: "Dario", dm: "Ada" } });
  assert.equal(profilo("rex").persona, "Dario"); assert.equal(profilo("rex").nome, "Dario");
  assert.equal(profilo("petrus").persona, ""); assert.equal(profilo("petrus").nome, "Petrus", "senza nome si vede il personaggio");
  assert.equal(profilo("dm").nome, "Ada"); assert.equal(profilo("dm").sotto, "Dungeon Master");
  assert.equal(nomeDi("rex"), "Dario"); assert.equal(nomeDi("petrus"), "Chi gioca Petrus"); assert.equal(nomeDi("rombosogliola"), "Chi gioca Rombosogliola e Ireena");
});

test("un'altra campagna parte vuota: i personaggi scritti nel codice sono solo della prima", () => {
  scegliCampagna("cripte");
  assert.deepEqual(Object.keys(PERSONAGGI), []);
  impostaGruppo({ nome: "Le cripte", master: "rex", giocatori: [{ id: "petrus" }], personaggi: { lia: { di: "petrus", P: LIA } } });
  assert.deepEqual(Object.keys(PERSONAGGI), ["lia"]);
  assert.deepEqual(PROFILI.map(p => [p.id, p.master]), [["rex", true], ["petrus", false]]);
  assert.deepEqual(profilo("rex").personaggi, ["lia"]);
  scegliCampagna("tavolo");
  assert.deepEqual(Object.keys(PERSONAGGI), ["rombosogliola", "ireena", "petrus", "rex"]);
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

test("si sa se il gruppo è già nell'archivio: prima che il master entri la prima volta un giocatore non può cambiarlo", () => {
  impostaGruppo(null); assert.equal(gruppoSalvato(), false);
  impostaGruppo(conLia()); assert.equal(gruppoSalvato(), true);
  scegliCampagna("tavolo"); assert.equal(gruppoSalvato(), false, "cambiando campagna si riparte: lo dirà l'archivio");
});
