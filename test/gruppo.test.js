/* Test del gruppo: chi gioca, quali personaggi ci sono e di chi sono. Sono dati che il master cambia dall'app. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizzaGruppo, eMaster, accessi, schedeDi, tessere, conGiocatore, senzaGiocatore, assegna, conPersonaggio,
  archivia, senzaPersonaggio, nuovoId, pulisciAccesso, conNome, elencoPubblico, chiaveRicordo, STORICO_GRUPPO, perArchivio, motivoCopia } from "../js/regole/gruppo.js";

const BASE = { nome: "La maledizione di Strahd", master: "dm",
  giocatori: [{ id: "rombosogliola", nome: "Rombosogliola" }, { id: "petrus", nome: "Petrus" }, { id: "rex", nome: "Rex" }],
  personaggi: { rombosogliola: { di: "rombosogliola" }, ireena: { di: "rombosogliola" }, petrus: { di: "petrus" }, rex: { di: "rex" } } };
/* ciò che il gruppo deve sapere di una scheda per disegnare la sua tessera */
const INFO = { rombosogliola: { nome: "Rombosogliola", stemma: "pesce", sotto: "Guerriero" }, ireena: { nome: "Ireena", stemma: "I", sotto: "Guerriero", png: true },
  petrus: { nome: "Petrus", stemma: "P", sotto: "Ranger 5 · Druido 1" }, rex: { nome: "Rex", stemma: "R", sotto: "Paladino" },
  lia: { nome: "Lia", stemma: "L-viola-scudo", sotto: "Maga" } };
const info = id => INFO[id] || null;
const LIA = { id: "lia", name: "Lia", classe: "mago", stemma: "L-viola-scudo", def: { level: 1 } };

test("senza niente di salvato il gruppo è quello di partenza", () => {
  const g = normalizzaGruppo(null, BASE);
  assert.deepEqual(g, BASE);
  assert.notEqual(g, BASE, "è una copia: cambiarla non tocca la partenza");
  assert.deepEqual(normalizzaGruppo(undefined, BASE), BASE);
});

test("un gruppo salvato a metà si completa: i personaggi scritti nel codice non spariscono mai", () => {
  const g = normalizzaGruppo({ nome: "  Barovia  ", giocatori: [{ id: "rex", nome: "Rex" }, { id: "", nome: "vuoto" }, null], personaggi: { rex: { di: "rex" }, lia: { di: "rex", P: LIA } } }, BASE);
  assert.equal(g.nome, "Barovia");
  assert.equal(g.master, "dm");
  assert.deepEqual(g.giocatori, [{ id: "rex", nome: "Rex" }]);
  assert.deepEqual(Object.keys(g.personaggi).sort(), ["ireena", "lia", "petrus", "rex", "rombosogliola"]);
  assert.equal(g.personaggi.rombosogliola.di, "rombosogliola", "chi manca torna con il suo giocatore di partenza");
  assert.deepEqual(g.personaggi.lia.P, LIA);
  /* una voce senza scheda (né nel codice né nei dati) si scarta */
  assert.equal("fantasma" in normalizzaGruppo({ personaggi: { fantasma: { di: "rex" } } }, BASE).personaggi, false);
});

test("chi vede quali schede", () => {
  const g = assegna(conPersonaggio(normalizzaGruppo(null, BASE), "lia", LIA, ""), "ireena", "rex");
  assert.equal(eMaster(g, "dm"), true); assert.equal(eMaster(g, "rex"), false);
  assert.deepEqual(accessi(g), ["dm", "rombosogliola", "petrus", "rex"]);
  assert.deepEqual(schedeDi(g, "dm"), ["rombosogliola", "ireena", "petrus", "rex", "lia"], "il master le vede tutte");
  assert.deepEqual(schedeDi(g, "rombosogliola"), ["rombosogliola"]);
  assert.deepEqual(schedeDi(g, "rex"), ["ireena", "rex"]);
  assert.deepEqual(schedeDi(g, "qualcuno"), []);
  assert.deepEqual(schedeDi(archivia(g, "rex", true), "rex"), ["ireena"], "una scheda archiviata non si vede");
  assert.deepEqual(schedeDi(archivia(g, "rex", true), "dm"), ["rombosogliola", "ireena", "petrus", "lia"]);
});

