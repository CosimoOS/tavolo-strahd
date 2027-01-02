/* Le regole del database (firestore.rules), provate leggendo il file vero: chi può leggere e scrivere che cosa.
   Le modifiche al gruppo si costruiscono con le stesse funzioni che usa l'app: se un giorno l'app scrivesse in un altro modo, qui si vede.
   Tutto vale due volte: per la prima campagna, che sta dove è sempre stata, e per una nata dopo (campagne/miniera/…). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leggiRegole, permette } from "../strumenti/regole-firestore.js";
import { GRUPPO_BASE } from "../js/personaggi/index.js";
import { CAMPAGNA_BASE, cartaCampagna, cartaDi, conPersonaDi, nuovaCampagna, percorso } from "../js/regole/campagne.js";
import { assegna, conGiocatore, congeda, conPersona, conPersonaggio, conRitratto, conInizio, differenza, normalizzaGruppo, perArchivio, richiama, senzaGiocatore, senzaPersonaggio } from "../js/regole/gruppo.js";
import { conCampi } from "../js/regole/campi.js";
import { proponi } from "../js/regole/diario.js";

const R = leggiRegole(readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"));
const chi = (a, dominio = "example.com") => a ? { uid: a, token: { email: `${a}@${dominio}` } } : null;
const info = id => ({ nome: id, stemma: "R", sotto: "Guerriero" });
const SCHEDA = { name: "Lia", classe: "mago", def: { level: 1 } };

/* un archivio finto: una mappa percorso → documento, visto da una campagna */
function archivio(campagna, documenti) {
  const db = Object.fromEntries(Object.entries(documenti).map(([p, d]) => [percorso(campagna, p), d])), op = (a, metodo, p, dati) => permette(R, { db, auth: typeof a === "string" || !a ? chi(a) : a, metodo, percorso: percorso(campagna, p), dati });
  return {
    db, metti: (p, dati) => { db[percorso(campagna, p)] = dati; },
    legge: (a, p) => op(a, "get", p), elenca: (a, r) => op(a, "list", r + "/qualcosa"), cancella: (a, p) => op(a, "delete", p),
    scrive: (a, p, dati) => op(a, db[percorso(campagna, p)] === undefined ? "create" : "update", p, dati),
    aggiorna: (a, p, campi) => op(a, "update", p, conCampi(db[percorso(campagna, p)], campi)),
  };
}
const prima = () => normalizzaGruppo(null, GRUPPO_BASE);
const dopo = () => conPersonaggio(conPersonaggio(nuovaCampagna({ nome: "La miniera", master: "petrus", giocatori: ["rombosogliola", "rex"], nomi: {} }), "brina", SCHEDA, "rombosogliola"), "olmo", SCHEDA, "rex");
/* le due campagne: chi è il master, un giocatore con la sua scheda, un altro con la sua */
const CASI = [
  { nome: "prima campagna", campagna: CAMPAGNA_BASE, g: prima, master: "dm", io: "rombosogliola", mia: "ireena", altro: "rex", sua: "rex" },
  { nome: "campagna nata dopo", campagna: "miniera", g: dopo, master: "petrus", io: "rombosogliola", mia: "brina", altro: "rex", sua: "olmo" },
];
const conTutto = (c, g = c.g()) => archivio(c.campagna, {
  "campagna/gruppo": perArchivio(g), "campagna/impostazioni": { tasha: true }, [cartaDi(c.campagna)]: cartaCampagna(g, info),
  [`personaggi/${c.mia}`]: { hp: 1 }, [`personaggi/${c.sua}`]: { hp: 1 }, "dm/bestiario": { creature: [] },
  [`storico/${c.mia}/versioni/1`]: { t: 1 }, [`storico/${c.sua}/versioni/1`]: { t: 1 }, "storico/dm-bestiario/versioni/1": { t: 1 }, "accessi/rex": { lista: [] },
  /* la prima campagna c'è sempre: è lì che si guarda chi può crearne una nuova */
});
const perOgnuna = (titolo, f) => CASI.forEach(c => test(`${titolo} (${c.nome})`, () => f(c, conTutto(c))));

