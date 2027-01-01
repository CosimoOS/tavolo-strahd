/* Test del gruppo: le persone che giocano, i personaggi, di chi sono e chi adesso non gioca. Sono dati che si cambiano dall'app. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizzaGruppo, eMaster, accessi, schedeDi, congedati, persona, conPersona, chiama, persone, conGiocatore, senzaGiocatore, assegna, conPersonaggio,
  caduto, divisi, congeda, conRitratto, richiama, senzaPersonaggio, nuovoId, pulisciAccesso, conNome, conInizio, conChiusa, STORICO_GRUPPO, perArchivio, motivoCopia, differenza, puoCambiare } from "../js/regole/gruppo.js";
import { CANCELLA, conCampi } from "../js/regole/campi.js";

const BASE = { nome: "La maledizione di Strahd", master: "dm",
  giocatori: [{ id: "rombosogliola" }, { id: "petrus" }, { id: "rex" }], nomi: {},
  personaggi: { rombosogliola: { di: "rombosogliola" }, ireena: { di: "rombosogliola" }, petrus: { di: "petrus" }, rex: { di: "rex" } } };
const NOMI_PG = { rombosogliola: "Rombosogliola", ireena: "Ireena", petrus: "Petrus", rex: "Rex", lia: "Lia" };
const nomePg = id => NOMI_PG[id] || "";
const LIA = { id: "lia", name: "Lia", classe: "mago", stemma: "L-viola-scudo", def: { level: 1 } };
const base = () => normalizzaGruppo(null, BASE);

test("senza niente di salvato il gruppo è quello di partenza", () => {
  const g = base();
  assert.deepEqual(g, BASE);
  assert.notEqual(g, BASE, "è una copia: cambiarla non tocca la partenza");
  assert.deepEqual(normalizzaGruppo(undefined, BASE), BASE);
});

test("un gruppo salvato a metà si completa: i personaggi scritti nel codice non spariscono mai", () => {
  const g = normalizzaGruppo({ nome: "  Barovia  ", inizio: "2026-03-14", giocatori: [{ id: "rex" }, { id: "" }, null], nomi: { rex: " Dario ", dm: "" },
    personaggi: { rex: { di: "rex" }, lia: { di: "rex", P: LIA } } }, BASE);
  assert.equal(g.nome, "Barovia");
  assert.equal(g.inizio, "2026-03-14");
  assert.equal(g.master, "dm");
  assert.deepEqual(g.giocatori, [{ id: "rex" }]);
  assert.deepEqual(g.nomi, { rex: "Dario" }, "i nomi vuoti non si tengono");
  assert.deepEqual(Object.keys(g.personaggi).sort(), ["ireena", "lia", "petrus", "rex", "rombosogliola"]);
  assert.equal(g.personaggi.rombosogliola.di, "rombosogliola", "chi manca torna con il suo giocatore di partenza");
  assert.deepEqual(g.personaggi.lia.P, LIA);
  /* una voce senza scheda (né nel codice né nei dati) si scarta */
  assert.equal("fantasma" in normalizzaGruppo({ personaggi: { fantasma: { di: "rex" } } }, BASE).personaggi, false);
  assert.equal("inizio" in normalizzaGruppo({ inizio: "ieri" }, BASE), false, "una data che non è una data si scarta");
});

test("chi vede quali schede", () => {
  const g = assegna(conPersonaggio(base(), "lia", LIA, ""), "ireena", "rex");
  assert.equal(eMaster(g, "dm"), true); assert.equal(eMaster(g, "rex"), false);
  assert.deepEqual(accessi(g), ["dm", "rombosogliola", "petrus", "rex"]);
  assert.deepEqual(schedeDi(g, "dm"), ["rombosogliola", "ireena", "petrus", "rex", "lia"], "il master le vede tutte");
  assert.deepEqual(schedeDi(g, "rombosogliola"), ["rombosogliola"]);
  assert.deepEqual(schedeDi(g, "rex"), ["ireena", "rex"]);
  assert.deepEqual(schedeDi(g, "qualcuno"), []);
});