test("le tessere dell'ingresso: una per personaggio, il compagno sta sotto il suo, in fondo il master", () => {
  const t = tessere(normalizzaGruppo(null, BASE), info);
  assert.deepEqual(t.map(x => [x.scheda, x.accesso, x.nome, x.sotto, x.stemma]), [
    ["rombosogliola", "rombosogliola", "Rombosogliola", "con Ireena", "pesce"],
    ["petrus", "petrus", "Petrus", "Ranger 5 · Druido 1", "P"],
    ["rex", "rex", "Rex", "Paladino", "R"],
    [null, "dm", "Master", "Dungeon Master", "dm"]]);
});

test("tessere: un personaggio non assegnato non ha tessera, un compagno rimasto solo sì", () => {
  let g = conPersonaggio(normalizzaGruppo(null, BASE), "lia", LIA, "");
  assert.equal(tessere(g, info).some(x => x.scheda === "lia"), false, "senza giocatore lo apre solo il master");
  g = assegna(g, "lia", "rex");
  assert.deepEqual(tessere(g, info).filter(x => x.accesso === "rex").map(x => x.nome), ["Rex", "Lia"]);
  g = assegna(g, "rombosogliola", "");
  assert.deepEqual(tessere(g, info).filter(x => x.accesso === "rombosogliola").map(x => [x.nome, x.sotto]), [["Ireena", "Guerriero"]]);
});

test("giocatori: aggiungere, rinominare, togliere", () => {
  let g = conGiocatore(normalizzaGruppo(null, BASE), { id: "Marta!", nome: " Marta " });
  assert.deepEqual(g.giocatori.at(-1), { id: "marta", nome: "Marta" });
  g = conGiocatore(g, { id: "marta", nome: "Marta B." });
  assert.equal(g.giocatori.filter(x => x.id === "marta").length, 1, "lo stesso accesso non si aggiunge due volte: cambia il nome");
  assert.equal(g.giocatori.at(-1).nome, "Marta B.");
  assert.equal(conGiocatore(g, { id: "dm", nome: "Finto" }), g, "non si può usare l'accesso del master");
  assert.equal(conGiocatore(g, { id: "", nome: "Senza" }), g);
  g = assegna(g, "rex", "marta");
  const senza = senzaGiocatore(g, "marta");
  assert.equal(senza.giocatori.some(x => x.id === "marta"), false);
  assert.equal(senza.personaggi.rex.di, "", "le sue schede restano, senza giocatore");
});

test("accesso: solo lettere minuscole, numeri e trattini", () => {
  assert.equal(pulisciAccesso("  Marta Rossi "), "marta-rossi");
  assert.equal(pulisciAccesso("Élodie_99"), "elodie-99");
  assert.equal(pulisciAccesso("---"), "");
  assert.equal(pulisciAccesso("un-nome-davvero-molto-lungo-per-un-accesso").length <= 24, true);
});

test("personaggi: aggiungere, assegnare, archiviare, cancellare", () => {
  const g0 = normalizzaGruppo(null, BASE);
  let g = conPersonaggio(g0, "lia", LIA, "rex");
  assert.deepEqual(g.personaggi.lia, { di: "rex", P: LIA });
  assert.equal("lia" in g0.personaggi, false, "il gruppo di prima non cambia");
  assert.equal(assegna(g, "lia", "nessuno").personaggi.lia.di, "", "un giocatore che non c'è vale nessuno");
  assert.equal(assegna(g, "lia", "petrus").personaggi.lia.di, "petrus");
  assert.equal(assegna(g, "fantasma", "rex"), g);
  assert.equal(archivia(g, "lia", true).personaggi.lia.archiviato, true);
  assert.equal("archiviato" in archivia(archivia(g, "lia", true), "lia", false).personaggi.lia, false);
  assert.equal("lia" in senzaPersonaggio(g, "lia").personaggi, false);
  assert.equal(senzaPersonaggio(g, "rex"), g, "una scheda scritta nel codice non si cancella: si archivia");
});

test("nome della campagna e nome-chiave di un personaggio nuovo", () => {
  assert.equal(conNome(normalizzaGruppo(null, BASE), "  Le cripte  ").nome, "Le cripte");
  assert.equal(conNome(normalizzaGruppo(null, BASE), "   ").nome, BASE.nome);
  assert.equal(nuovoId("Lia la Maga", []), "lia-la-maga");
  assert.equal(nuovoId("Rex", ["rex"]), "rex-2");
  assert.equal(nuovoId("Rex", ["rex", "rex-2"]), "rex-3");
  assert.equal(nuovoId("???", []), "personaggio");
  assert.equal(nuovoId("Élan d'Ombra", []), "elan-d-ombra");
});