/* ---------- entrare ---------- */
perOgnuna("chi è nel gruppo legge le schede; gli altri niente", (c, a) => {
  for (const x of [c.master, c.io, c.altro]) { assert.equal(a.legge(x, `personaggi/${c.sua}`), true, x); assert.equal(a.legge(x, "campagna/gruppo"), true); assert.equal(a.legge(x, "campagna/impostazioni"), true); }
  for (const x of [null, "sconosciuto", chi(c.master, "altrove.com"), chi(c.io, "gmail.com"), { uid: "x", token: {} }]) {
    assert.equal(a.legge(x, `personaggi/${c.sua}`), false); assert.equal(a.scrive(x, `personaggi/${c.mia}`, { hp: 0 }), false); assert.equal(a.legge(x, "campagna/gruppo"), false);
    assert.equal(a.scrive(x, "campagna/gruppo", perArchivio(c.g())), false);
  }
});
perOgnuna("un giocatore tolto dal gruppo non legge più niente", c => {
  const a = conTutto(c, senzaGiocatore(c.g(), c.altro));
  assert.equal(a.legge(c.altro, `personaggi/${c.sua}`), false); assert.equal(a.scrive(c.altro, `personaggi/${c.sua}`, { hp: 0 }), false);
  assert.equal(a.legge(c.io, `personaggi/${c.sua}`), true);
});
test("la prima volta dopo l'aggiornamento il gruppo non c'è ancora: vale com'è sempre stato, e lo mette il master", () => {
  const a = archivio(CAMPAGNA_BASE, { "personaggi/rex": { hp: 1 } });
  assert.equal(a.legge("rex", "personaggi/rex"), true); assert.equal(a.scrive("rex", "personaggi/rex", { hp: 2 }), true);
  assert.equal(a.scrive("rombosogliola", "personaggi/ireena", { hp: 2 }), true); assert.equal(a.scrive("petrus", "personaggi/ireena", { hp: 2 }), false);
  assert.equal(a.scrive("rex", "campagna/gruppo", perArchivio(prima())), false); assert.equal(a.scrive("dm", "campagna/gruppo", perArchivio(prima())), true);
  assert.equal(a.scrive("dm", "pubblico/tavolo", {}), true);
});

/* ---------- le schede ---------- */
perOgnuna("ognuno scrive le sue schede, il master tutte", (c, a) => {
  assert.equal(a.scrive(c.io, `personaggi/${c.mia}`, { hp: 5 }), true); assert.equal(a.scrive(c.io, `personaggi/${c.sua}`, { hp: 5 }), false);
  assert.equal(a.scrive(c.master, `personaggi/${c.sua}`, { hp: 5 }), true); assert.equal(a.scrive(c.io, "personaggi/inventato", { hp: 5 }), false);
});
perOgnuna("una scheda congedata resta di chi la gioca", c => {
  const a = conTutto(c, congeda(c.g(), c.mia, { motivo: "rapita", dal: 1 }));
  assert.equal(a.legge(c.io, `personaggi/${c.mia}`), true); assert.equal(a.scrive(c.io, `personaggi/${c.mia}`, { hp: 5 }), true);
});