/* ---- la persona che gioca non è il personaggio ---- */
test("persona e personaggio: ognuno ha il suo nome", () => {
  let g = base();
  assert.equal(persona(g, "petrus"), "", "finché nessuno lo scrive, il nome della persona non c'è");
  g = conPersona(g, "petrus", "  Eva  ");
  assert.equal(persona(g, "petrus"), "Eva");
  assert.equal(persona(conPersona(g, "dm", "Bruno"), "dm"), "Bruno", "anche il master è una persona");
  assert.equal(conPersona(g, "petrus", "Eva"), g, "niente da cambiare: lo stesso gruppo");
  assert.equal(conPersona(g, "sconosciuto", "Ugo"), g, "solo chi fa parte del gruppo");
  assert.equal(persona(conPersona(g, "petrus", " "), "petrus"), "", "si può anche togliere");
  assert.equal(persona(conPersona(g, "petrus", "x".repeat(80)), "petrus").length, 30);
});

test("come si chiama chi entra, quando il nome della persona non c'è ancora", () => {
  let g = base();
  assert.equal(chiama(g, "petrus", nomePg), "Chi gioca Petrus");
  assert.equal(chiama(g, "rombosogliola", nomePg), "Chi gioca Rombosogliola e Ireena");
  assert.equal(chiama(g, "dm", nomePg), "Master");
  g = conGiocatore(conPersona(g, "petrus", "Eva"), { id: "marta" });
  assert.equal(chiama(g, "petrus", nomePg), "Eva");
  assert.equal(chiama(g, "marta", nomePg), "marta", "senza nome e senza personaggi resta il nome d'accesso");
});

/* ---- chi adesso non gioca: congedato, con la scheda al sicuro ---- */
test("le persone della campagna in una tabella: il master per primo, che cosa gioca ognuno, quando è entrato", () => {
  const g = congeda(conPersona(base(), "petrus", "Eva"), "ireena", { motivo: "rapita" });
  const v = persone(g, nomePg, [{ id: "dm", lista: [] }, { id: "petrus", lista: [{ t: 20, da: "iPhone" }, { t: 10, da: "Mac" }] }]);
  assert.deepEqual(v.map(x => x.id), ["dm", "rombosogliola", "petrus", "rex"]);
  assert.deepEqual(v[0], { id: "dm", nome: "Master", scritto: false, master: true, gioca: [], entrate: [] });
  assert.deepEqual(v[1], { id: "rombosogliola", nome: "Chi gioca Rombosogliola e Ireena", scritto: false, master: false, gioca: ["Rombosogliola"], entrate: [] }, "chi è congedato adesso non si gioca");
  assert.deepEqual(v[2], { id: "petrus", nome: "Eva", scritto: true, master: false, gioca: ["Petrus"], entrate: [{ t: 20, da: "iPhone" }, { t: 10, da: "Mac" }] });
  assert.equal(persone(g, nomePg)[2].entrate, null, "gli accessi non sono ancora arrivati");
});

