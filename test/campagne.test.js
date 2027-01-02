/* Test delle campagne: la carta che si legge all'ingresso (nome, inizio, persone, personaggi), la scelta e una campagna nuova. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { inVigore, stendardiIngresso, CAMPAGNA_BASE, percorso, cartaCampagna, cartaValida, tessere, chiGioca, dataEstesa, iniziata, dalGiorno, ordina, daScegliere, nuovaCampagna, nuovoIdCampagna, conPersonaDi, chiaveRicordo, stemmaSullaCarta, ultimoEroe } from "../js/regole/campagne.js";
import { normalizzaGruppo, conPersona, conPersonaggio, congeda, conInizio, conChiusa, accessi, schedeDi, eMaster } from "../js/regole/gruppo.js";

const BASE = { nome: "La maledizione di Strahd", master: "dm",
  giocatori: [{ id: "rombosogliola" }, { id: "petrus" }, { id: "rex" }], nomi: {},
  personaggi: { ireena: { di: "rombosogliola" }, rombosogliola: { di: "rombosogliola" }, petrus: { di: "petrus" }, rex: { di: "rex" } } };
const INFO = { rombosogliola: { nome: "Rombosogliola", stemma: "pesce", sotto: "Guerriero" }, ireena: { nome: "Ireena", stemma: "I", sotto: "Guerriero", png: true },
  petrus: { nome: "Petrus", stemma: "P", sotto: "Ranger 5 · Druido 1" }, rex: { nome: "Rex", stemma: "R", sotto: "Paladino" }, lia: { nome: "Lia", stemma: "L-viola-scudo", sotto: "Maga" } };
const info = id => INFO[id] || null, base = () => normalizzaGruppo(null, BASE);
const LIA = { id: "lia", name: "Lia", classe: "mago", stemma: "L-viola-scudo", def: { level: 1 } };

test("la carta della campagna: nomi e stemmi, mai le schede", () => {
  const g = conInizio(conPersona(conPersonaggio(base(), "lia", LIA, "rex"), "dm", "Bruno"), "2026-03-14"), c = cartaCampagna(g, info);
  assert.equal(c.nome, BASE.nome); assert.equal(c.inizio, "2026-03-14"); assert.equal(c.master, "dm");
  assert.deepEqual(c.ordine, ["dm", "rombosogliola", "petrus", "rex"]);
  assert.deepEqual(c.persone.dm, { nome: "Bruno", personaggi: [] });
  assert.deepEqual(c.persone.rombosogliola, { nome: "", personaggi: [{ nome: "Rombosogliola", stemma: "pesce", sotto: "Guerriero" }, { nome: "Ireena", stemma: "I", sotto: "Guerriero" }] }, "prima il personaggio, poi il compagno");
  assert.deepEqual(c.persone.rex.personaggi.map(p => p.nome), ["Rex", "Lia"]);
  assert.equal(JSON.stringify(c).includes('"def"'), false);
  assert.equal(cartaValida(c), true);
  assert.equal(cartaCampagna(conChiusa(g, true), info).chiusa, true);
});
test("la carta è pubblica: del ritratto non dice niente, nemmeno che c'è", () => {
  const conFoto = id => ({ ...info(id), stemma: `${INFO[id].stemma}@${id}` }), c = cartaCampagna(base(), conFoto);
  assert.deepEqual(c, cartaCampagna(base(), info)); assert.equal(conPersonaDi(c, base(), conFoto, "rex"), null, "e non si riscrive per quello");
});
test("lo stemma di un altro, come l'ha scelto chi lo gioca: il telefono di un giocatore lo trova sulla carta", () => {
  const c = cartaCampagna(base(), id => id === "petrus" ? { ...INFO.petrus, stemma: "F-lupo-viola" } : info(id));
  assert.equal(stemmaSullaCarta(c, "petrus", "Petrus"), "F-lupo-viola"); assert.equal(stemmaSullaCarta(c, "rombosogliola", "Ireena"), "I", "tra due, si guarda il nome");
  assert.equal(stemmaSullaCarta(c, "petrus", "Petrus il Vecchio"), "F-lupo-viola", "ha cambiato nome, ma ne gioca uno solo"); assert.equal(stemmaSullaCarta(c, "rombosogliola", "Un altro"), "");
  assert.equal(stemmaSullaCarta(c, "petrus", "Elvira", false), "", "chi ne ha un altro in congedo: quello sulla carta non è lui");
  for (const carta of [null, undefined, {}, { persone: {} }]) assert.equal(stemmaSullaCarta(carta, "petrus", "Petrus"), ""); assert.equal(stemmaSullaCarta(c, "dm", "Petrus"), "");
});
test("un personaggio congedato non sta sulla carta", () => {
  const c = cartaCampagna(congeda(base(), "ireena", { motivo: "rapita", dal: 1 }), info);
  assert.deepEqual(c.persone.rombosogliola.personaggi.map(p => p.nome), ["Rombosogliola"]);
});

test("le tessere: una per persona, con sotto i suoi personaggi", () => {
  let g = conPersona(conPersona(base(), "rombosogliola", "Ada"), "dm", "Bruno");
  assert.deepEqual(tessere(cartaCampagna(g, info)).map(t => [t.accesso, t.titolo, t.sotto, t.stemma, t.master]), [
    ["dm", "Bruno", "Master", "dm", true],
    ["rombosogliola", "Ada", "Rombosogliola e Ireena", "pesce", false],
    ["petrus", "Petrus", "Ranger 5 · Druido 1", "P", false],       // la persona non ha ancora scritto il suo nome: resta il personaggio
    ["rex", "Rex", "Paladino", "R", false]]);
  g = base();
  assert.deepEqual(tessere(cartaCampagna(g, info)).slice(0, 2).map(t => [t.titolo, t.sotto]), [["Master", "Dungeon Master"], ["Rombosogliola", "con Ireena"]]);
});
test("le tessere di chi non ha ancora un personaggio", () => {
  let g = nuovaCampagna({ nome: "Le cripte", master: "rex", giocatori: ["petrus", "marta"], nomi: { rex: "Ugo", petrus: "Eva" } });
  assert.deepEqual(tessere(cartaCampagna(g, info)).map(t => [t.titolo, t.sotto, t.stemma]), [["Ugo", "Master", "dm"], ["Eva", "ancora nessun personaggio", "E-grigio-scudo"], ["Marta", "ancora nessun personaggio", "M-grigio-scudo"]]);
});

test("chi gioca, in una riga", () => {
  let g = conPersona(conPersona(base(), "rombosogliola", "Ada"), "dm", "Bruno");
  assert.deepEqual(chiGioca(cartaCampagna(g, info)), { master: "Bruno", giocatori: "Ada, Petrus e Rex" });
  assert.deepEqual(chiGioca(cartaCampagna(base(), info)), { master: "", giocatori: "Rombosogliola, Petrus e Rex" });
});
test("la data come si dice", () => {
  assert.equal(dataEstesa("2026-03-14"), "14 marzo 2026");
  assert.equal(dataEstesa("2026-08-01"), "1 agosto 2026");
  assert.equal(iniziata("2026-03-14"), "iniziata il 14 marzo 2026"); assert.equal(dalGiorno("2026-03-14"), "dal 14 marzo 2026");
  ["08", "11"].forEach(g => { assert.equal(iniziata(`2026-07-${g}`), `iniziata l'${+g} luglio 2026`); assert.equal(dalGiorno(`2026-07-${g}`), `dall'${+g} luglio 2026`); });
  assert.equal(iniziata(""), ""); assert.equal(dalGiorno(""), "");
  assert.equal(dataEstesa(""), ""); assert.equal(dataEstesa("boh"), "");
});

test("quali campagne si vedono: quelle finite in fondo, e all'ingresso non ci sono", () => {
  const c = { tavolo: { ...cartaCampagna(conInizio(base(), "2026-01-10"), info) }, cripte: { ...cartaCampagna(conInizio(base(), "2026-09-01"), info), nome: "Le cripte" }, vecchia: { ...cartaCampagna(conChiusa(base(), true), info), nome: "Vecchia" } };
  assert.deepEqual(ordina(c).map(x => x.id), ["cripte", "tavolo", "vecchia"], "prima la più recente, le finite in fondo");
  assert.deepEqual(ordina(c, { chiuse: false }).map(x => x.id), ["cripte", "tavolo"]);
  assert.deepEqual(ordina(c, { di: "marta" }), [], "solo quelle in cui c'è questa persona");
  assert.equal(ordina(c, { di: "rex" }).length, 3);
  assert.deepEqual(ordina({ rotta: null, storta: { nome: "x" } }), [], "una carta rovinata non rompe l'ingresso");
});
test("all'ingresso si sceglie la campagna solo se ce n'è più d'una e il telefono non ne ricorda una buona", () => {
  const c = { tavolo: cartaCampagna(base(), info), cripte: { ...cartaCampagna(base(), info), nome: "Le cripte" } };
  assert.equal(daScegliere(c, ""), true);
  assert.equal(daScegliere(c, "cripte"), false);
  assert.equal(daScegliere(c, "sparita"), true);
  assert.equal(daScegliere({ tavolo: c.tavolo }, ""), false);
  assert.equal(daScegliere({}, ""), false);
});

/* ---- ogni campagna ha i suoi dati: la prima dove sono sempre stati, le altre nella loro cartella ---- */
test("i percorsi: la prima campagna resta dov'è, le altre stanno sotto il loro nome", () => {
  assert.equal(percorso(CAMPAGNA_BASE, "personaggi/rex"), "personaggi/rex");
  assert.equal(percorso("", "campagna/gruppo"), "campagna/gruppo");
  assert.equal(percorso("cripte", "personaggi/rex"), "campagne/cripte/personaggi/rex");
  assert.equal(percorso("cripte", "scontro/attuale/tiri"), "campagne/cripte/scontro/attuale/tiri");
  assert.equal(percorso("cripte", "pubblico/cripte"), "pubblico/cripte", "le carte delle campagne stanno tutte insieme: si leggono prima di entrare");
});