/* ---------- il gruppo ---------- */
perOgnuna("un giocatore scrive il suo nome, non quello degli altri", (c, a) => {
  const g = c.g(), prova = (a2, x, n) => a.aggiorna(a2, "campagna/gruppo", differenza(g, conPersona(g, x, n)));
  assert.equal(prova(c.io, c.io, "Ugo"), true); assert.equal(prova(c.io, c.altro, "Ugo"), false); assert.equal(prova(c.io, c.master, "Ugo"), false); assert.equal(prova(c.master, c.altro, "Ugo"), true);
  const con = conPersona(g, c.io, "Ugo"), b = conTutto(c, con);
  assert.equal(b.aggiorna(c.io, "campagna/gruppo", differenza(con, conPersona(con, c.io, ""))), true, "può anche toglierlo");
  assert.equal(b.aggiorna(c.io, "campagna/gruppo", { [`nomi.${c.io}`]: "x".repeat(31) }), false); assert.equal(b.aggiorna(c.io, "campagna/gruppo", { [`nomi.${c.io}`]: { a: 1 } }), false);
});
perOgnuna("un giocatore congeda e richiama i personaggi suoi, non quelli degli altri", (c, a) => {
  const g = c.g(), via = congeda(g, c.mia, { motivo: "rapita", dal: 1 });
  assert.equal(a.aggiorna(c.io, "campagna/gruppo", differenza(g, via)), true); assert.equal(a.aggiorna(c.altro, "campagna/gruppo", differenza(g, via)), false); assert.equal(a.aggiorna(c.master, "campagna/gruppo", differenza(g, via)), true);
  const b = conTutto(c, via);
  assert.equal(b.aggiorna(c.io, "campagna/gruppo", differenza(via, richiama(via, c.mia))), true); assert.equal(b.aggiorna(c.altro, "campagna/gruppo", differenza(via, richiama(via, c.mia))), false);
});
perOgnuna("un giocatore crea personaggi suoi", (c, a) => {
  const g = c.g(), mio = conPersonaggio(g, "lia", SCHEDA, c.io);
  assert.equal(a.aggiorna(c.io, "campagna/gruppo", differenza(g, mio)), true); assert.equal(a.aggiorna(c.altro, "campagna/gruppo", differenza(g, mio)), false, "non per conto di un altro");
  const b = conTutto(c, mio);
  assert.equal(b.scrive(c.io, "personaggi/lia", { level: 1 }), true, "e poi ne scrive la scheda"); assert.equal(b.scrive(c.altro, "personaggi/lia", { level: 1 }), false);
  assert.equal(b.aggiorna(c.io, "campagna/gruppo", differenza(mio, conPersonaggio(mio, "lia", { ...SCHEDA, name: "Lia la Rossa" }, c.io))), true, "due volte di seguito lo stesso personaggio");
});
perOgnuna("un giocatore mette e toglie il ritratto dei personaggi suoi; quelli delle creature restano al master", (c, a) => {
  const FOTO = `data:image/jpeg;base64,${"AbC9+/".repeat(20)}==`, g = c.g(), con = conRitratto(g, c.mia, FOTO), prova = (x, da, a2) => conTutto(c, da).aggiorna(x, "campagna/gruppo", differenza(da, a2));
  assert.equal(prova(c.io, g, con), true); assert.equal(prova(c.io, con, g), true); assert.equal(prova(c.altro, g, con), false); assert.equal(prova(c.master, g, con), true);
  assert.equal(a.scrive(c.master, "dm/ritratti", { "srd-lupo": FOTO }), true); assert.equal(a.scrive(c.io, "dm/ritratti", { "srd-lupo": FOTO }), false); assert.equal(a.legge(c.io, "dm/ritratti"), false);
});
perOgnuna("un giocatore non si prende, non regala e non cancella personaggi", c => {
  const g = conPersonaggio(c.g(), "lia", SCHEDA, c.altro), a = conTutto(c, g), prova = (chi, g2) => a.aggiorna(chi, "campagna/gruppo", differenza(g, g2));
  assert.equal(prova(c.io, assegna(g, "lia", c.io)), false); assert.equal(prova(c.altro, assegna(g, "lia", c.io)), false); assert.equal(prova(c.altro, senzaPersonaggio(g, "lia")), false);
  assert.equal(prova(c.io, conPersonaggio(g, "lia", SCHEDA, c.io)), false, "nemmeno sostituendolo con uno suo dallo stesso nome");
  for (const g2 of [assegna(g, "lia", c.io), senzaPersonaggio(g, "lia")]) assert.equal(prova(c.master, g2), true);
});
perOgnuna("due personaggi in una volta, o un nome riservato, no", (c, a) => {
  const g = c.g(), voce = { di: c.io, P: SCHEDA };
  assert.equal(a.aggiorna(c.io, "campagna/gruppo", { "personaggi.lia": voce, "personaggi.ada": voce, tocca: "lia" }), false);
  assert.equal(a.aggiorna(c.io, "campagna/gruppo", { "personaggi.lia": voce, [`personaggi.${c.sua}`]: voce, tocca: "lia" }), false);
  for (const k of ["dm-bestiario", "campagna-gruppo"]) assert.equal(a.aggiorna(c.io, "campagna/gruppo", { [`personaggi.${k}`]: voce, tocca: k }), false, k);
  assert.equal(a.aggiorna(c.io, "campagna/gruppo", { "personaggi.lia": voce }), false, "senza dire quale");
});
perOgnuna("il resto del gruppo lo cambia solo il master", (c, a) => {
  const g = c.g(), casi = [conGiocatore(g, { id: "marta", nome: "Marta" }), senzaGiocatore(g, c.altro), conInizio(g, "2026-03-14"), { ...g, nome: "Altro" }, { ...g, chiusa: true }];
  for (const g2 of casi) { assert.equal(a.aggiorna(c.io, "campagna/gruppo", differenza(g, g2)), false); assert.equal(a.aggiorna(c.master, "campagna/gruppo", differenza(g, g2)), true); }
  assert.equal(a.aggiorna(c.io, "campagna/gruppo", { master: c.io }), false); assert.equal(a.cancella(c.io, "campagna/gruppo"), false);
  assert.equal(a.scrive(c.io, "campagna/impostazioni", { salite: {} }), false); assert.equal(a.scrive(c.master, "campagna/impostazioni", { salite: {} }), true);
});