test("congedare un personaggio: esce dal gioco con il suo motivo, e si richiama com'era", () => {
  const g = congeda(base(), "ireena", { motivo: " rapita ", dal: 1000 });
  assert.deepEqual(g.personaggi.ireena, { di: "rombosogliola", congedo: { motivo: "rapita", dal: 1000 } });
  assert.deepEqual(schedeDi(g, "rombosogliola"), ["rombosogliola"], "chi la gioca non la trova più tra le sue schede");
  assert.deepEqual(schedeDi(g, "dm"), ["rombosogliola", "petrus", "rex"], "e nemmeno il master sul Tavolo");
  assert.deepEqual(congedati(g, "rombosogliola"), ["ireena"]);
  assert.deepEqual(congedati(g, "petrus"), []);
  assert.deepEqual(congedati(g, "dm"), ["ireena"], "il master vede tutti i congedati");
  const torna = richiama(g, "ireena");
  assert.deepEqual(torna.personaggi.ireena, { di: "rombosogliola" });
  assert.equal(richiama(torna, "ireena"), torna);
  assert.equal(congeda(g, "nessuno", {}), g);
  /* il congedo passa dall'archivio e torna uguale */
  assert.deepEqual(normalizzaGruppo(perArchivio(g), BASE).personaggi.ireena, g.personaggi.ireena);
});
test("si può congedare anche l'ultimo rimasto: il personaggio è morto e se ne fa un altro", () => {
  let g = base();
  ["rombosogliola", "ireena", "petrus", "rex"].forEach(k => { g = congeda(g, k, {}); });
  assert.deepEqual(schedeDi(g, "dm"), []);
  assert.deepEqual(congedati(g, "dm").length, 4);
});

test("giocatori: aggiungere, dare un nome, togliere", () => {
  let g = conGiocatore(base(), { id: "Marta!", nome: " Marta " });
  assert.deepEqual(g.giocatori.at(-1), { id: "marta" }); assert.equal(persona(g, "marta"), "Marta");
  g = conGiocatore(g, { id: "marta", nome: "Marta B." });
  assert.equal(g.giocatori.filter(x => x.id === "marta").length, 1, "lo stesso accesso non si aggiunge due volte: cambia il nome");
  assert.equal(persona(g, "marta"), "Marta B.");
  assert.equal(conGiocatore(g, { id: "dm", nome: "Finto" }), g, "non si può usare l'accesso del master");
  assert.equal(conGiocatore(g, { id: "", nome: "Senza" }), g);
  g = assegna(g, "rex", "marta");
  const senza = senzaGiocatore(g, "marta");
  assert.equal(senza.giocatori.some(x => x.id === "marta"), false);
  assert.equal(persona(senza, "marta"), "");
  assert.equal(senza.personaggi.rex.di, "", "le sue schede restano, senza giocatore");
});

test("accesso: solo lettere minuscole, numeri e trattini", () => {
  assert.equal(pulisciAccesso("  Marta Rossi "), "marta-rossi");
  assert.equal(pulisciAccesso("Élodie_99"), "elodie-99");
  assert.equal(pulisciAccesso("---"), "");
  assert.equal(pulisciAccesso("un-nome-davvero-molto-lungo-per-un-accesso").length <= 24, true);
});

test("personaggi: aggiungere, assegnare, cancellare", () => {
  const g0 = base();
  let g = conPersonaggio(g0, "lia", LIA, "rex");
  assert.deepEqual(g.personaggi.lia, { di: "rex", P: LIA });
  assert.equal("lia" in g0.personaggi, false, "il gruppo di prima non cambia");
  assert.equal(assegna(g, "lia", "nessuno").personaggi.lia.di, "", "un giocatore che non c'è vale nessuno");
  assert.equal(assegna(g, "lia", "petrus").personaggi.lia.di, "petrus");
  assert.equal(assegna(g, "fantasma", "rex"), g);
  assert.equal("lia" in senzaPersonaggio(g, "lia").personaggi, false);
  assert.equal(senzaPersonaggio(g, "rex"), g, "una scheda scritta nel codice non si cancella: si congeda");
});
test("anche il master può avere un personaggio suo", () => {
  assert.equal(conPersonaggio(base(), "lia", LIA, "dm").personaggi.lia.di, "", "resta senza giocatore: lo apre dal Tavolo");
});

