/* Test delle campagne: la carta che si legge all'ingresso (nome, inizio, persone, personaggi), la scelta e una campagna nuova. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { accantoDa, largaCome, CAMPAGNA_BASE, percorso, cartaCampagna, cartaValida, tessere, chiGioca, dataEstesa, iniziata, dalGiorno, ordina, daScegliere, nuovaCampagna, nuovoIdCampagna, conPersonaDi, chiaveRicordo } from "../js/regole/campagne.js";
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

test("sul computer gli stendardi di chi gioca stanno accanto al nome della campagna finché ci stanno: più sono, più larga dev'essere la finestra", () => {
  assert.ok(accantoDa(1) < 1000 && accantoDa(4) <= 1000, "un master e tre giocatori ci stanno già nella finestra più piccola del computer");
  assert.ok(accantoDa(5) > 1024 && accantoDa(5) <= 1210, `cinque: ${accantoDa(5)}`);
  assert.ok(accantoDa(6) > 1210 && accantoDa(6) <= 1440, `sei: ${accantoDa(6)}`);
  assert.ok(accantoDa(8) > 1440 && accantoDa(8) <= 1920, `otto: ${accantoDa(8)}`);
});

test("quanto è larga la parola più lunga di un nome: basta a farla stare nella sua tessera senza spezzarla (le M sono larghe, le I strette)", () => {
  /* larghezze vere del carattere dei nomi (Cinzel), in volte l'altezza: misurate nel browser */
  const vere = { Marco: 3.71, Paolo: 3.3, Ines: 2.23, Giulia: 3.41, Alessandro: 6.42, Rombosogliola: 8.64, Massimiliano: 7.28, Mamma: 3.97, Moomon: 4.92 };
  for (const [nome, vera] of Object.entries(vere)) {
    const stima = largaCome(nome);
    assert.ok(stima >= vera, `${nome}: ${stima} non basta, ne servono ${vera}`);
    assert.ok(stima <= vera * 1.2, `${nome}: ${stima} è troppo, ne bastano ${vera}: il nome verrebbe piccolo senza motivo`);
  }
  assert.equal(largaCome("Alessandro Maria"), largaCome("Alessandro"), "conta la parola più lunga: le altre vanno a capo");
  assert.ok(largaCome("") > 0);
});