/* ---------- le campagne nuove ---------- */
test("chi è nel gruppo della prima campagna ne può creare un'altra, e ne è il master", () => {
  const g = nuovaCampagna({ nome: "Le cripte", master: "rex", giocatori: ["petrus"], nomi: {} });
  const a = archivio(CAMPAGNA_BASE, { "campagna/gruppo": perArchivio(prima()), "campagne/miniera/campagna/gruppo": perArchivio(dopo()) }), dove = "campagne/le-cripte/campagna/gruppo";
  assert.equal(a.scrive("rex", dove, perArchivio(g)), true); assert.equal(a.scrive("petrus", dove, perArchivio(g)), false, "non a nome di un altro"); assert.equal(a.scrive("sconosciuto", dove, perArchivio({ ...g, master: "sconosciuto" })), false);
  assert.equal(a.scrive("rex", "campagne/miniera/campagna/gruppo", perArchivio(g)), false, "non al posto di una che c'è già");
  assert.equal(a.scrive("rex", "campagne/tavolo/campagna/gruppo", perArchivio(g)), false, "«tavolo» è la prima campagna");
  assert.equal(a.scrive("rex", "pubblico/le-cripte", cartaCampagna(g, info)), false, "prima il gruppo, poi la carta");
  a.db[dove] = perArchivio(g);
  assert.equal(a.scrive("rex", "pubblico/le-cripte", cartaCampagna(g, info)), true); assert.equal(a.scrive("petrus", "pubblico/le-cripte", cartaCampagna(g, info)), false);
});
test("le campagne sono separate: chi è solo in una non vede l'altra", () => {
  const a = archivio(CAMPAGNA_BASE, { "campagna/gruppo": perArchivio(conGiocatore(prima(), { id: "marta" })), "campagne/miniera/campagna/gruppo": perArchivio(dopo()), "campagne/miniera/personaggi/olmo": { hp: 1 }, "campagne/miniera/dm/bestiario": {}, "dm/bestiario": {}, "personaggi/rex": { hp: 1 } });
  assert.equal(a.legge("marta", "personaggi/rex"), true); assert.equal(a.legge("marta", "campagne/miniera/personaggi/olmo"), false);
  assert.equal(a.legge("petrus", "campagne/miniera/dm/bestiario"), true); assert.equal(a.legge("petrus", "dm/bestiario"), false, "il master di una non legge i mostri dell'altra");
  assert.equal(a.legge("dm", "campagne/miniera/dm/bestiario"), false); assert.equal(a.legge("dm", "campagne/miniera/personaggi/olmo"), false); assert.equal(a.legge("rex", "campagne/inventata/personaggi/olmo"), false);
});
perOgnuna("la carta dell'ingresso si legge senza PIN; la scrive il master, un giocatore solo la sua voce", (c, a) => {
  const dove = cartaDi(c.campagna), g = conPersona(c.g(), c.io, "Ugo"), mia = conPersonaDi(a.db[dove], g, info, c.io);
  assert.equal(a.legge(null, dove), true); assert.equal(a.elenca(null, "pubblico"), true); assert.equal(a.scrive(null, dove, {}), false);
  assert.equal(a.scrive(c.master, dove, cartaCampagna(g, info)), true); assert.equal(a.scrive(c.io, dove, cartaCampagna(g, info)), true, "è cambiata solo la sua voce");
  assert.ok(mia); assert.equal(a.aggiorna(c.io, dove, mia), true); assert.equal(a.aggiorna(c.altro, dove, mia), false); assert.equal(a.aggiorna(c.io, dove, { nome: "Altro" }), false); assert.equal(a.cancella(c.io, dove), false);
});