test("nome, data d'inizio e fine della campagna", () => {
  assert.equal(conNome(base(), "  Le cripte  ").nome, "Le cripte");
  assert.equal(conNome(base(), "   ").nome, BASE.nome);
  assert.equal(conInizio(base(), "2026-03-14").inizio, "2026-03-14");
  assert.equal("inizio" in conInizio(conInizio(base(), "2026-03-14"), ""), false, "si può togliere");
  const g = base(); assert.equal(conInizio(g, "domani"), g); assert.equal(conInizio(g, "2026-02-31"), g, "una data che non esiste non si salva");
  assert.equal(conChiusa(g, true).chiusa, true); assert.equal("chiusa" in conChiusa(conChiusa(g, true), false), false);
  assert.equal(normalizzaGruppo(perArchivio(conChiusa(g, true)), BASE).chiusa, true);
});
test("nome-chiave di un personaggio nuovo", () => {
  assert.equal(nuovoId("Lia la Maga", []), "lia-la-maga");
  assert.equal(nuovoId("Rex", ["rex"]), "rex-2");
  assert.equal(nuovoId("Rex", ["rex", "rex-2"]), "rex-3");
  assert.equal(nuovoId("???", []), "personaggio");
  assert.equal(nuovoId("Élan d'Ombra", []), "elan-d-ombra");
});

/* ---- lo storico usa due nomi suoi (il bestiario e il gruppo): un personaggio non può prenderseli ---- */
test("nome-chiave di un personaggio: mai uno dei nomi riservati allo storico", () => {
  assert.equal(nuovoId("DM bestiario", []), "dm-bestiario-2", "chi si chiamasse così leggerebbe lo storico del bestiario");
  assert.equal(nuovoId("Campagna gruppo", []), "campagna-gruppo-2");
  assert.equal(STORICO_GRUPPO, "campagna-gruppo");
});

/* ---- il gruppo come va nell'archivio: con l'elenco dei nomi d'accesso, che le regole del database leggono ---- */
test("gruppo per l'archivio: accanto ci va l'elenco degli accessi, il master per primo", () => {
  const g = base(), salvato = perArchivio(g);
  assert.deepEqual(salvato.accessi, ["dm", "rombosogliola", "petrus", "rex"]);
  assert.deepEqual(salvato.personaggi, g.personaggi, "il resto del gruppo non cambia");
  assert.equal("accessi" in g, false, "il gruppo che l'app usa resta com'era");
  assert.deepEqual(perArchivio(conGiocatore(g, { id: "luca", nome: "Luca" })).accessi, ["dm", "rombosogliola", "petrus", "rex", "luca"]);
});

test("il ritratto di un personaggio sta accanto a di chi è: si mette, si toglie, e resta quando lo si congeda", () => {
  const FOTO = `data:image/jpeg;base64,${"AbC9+/".repeat(20)}==`, g = conRitratto(base(), "ireena", FOTO);
  assert.equal(g.personaggi.ireena.ritratto, FOTO); assert.equal(base().personaggi.ireena.ritratto, undefined);
  assert.deepEqual(normalizzaGruppo(perArchivio(g), BASE), g, "e si rilegge com'era");
  const via = congeda(g, "ireena", { motivo: "rapita", dal: 5 }); assert.equal(via.personaggi.ireena.ritratto, FOTO); assert.equal(richiama(via, "ireena").personaggi.ireena.ritratto, FOTO);
  assert.equal(assegna(g, "ireena", "rex").personaggi.ireena.ritratto, FOTO);
  assert.deepEqual(conRitratto(g, "ireena", ""), base()); assert.equal(conRitratto(g, "nessuno", FOTO), g); assert.equal(conRitratto(g, "ireena", FOTO), g, "lo stesso di prima: niente da salvare");
  assert.equal(conRitratto(g, "ireena", "robaccia"), g); assert.equal("ritratto" in normalizzaGruppo({ personaggi: { ireena: { di: "rex", ritratto: "<script>" } } }, BASE).personaggi.ireena, false);
  assert.deepEqual(differenza(base(), g), { "personaggi.ireena": { di: "rombosogliola", ritratto: FOTO }, tocca: "ireena" });
});