test("una campagna nuova: chi la crea è il master, i giocatori si prendono da quelli che si conoscono", () => {
  const g = nuovaCampagna({ nome: "  Le cripte ", inizio: "2027-01-10", master: "rex", giocatori: ["petrus", "rex", "dm", "petrus"], nomi: { rex: "Ugo", dm: "Bruno", altri: "X" } });
  assert.equal(g.nome, "Le cripte"); assert.equal(g.inizio, "2027-01-10"); assert.equal(eMaster(g, "rex"), true);
  assert.deepEqual(accessi(g), ["rex", "petrus", "dm"], "il master non è anche giocatore, e nessuno compare due volte");
  assert.deepEqual(g.nomi, { rex: "Ugo", dm: "Bruno" });
  assert.deepEqual(schedeDi(g, "rex"), []);
  assert.equal(nuovaCampagna({ nome: "", master: "rex" }).nome, "Nuova campagna");
});
test("nome-chiave di una campagna nuova: mai quello della prima, mai uno già preso", () => {
  assert.equal(nuovoIdCampagna("Le Cripte!", ["tavolo"]), "le-cripte");
  assert.equal(nuovoIdCampagna("Tavolo", []), "tavolo-2");
  assert.equal(nuovoIdCampagna("Le cripte", ["le-cripte"]), "le-cripte-2");
});