/* ---------- il master, lo scontro, lo storico ---------- */
perOgnuna("i mostri li legge solo il master", (c, a) => {
  assert.equal(a.legge(c.master, "dm/bestiario"), true); assert.equal(a.scrive(c.master, "dm/campo", {}), true); assert.equal(a.legge(c.io, "dm/bestiario"), false); assert.equal(a.scrive(c.io, "dm/campo", {}), false); assert.equal(a.elenca(c.io, "dm"), false);
});
perOgnuna("nello scontro un giocatore fa avanzare solo il suo turno, e di uno", c => {
  const SC = { stato: "in corso", round: 2, turno: 0, ordine: [{ id: c.mia }, { id: c.sua }], campo: [] }, a = conTutto(c), dove = percorso(c.campagna, "scontro/attuale"), prova = (chi, campi) => a.aggiorna(chi, "scontro/attuale", campi);
  a.db[dove] = SC;
  assert.equal(a.legge(c.altro, "scontro/attuale"), true); assert.equal(prova(c.io, { turno: 1, round: 2 }), true); assert.equal(prova(c.altro, { turno: 1, round: 2 }), false); assert.equal(prova(c.io, { turno: 1, round: 3 }), false); assert.equal(prova(c.io, { turno: 1, round: 2, ordine: [] }), false);
  a.db[dove] = { ...SC, turno: 1 };
  assert.equal(prova(c.altro, { turno: 0, round: 3 }), true, "dopo l'ultimo si torna al primo"); assert.equal(prova(c.io, { turno: 0, round: 3 }), false); assert.equal(prova(c.master, { turno: 0, round: 2 }), true);
  a.db[dove] = { ...SC, stato: "tiri" }; assert.equal(prova(c.io, { turno: 1, round: 2 }), false);
});
perOgnuna("tiri d'iniziativa e attacchi: ognuno i suoi, gli esiti il master", c => {
  const a = conTutto(c), att = "scontro/attuale/attacchi/1", dove = percorso(c.campagna, att);
  assert.equal(a.scrive(c.io, `scontro/attuale/tiri/${c.mia}`, { tot: 12 }), true); assert.equal(a.scrive(c.io, `scontro/attuale/tiri/${c.sua}`, { tot: 12 }), false); assert.equal(a.elenca(c.io, "scontro/attuale/tiri"), true); assert.equal(a.elenca(c.io, "scontro/attuale/attacchi"), true);
  for (const stato of ["colpire", "ts", "cura"]) assert.equal(a.scrive(c.io, att, { pg: c.mia, stato }), true); assert.equal(a.scrive(c.io, att, { pg: c.mia, stato: "applicato" }), false); assert.equal(a.scrive(c.io, att, { pg: c.sua, stato: "colpire" }), false);
  a.db[dove] = { pg: c.mia, stato: "colpire" }; assert.equal(a.aggiorna(c.io, att, { stato: "colpito" }), false); assert.equal(a.aggiorna(c.master, att, { stato: "colpito" }), true); assert.equal(a.cancella(c.io, att), false);
  a.db[dove] = { pg: c.mia, stato: "colpito" }; assert.equal(a.aggiorna(c.io, att, { stato: "danni", danni: { tot: 5 } }), true); assert.equal(a.aggiorna(c.altro, att, { stato: "danni", danni: { tot: 5 } }), false); assert.equal(a.aggiorna(c.io, att, { stato: "danni", danni: { tot: 5 }, bersaglio: "x" }), false);
});
perOgnuna("un file mandato al master (js/consegne.js) lo leggono solo chi lo manda e il master; nessuno lo cambia dopo", (c, a) => {
  const mio = `storico/${c.mia}/versioni/consegna-1`, suo = `storico/${c.sua}/versioni/consegna-1`, file = { quando: 1, tipo: "oggetti", quanti: 1, file: {} };
  assert.equal(a.legge(c.io, mio), true, "si può chiedere se il numero è libero"); assert.equal(a.scrive(c.io, mio, file), true); assert.equal(a.scrive(c.io, suo, file), false); assert.equal(a.legge(c.io, suo), false);
  assert.equal(a.legge(c.master, mio), true); assert.equal(a.scrive(c.io, "dm/consegne", { viste: {} }), false); assert.equal(a.scrive(c.master, "dm/consegne", { viste: {} }), true);
});