/* ---- si salva solo ciò che cambia: due telefoni che toccano cose diverse non si cancellano a vicenda ---- */
test("differenza: solo i campi cambiati, con il personaggio toccato", () => {
  const g = base();
  assert.deepEqual(differenza(g, g), {});
  assert.deepEqual(differenza(g, conPersona(g, "rex", "Dario")), { "nomi.rex": "Dario" });
  assert.deepEqual(differenza(conPersona(g, "rex", "Dario"), g), { "nomi.rex": CANCELLA });
  assert.deepEqual(differenza(g, congeda(g, "ireena", { motivo: "rapita", dal: 5 })), { "personaggi.ireena": { di: "rombosogliola", congedo: { motivo: "rapita", dal: 5 } }, tocca: "ireena" });
  assert.deepEqual(differenza(g, conPersonaggio(g, "lia", LIA, "rex")), { "personaggi.lia": { di: "rex", P: LIA }, tocca: "lia" });
  const conLia = conPersonaggio(g, "lia", LIA, "rex");
  assert.deepEqual(differenza(conLia, g), { "personaggi.lia": CANCELLA, tocca: "lia" });
  const marta = differenza(g, conGiocatore(g, { id: "marta", nome: "Marta" }));
  assert.deepEqual(marta, { giocatori: [{ id: "rombosogliola" }, { id: "petrus" }, { id: "rex" }, { id: "marta" }], accessi: ["dm", "rombosogliola", "petrus", "rex", "marta"], "nomi.marta": "Marta" });
  assert.deepEqual(differenza(conInizio(g, "2026-03-14"), g), { inizio: CANCELLA });
});
test("applicare la differenza al documento salvato dà il gruppo nuovo", () => {
  const g = base(); let n = conPersonaggio(conPersona(congeda(g, "ireena", { motivo: "", dal: 1 }), "rex", "Dario"), "lia", LIA, "rex");
  n = conInizio(n, "2026-01-02");
  const doc = conCampi(perArchivio(g), differenza(g, n));
  assert.deepEqual(normalizzaGruppo(doc, BASE), n);
  const via = conCampi(doc, differenza(n, senzaPersonaggio(n, "lia")));
  assert.equal("lia" in via.personaggi, false);
});

/* ---- che cosa può cambiare un giocatore: il suo nome e i suoi personaggi (le stesse regole le controlla il database) ---- */
test("un giocatore cambia solo i personaggi suoi; il master tutti", () => {
  const g = base();
  assert.equal(puoCambiare(g, "rombosogliola", "ireena"), true);
  assert.equal(puoCambiare(g, "rombosogliola", "petrus"), false);
  assert.equal(puoCambiare(g, "dm", "petrus"), true);
  assert.equal(puoCambiare(g, "", "petrus"), false);
  assert.equal(puoCambiare(g, "rex", "nessuno"), false);
});

/* ---- la copia che si salva prima di ogni modifica al gruppo dice che cosa stava per cambiare ---- */
test("copia del gruppo: il motivo racconta la modifica, così nello storico le righe non sono tutte uguali", () => {
  assert.equal(motivoCopia("Tao: lo gioca Dario"), "prima di «Tao: lo gioca Dario»");
  assert.equal(motivoCopia(""), "prima di una modifica al gruppo");
  assert.equal(motivoCopia(), "prima di una modifica al gruppo");
});

test("chi è morto si tiene a parte da chi è solo via", () => {
  const g = congeda(congeda(base(), "ireena", { motivo: "morta", dal: 5 }), "rex", { motivo: "rapito" });
  assert.equal(caduto(g, "ireena"), true); assert.equal(caduto(g, "rex"), false); assert.equal(caduto(g, "petrus"), false); assert.equal(caduto(g, "nessuno"), false);
  assert.equal(caduto(congeda(g, "rex", { motivo: "mortalmente stanco" }), "rex"), false);
  assert.deepEqual(divisi(g, ["ireena", "rex"]), { via: ["rex"], caduti: ["ireena"] });
});