test("la propria voce sulla carta: un giocatore aggiorna solo la sua", () => {
  const g = conPersona(base(), "petrus", "Eva"), carta = cartaCampagna(base(), info);
  assert.deepEqual(conPersonaDi(carta, g, info, "petrus"), { "persone.petrus": { nome: "Eva", personaggi: [{ nome: "Petrus", stemma: "P", sotto: "Ranger 5 · Druido 1" }] } });
  assert.equal(conPersonaDi(cartaCampagna(g, info), g, info, "petrus"), null, "niente da cambiare");
  assert.equal(conPersonaDi(null, g, info, "petrus"), null, "senza carta la scrive il master");
});

/* ---- il telefono ricorda le carte viste: la prova (?prova) e i dati veri non si mescolano ---- */
test("ricordo dell'ingresso: la modalità di prova ha il suo", () => {
  assert.notEqual(chiaveRicordo("locale"), chiaveRicordo("firebase"), "le campagne di prova non compaiono all'ingresso vero");
  assert.equal(chiaveRicordo(), chiaveRicordo("firebase"));
});


test("gli stendardi dell'ingresso: uno per ogni personaggio in gioco, il master in fondo", () => {
  let g = conPersona(conPersona(base(), "rombosogliola", "Ada"), "dm", "Bruno");
  assert.deepEqual(stendardiIngresso(cartaCampagna(g, info)).map(t => [t.accesso, t.titolo, t.sotto, t.stemma, t.master]), [
    ["rombosogliola", "Rombosogliola", "gioca Ada", "pesce", false],
    ["rombosogliola", "Ireena", "gioca Ada", info("ireena").stemma, false],
    ["petrus", "Petrus", "Ranger 5 · Druido 1", "P", false],
    ["rex", "Rex", "Paladino", "R", false],
    ["dm", "Master", "Bruno", "dm", true]]);
});
test("all'ingresso chi non ha ancora un personaggio ha lo stendardo con il suo nome", () => {
  const g = nuovaCampagna({ nome: "Le cripte", master: "rex", giocatori: ["petrus"], nomi: { petrus: "Eva" } });
  assert.deepEqual(stendardiIngresso(cartaCampagna(g, info)).map(t => [t.titolo, t.sotto, t.personaggio]), [["Eva", "ancora senza personaggio", ""], ["Master", "", ""]]);
});