perOgnuna("allo storico si aggiunge e basta: nemmeno il master lo cambia", (c, a) => {
  const mio = `storico/${c.mia}/versioni`, suo = `storico/${c.sua}/versioni`;
  for (const x of [c.io, c.master]) { assert.equal(a.scrive(x, `${mio}/2`, { t: 2 }), true); assert.equal(a.elenca(x, mio), true); assert.equal(a.scrive(x, `${mio}/1`, { t: 9 }), false); assert.equal(a.cancella(x, `${mio}/1`), false); }
  assert.equal(a.scrive(c.io, `${suo}/2`, { t: 2 }), false); assert.equal(a.elenca(c.io, suo), false); assert.equal(a.elenca(c.io, "storico/dm-bestiario/versioni"), false); assert.equal(a.elenca(c.master, "storico/dm-bestiario/versioni"), true); assert.equal(a.scrive(c.master, "storico/campagna-gruppo/versioni/2", {}), true);
});
perOgnuna("ultimi accessi: ognuno il suo, il master li legge tutti", (c, a) => {
  assert.equal(a.scrive(c.altro, `accessi/${c.altro}`, { lista: [] }), true); assert.equal(a.scrive(c.io, `accessi/${c.altro}`, { lista: [] }), false); assert.equal(a.legge(c.io, `accessi/${c.altro}`), false); assert.equal(a.legge(c.master, `accessi/${c.altro}`), true); assert.equal(a.scrive(c.master, `accessi/${c.master}`, { lista: [] }), true);
});
/* ---------- il Diario del gruppo ---------- */
const PROPOSTA = { titolo: "Il ponte", testo: "Siamo passati di notte.", spunto: "", t: 100, stato: "proposta" };
perOgnuna("il Diario lo leggono tutti quelli del gruppo e lo scrive solo il master", (c, a) => {
  assert.equal(a.scrive(c.master, "diario/1", { titolo: "x", testo: "y", t: 1 }), true);
  for (const x of [c.master, c.io, c.altro]) { assert.equal(a.legge(x, "diario/1"), true); assert.equal(a.elenca(x, "diario"), true); }
  for (const x of [c.io, c.altro, null, "sconosciuto"]) { assert.equal(a.scrive(x, "diario/2", { titolo: "x" }), false); assert.equal(a.cancella(x, "diario/1"), false); }
  for (const x of [null, "sconosciuto", chi(c.io, "gmail.com")]) { assert.equal(a.legge(x, "diario/1"), false); assert.equal(a.elenca(x, "diario"), false); }
});
perOgnuna("una proposta la firma chi la manda: nessuno la può mandare, leggere o cambiare al posto suo", (c, a) => {
  const mia = `proposte/${c.io}/voci/100`, sua = `proposte/${c.altro}/voci/100`;
  assert.equal(a.scrive(c.io, mia, PROPOSTA), true); assert.equal(a.scrive(c.io, sua, PROPOSTA), false); assert.equal(a.scrive(null, mia, PROPOSTA), false); assert.equal(a.scrive("sconosciuto", "proposte/sconosciuto/voci/1", PROPOSTA), false);
  a.metti(mia, PROPOSTA);
  assert.equal(a.legge(c.io, mia), true); assert.equal(a.legge(c.master, mia), true); assert.equal(a.legge(c.altro, mia), false);
  assert.equal(a.elenca(c.io, `proposte/${c.io}/voci`), true); assert.equal(a.elenca(c.master, `proposte/${c.io}/voci`), true); assert.equal(a.elenca(c.altro, `proposte/${c.io}/voci`), false);
  assert.equal(a.aggiorna(c.io, mia, { stato: "pubblicata" }), false, "non se la pubblica da solo"); assert.equal(a.aggiorna(c.io, mia, { testo: "altro" }), false);
  assert.equal(a.aggiorna(c.master, mia, { stato: "pubblicata" }), true); assert.equal(a.aggiorna(c.master, mia, { testo: "altro" }), false, "il master non cambia le parole di chi propone");
  assert.equal(a.cancella(c.io, mia), false);
});
perOgnuna("una proposta è fatta com'è fatta quella dell'app, e non è già pubblicata", (c, a) => {
  const p = altro => a.scrive(c.io, `proposte/${c.io}/voci/1`, { ...PROPOSTA, ...altro });
  assert.equal(p({}), true); assert.equal(p({ stato: "pubblicata" }), false); assert.equal(p({ da: c.altro }), false); assert.equal(p({ titolo: "" }), false); assert.equal(p({ testo: "x".repeat(2001) }), false); assert.equal(p({ spunto: 3 }), false);
  const { titolo, ...senza } = PROPOSTA; assert.equal(a.scrive(c.io, `proposte/${c.io}/voci/1`, senza), false);
});
perOgnuna("le proposte che scrive l'app rispettano queste regole", async (c, a) => {
  const scritte = []; await proponi({ transazione: async (ps, fn) => { scritte.push([ps[0], fn([null])[0].dati]); return true; } }, c.io, { titolo: "a".repeat(90), testo: "b".repeat(4000), spunto: "c".repeat(900) }, 100);
  assert.equal(a.scrive(c.io, ...scritte[0]), true);
});