test("elenco pubblico: solo ciò che serve alla schermata d'ingresso, niente schede", () => {
  const g = conPersonaggio(normalizzaGruppo(null, BASE), "lia", LIA, "rex");
  const e = elencoPubblico(g, info);
  assert.equal(e.nome, BASE.nome);
  assert.deepEqual(e.tessere.map(t => t.accesso), ["rombosogliola", "petrus", "rex", "rex", "dm"]);
  assert.equal(JSON.stringify(e).includes('"def"'), false);
  assert.deepEqual(Object.keys(e.tessere[0]).sort(), ["accesso", "nome", "scheda", "sotto", "stemma"]);
});

test("l'ultimo personaggio in gioco non si mette via né si elimina: il master resterebbe senza Tavolo", () => {
  let g = normalizzaGruppo(null, BASE);
  ["rombosogliola", "ireena", "petrus"].forEach(k => { g = archivia(g, k, true); });
  assert.deepEqual(schedeDi(g, "dm"), ["rex"]);
  assert.equal(archivia(g, "rex", true), g, "l'ultimo resta in gioco");
  /* con un personaggio nato nell'app come unico rimasto: non si elimina, e nemmeno si mette via */
  let h = archivia(conPersonaggio(g, "lia", LIA, ""), "rex", true);
  assert.deepEqual(schedeDi(h, "dm"), ["lia"]);
  assert.equal(senzaPersonaggio(h, "lia"), h);
  assert.equal(archivia(h, "lia", true), h);
  /* rimettere in gioco si può sempre, e uno già messo via si può eliminare */
  assert.deepEqual(schedeDi(archivia(h, "rex", false), "dm"), ["rex", "lia"]);
  const messaVia = archivia(conPersonaggio(normalizzaGruppo(null, BASE), "lia", LIA, ""), "lia", true);
  assert.equal("lia" in senzaPersonaggio(messaVia, "lia").personaggi, false);
});

/* ---- l'ultimo elenco d'ingresso visto si ricorda sul telefono: la prova (?prova) e i dati veri non si mescolano ---- */
test("ricordo dell'ingresso: la modalità di prova ha il suo, quella vera tiene la chiave di sempre", () => {
  assert.equal(chiaveRicordo("firebase"), "tavolo-ingresso", "chi usa già l'app non perde l'elenco ricordato");
  assert.notEqual(chiaveRicordo("locale"), chiaveRicordo("firebase"), "le tessere di prova non compaiono all'ingresso vero");
  assert.equal(chiaveRicordo(), "tavolo-ingresso");
});

/* ---- lo storico usa due nomi suoi (il bestiario e il gruppo): un personaggio non può prenderseli ---- */
test("nome-chiave di un personaggio: mai uno dei nomi riservati allo storico", () => {
  assert.equal(nuovoId("DM bestiario", []), "dm-bestiario-2", "chi si chiamasse così leggerebbe lo storico del bestiario");
  assert.equal(nuovoId("Campagna gruppo", []), "campagna-gruppo-2");
  assert.equal(STORICO_GRUPPO, "campagna-gruppo");
});

/* ---- il gruppo come va nell'archivio: con l'elenco dei nomi d'accesso, che le regole del database leggono ---- */
test("gruppo per l'archivio: accanto ci va l'elenco degli accessi, il master per primo", () => {
  const g = normalizzaGruppo(null, BASE), salvato = perArchivio(g);
  assert.deepEqual(salvato.accessi, ["dm", "rombosogliola", "petrus", "rex"]);
  assert.deepEqual(salvato.personaggi, g.personaggi, "il resto del gruppo non cambia");
  assert.equal("accessi" in g, false, "il gruppo che l'app usa resta com'era");
  assert.deepEqual(perArchivio(conGiocatore(g, { id: "luca", nome: "Luca" })).accessi, ["dm", "rombosogliola", "petrus", "rex", "luca"]);
});

/* ---- la copia che si salva prima di ogni modifica al gruppo dice che cosa stava per cambiare ---- */
test("copia del gruppo: il motivo racconta la modifica, così nello storico le righe non sono tutte uguali", () => {
  assert.equal(motivoCopia("Tao: lo gioca Dario"), "prima di «Tao: lo gioca Dario»");
  assert.equal(motivoCopia(""), "prima di una modifica al gruppo");
  assert.equal(motivoCopia(), "prima di una modifica al gruppo");
});
