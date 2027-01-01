/* Test dell'altezza dello schermo: sull'iPhone, quando l'app è installata nella schermata Home, la pagina può
   risultare più corta dello schermo (di quanto è alta la fascia con l'orologio) e la barra in basso resta sollevata. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { altezzaPiena, scorriDi, titoloFinestra, righeTesto } from "../js/regole/schermo.js";

const iphone = { w: 402, h: 874 };

test("app installata sull'iPhone, pagina sotto l'orologio ma contata più corta di quella fascia: va coperta l'altezza dello schermo", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: iphone, finestra: { w: 402, h: 812 }, sopra: 62 }), 874);
});

test("iPhone che tiene la pagina sotto una fascia nera (non ci passa sotto): la finestra è davvero più corta, non si tocca niente", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: { w: 393, h: 852 }, finestra: { w: 393, h: 793 }, sopra: 0 }), null);
});

test("app installata e pagina già alta quanto lo schermo: resta l'altezza dello schermo (niente salti)", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: iphone, finestra: { w: 402, h: 874 }, sopra: 62 }), 874);
});

test("nel browser (non installata) non si tocca niente: lì le barre del browser occupano spazio vero", () => {
  assert.equal(altezzaPiena({ installata: false, schermo: iphone, finestra: { w: 402, h: 690 }, sopra: 0 }), null);
});

test("telefono girato: l'altezza da coprire è il lato corto dello schermo", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: iphone, finestra: { w: 874, h: 402 }, sopra: 0 }), 402);
});

test("finestra che non occupa tutto lo schermo (iPad diviso in due): non si tocca niente", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: { w: 1024, h: 1366 }, finestra: { w: 507, h: 1366 }, sopra: 24 }), null);
});

test("se manca più della fascia in alto non è questo difetto: non si tocca niente", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: iphone, finestra: { w: 402, h: 560 }, sopra: 62 }), null);
});

test("la pagina è contata più corta solo in parte (meno di una fascia intera): è lo stesso difetto, si copre lo schermo", () => {
  assert.equal(altezzaPiena({ installata: true, schermo: iphone, finestra: { w: 402, h: 832 }, sopra: 62 }), 874);
});

/* Il titolo della finestra (la linguetta del browser, il nome nell'elenco delle app aperte). */
const TITOLI = { scheda: "", magia: "Incantesimi", abilita: "Privilegi", zaino: "Zaino", scontro: "Scontro", tavolo: "Tavolo", bestiario: "Bestiario", altro: "Campagna" };

test("giocatore: il titolo è sempre il nome del suo personaggio, in qualunque pagina", () => {
  assert.equal(titoloFinestra({ master: false, sezione: "zaino", nome: "Rombosogliola", titoli: TITOLI }), "Rombosogliola");
  assert.equal(titoloFinestra({ master: false, sezione: "scontro", nome: "Rombosogliola", titoli: TITOLI }), "Rombosogliola");
});

test("master fuori dalle schede: il titolo è la sezione in cui si trova, non il nome di un personaggio", () => {
  assert.equal(titoloFinestra({ master: true, sezione: "tavolo", nome: "Rombosogliola", titoli: TITOLI }), "Tavolo");
  assert.equal(titoloFinestra({ master: true, sezione: "altro", nome: "Rombosogliola", titoli: TITOLI }), "Campagna");
  assert.equal(titoloFinestra({ master: true, sezione: "bestiario", nome: "Rombosogliola", titoli: TITOLI }), "Bestiario");
});

test("master che guarda la scheda di un giocatore: il titolo è il nome di quel personaggio", () => {
  assert.equal(titoloFinestra({ master: true, sezione: "scheda", nome: "Petrus", titoli: TITOLI }), "Petrus");
  assert.equal(titoloFinestra({ master: true, sezione: "abilita", nome: "Petrus", titoli: TITOLI }), "Petrus");
  assert.equal(titoloFinestra({ master: true, sezione: "azioni", nome: "Petrus", titoli: { ...TITOLI, azioni: "Azioni" } }), "Petrus");
});

test("senza un nome (scheda non ancora pronta) resta il nome dell'app", () => {
  assert.equal(titoloFinestra({ master: false, sezione: "scheda", nome: "", titoli: TITOLI }), "Il tavolo");
});

/* sul telefono, quando un tocco fa ridisegnare la pagina, il comando toccato deve restare sotto il dito */
test("sopra il comando toccato sparisce una carta: la pagina scorre di altrettanto e il comando resta dov'era", () => {
  assert.equal(scorriDi({ prima: { top: 400, bottom: 444 }, dopo: { top: 80, bottom: 124 }, finestra: 812, trascorsi: 30 }), -320);
});

test("sopra il comando toccato compare qualcosa: la pagina scorre in giù di quanto è alto", () => {
  assert.equal(scorriDi({ prima: { top: 200, bottom: 244 }, dopo: { top: 260, bottom: 304 }, finestra: 812, trascorsi: 30 }), 60);
});

test("il comando non c'è più, o non si è mosso: la pagina resta ferma", () => {
  assert.equal(scorriDi({ prima: { top: 400, bottom: 444 }, dopo: null, finestra: 812, trascorsi: 30 }), 0);
  assert.equal(scorriDi({ prima: { top: 400, bottom: 444 }, dopo: { top: 400.6, bottom: 444.6 }, finestra: 812, trascorsi: 30 }), 0);
});

test("il ridisegno arriva molto dopo il tocco (un aggiornamento di un altro): non è affare di quel tocco", () => {
  assert.equal(scorriDi({ prima: { top: 400, bottom: 444 }, dopo: { top: 80, bottom: 124 }, finestra: 812, trascorsi: 4000 }), 0);
});

test("il comando toccato era già fuori dallo schermo (la pagina è tornata in cima): non si insegue", () => {
  assert.equal(scorriDi({ prima: { top: 900, bottom: 944 }, dopo: { top: 80, bottom: 124 }, finestra: 812, trascorsi: 30 }), 0);
  assert.equal(scorriDi({ prima: { top: -90, bottom: -46 }, dopo: { top: 80, bottom: 124 }, finestra: 812, trascorsi: 30 }), 0);
});

test("un campo di testo si apre alto quanto basta per leggere quello che c'è già scritto", () => {
  assert.equal(righeTesto("", 2), 2, "vuoto: le righe di sempre");
  assert.equal(righeTesto(undefined, 3), 3);
  assert.equal(righeTesto("Il bersaglio cade prono", 2), 2);
  assert.equal(righeTesto("x".repeat(100), 2, 38), 3, "cento lettere, a 38 per riga");
  assert.equal(righeTesto("Difese: resiste al fuoco\nFiuto: vantaggio\n\nPassi leggeri: niente tracce", 3), 4, "contano anche gli a capo e le righe vuote");
  assert.equal(righeTesto("x".repeat(5000), 2), 12, "oltre un certo punto si scorre");
});