test("tutto il resto è chiuso", () => {
  const a = conTutto(CASI[0]);
  for (const x of ["dm", "rex", null]) { assert.equal(a.legge(x, "altro/cosa"), false); assert.equal(a.scrive(x, "altro/cosa", {}), false); assert.equal(a.scrive(x, "campagne/miniera", {}), false); }
});

/* ---------- lo strumento che legge le regole ---------- */
test("lo strumento: errori, precedenze e regole ambigue", () => {
  const prova = (se, dati = { n: 1 }) => permette(leggiRegole(`rules_version = '2'; service cloud.firestore { match /databases/{d}/documents { function due(x) { let y = x + 1; return y == 2; } match /a/{id} { allow read: if ${se}; } } }`), { db: { "a/b": dati }, metodo: "get", percorso: "a/b" });
  assert.equal(prova("true || false && false"), true); assert.equal(prova("!(1 + 1 == 2)"), false); assert.equal(prova("due(resource.data.n)"), true); assert.equal(prova("id == 'b' && 'n' in resource.data"), true);
  assert.equal(prova("resource.data.manca == 1"), false, "un campo che manca nega"); assert.equal(prova("id == 'b' ? true : resource.data.manca"), true); assert.equal(prova("id.matches('b+') && !id.matches('a')"), true);
  assert.equal(prova("resource.data.diff({}).affectedKeys().hasOnly(['n', 'altro'])"), true); assert.equal(prova("get(/databases/$(d)/documents/a/$(id)).data.n == 1"), true); assert.equal(prova("exists(/databases/$(d)/documents/a/manca)"), false);
  assert.throws(() => prova("resource.data.manca == 1 || true"), /ambigua/); assert.throws(() => prova("due(1"), SyntaxError);
});