test("l'ultimo eroe da riprendere: solo se è ancora una delle carte, e una sola", () => {
  const carte = stendardiIngresso(cartaCampagna(base(), info)), posto = (accesso, personaggio) => ultimoEroe(carte, { accesso, personaggio });
  assert.equal(carte[posto("rombosogliola", "Rombosogliola")].titolo, "Rombosogliola");
  assert.equal(carte[posto("rombosogliola", "Ireena")].titolo, "Ireena", "stesso accesso, un altro eroe: il profilo da solo non basta");
  assert.equal(posto("rex", "Ireena"), -1, "non è più sua");
  assert.equal(posto("petrus", "Gandalf"), -1, "non c'è più, o ha cambiato nome");
  assert.equal(posto("dm", ""), -1, "il master non è un eroe");
  for (const r of [undefined, null, "", 3, {}, []]) assert.equal(ultimoEroe(carte, r), -1, "un ricordo che non si legge");
  assert.equal(ultimoEroe([carte[0], { ...carte[0] }], { accesso: carte[0].accesso, personaggio: carte[0].personaggio }), -1, "due uguali: non si sa quale");
  const senza = stendardiIngresso(cartaCampagna(congeda(base(), "rex", { motivo: "", dal: 1 }), info));
  assert.equal(ultimoEroe(senza, { accesso: "rex", personaggio: "Rex" }), -1, "in congedo non si riprende"); assert.equal(ultimoEroe(senza, { accesso: "rex", personaggio: "" }), -1);
});

test("le regole del tavolo si leggono per nome, con quante sono", () => {
  const R = [["tasha", "Tasha"], ["infinite", "munizioni comuni infinite"], ["libera", "salita libera"]];
  assert.deepEqual(inVigore(R, { tasha: true, infinite: true, salite: {} }), { nomi: "Tasha, munizioni comuni infinite", quante: "2 su 3" });
  assert.deepEqual(inVigore(R, { infinite: true }), { nomi: "Munizioni comuni infinite", quante: "1 su 3" });
  assert.deepEqual(inVigore(R, {}), { nomi: "Nessuna accesa", quante: "0 su 3" });
  assert.deepEqual(inVigore(R, { tasha: true, infinite: true, libera: true }), { nomi: "Tutte accese", quante: "3 su 3" });
});
