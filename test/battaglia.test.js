/* Test dello scontro a tutto schermo dei giocatori: quando c'è uno scontro il telefono mostra quello, e basta. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { schermoBattaglia, tornaAlloScontro, firmaPf } from "../js/regole/battaglia.js";

test("giocatore dentro lo scontro: niente barra delle sezioni, solo il pulsante per sbirciare la scheda", () => {
  assert.deepEqual(schermoBattaglia({ master: false, inScontro: true, vista: true }), { barra: false, voceScontro: false, sbircia: true });
});

test("giocatore che sbircia la scheda durante lo scontro: torna la barra, ma senza la voce Scontro", () => {
  assert.deepEqual(schermoBattaglia({ master: false, inScontro: true, vista: false }), { barra: true, voceScontro: false, sbircia: false });
});

test("giocatore senza scontro: la barra normale, senza la voce Scontro", () => {
  assert.deepEqual(schermoBattaglia({ master: false, inScontro: false, vista: false }), { barra: true, voceScontro: false, sbircia: false });
});

test("il master tiene sempre la sua barra con la voce Scontro", () => {
  assert.deepEqual(schermoBattaglia({ master: true, inScontro: true, vista: true }), { barra: true, voceScontro: true, sbircia: false });
});

/* sul computer c'è posto per tutto: la barra delle sezioni non sparisce mai */
test("computer, giocatore nello scontro: la barra resta, con la voce Scontro, e non serve il pulsante per sbirciare", () => {
  for (const vista of [true, false])
    assert.deepEqual(schermoBattaglia({ master: false, inScontro: true, vista, computer: true }), { barra: true, voceScontro: true, sbircia: false });
});

test("computer, giocatore senza scontro: niente voce Scontro", () => {
  assert.deepEqual(schermoBattaglia({ master: false, inScontro: false, vista: false, computer: true }), { barra: true, voceScontro: false, sbircia: false });
});

test("computer, master: una voce sola, «Tavolo», perché scontro e gruppo stanno uno accanto all'altro", () => {
  for (const inScontro of [true, false])
    assert.deepEqual(schermoBattaglia({ master: true, inScontro, vista: true, computer: true }), { barra: true, voceScontro: false, sbircia: false });
});

test("quando comincia il mio turno e sto guardando la scheda, il telefono torna allo scontro", () => {
  assert.equal(tornaAlloScontro({ mioTurno: true, eraMioTurno: false, vista: false }), true);
});

test("a turno già iniziato sono libero di guardare la scheda: non mi riporta indietro di continuo", () => {
  assert.equal(tornaAlloScontro({ mioTurno: true, eraMioTurno: true, vista: false }), false);
});

test("se sono già nello scontro, o non tocca a me, non c'è niente da fare", () => {
  assert.equal(tornaAlloScontro({ mioTurno: true, eraMioTurno: false, vista: true }), false);
  assert.equal(tornaAlloScontro({ mioTurno: false, eraMioTurno: false, vista: false }), false);
});

import { testoColpito } from "../js/regole/battaglia.js";

test("colpito: il numero dei danni, chi ti ha colpito e quanti PF ti restano", () => {
  assert.deepEqual(testoColpito({ da: "Lupo 1", n: 18, restano: 34, massimo: 52 }),
    { numero: "−18", frase: "Lupo 1 ti ha colpito", sotto: "Ti restano 34 PF su 52" });
});

test("colpito: chi gioca due personaggi legge il nome di quello colpito", () => {
  assert.equal(testoColpito({ da: "Lupo 1", n: 7, restano: 38, massimo: 45, nome: "Ireena" }).frase, "Lupo 1 ha colpito Ireena");
});

test("colpito e a zero: la finestra dice che sei a terra", () => {
  assert.equal(testoColpito({ da: "Lupo 1", n: 40, restano: 0, massimo: 52 }).sotto, "Sei a terra: 0 PF");
});

test("colpito: i PF segnati dal master dal suo Tavolo non hanno un colpevole, e si dice chi li ha tolti", () => {
  assert.deepEqual(testoColpito({ da: "", n: 7, restano: 45, massimo: 52 }), { numero: "−7", frase: "Hai perso 7 punti ferita", sotto: "Li ha segnati il master. Ti restano 45 PF su 52" });
  assert.equal(testoColpito({ da: "", n: 1, restano: 45, massimo: 52, nome: "Ireena" }).frase, "Ireena ha perso un punto ferita");
  assert.equal(testoColpito({ da: "", n: 60, restano: 0, massimo: 52 }).sotto, "Li ha segnati il master. Sei a terra: 0 PF");
});

test("scontro leggero: lo decide il master nelle regole del tavolo; se non dice niente lo scontro è completo", async () => {
  const { scontroLeggero } = await import("../js/regole/battaglia.js");
  assert.equal(scontroLeggero({}), false);
  assert.equal(scontroLeggero(undefined), false);
  assert.equal(scontroLeggero({ scontroLeggero: true }), true);
});

test("scontro leggero: restano i turni, spariscono azioni, reazioni e attacchi dall'app", async () => {
  const { partiScontro } = await import("../js/regole/battaglia.js");
  assert.deepEqual(partiScontro({ leggero: true }), { azioni: false, reazione: false, attacchiMaster: false, pfNemici: true });
  assert.deepEqual(partiScontro({ leggero: false }), { azioni: true, reazione: true, attacchiMaster: true, pfNemici: true });
});

/* ---- il tabellone del master segue i PF delle schede: si ridisegna solo quando cambiano i numeri che mostra ---- */
const schede = { rombo: { hp: 52, max: 52, temp: 0 }, petrus: { hp: 30, max: 38, temp: 5 } };
const pfDi = id => schede[id] || null;
const inCampo = [{ id: "rombo" }, { id: "lupo-1" }, { id: "petrus" }];

test("firma dei PF: uguale finché i PF delle schede in campo non cambiano", () => {
  assert.equal(firmaPf(inCampo, pfDi), firmaPf(inCampo, id => pfDi(id) && { ...pfDi(id) }));   // stessi numeri, oggetti nuovi
  assert.equal(firmaPf(inCampo, pfDi), "rombo:52/52+0|petrus:30/38+5");
});

test("firma dei PF: cambia quando un personaggio perde PF, ne recupera o prende temporanei", () => {
  const prima = firmaPf(inCampo, pfDi);
  assert.notEqual(firmaPf(inCampo, id => id === "rombo" ? { hp: 43, max: 52, temp: 0 } : pfDi(id)), prima);
  assert.notEqual(firmaPf(inCampo, id => id === "petrus" ? { hp: 30, max: 38, temp: 0 } : pfDi(id)), prima);
  assert.notEqual(firmaPf(inCampo, id => id === "rombo" ? { hp: 52, max: 46, temp: 0 } : pfDi(id)), prima);
});

test("firma dei PF: con lo stato di ognuno cambia anche quando qualcuno cade prono o segna un tiro contro la morte", () => {
  const sano = () => [], prono = id => id === "rombo" ? [{ testo: "prono", tono: "male" }] : [];
  assert.equal(firmaPf(inCampo, pfDi, sano), firmaPf(inCampo, pfDi));   // nessuno sta male: la firma di sempre
  assert.notEqual(firmaPf(inCampo, pfDi, prono), firmaPf(inCampo, pfDi, sano));
  assert.notEqual(firmaPf(inCampo, pfDi, id => id === "rombo" ? [{ testo: "a terra: 1 successo" }] : []), firmaPf(inCampo, pfDi, id => id === "rombo" ? [{ testo: "a terra" }] : []));
});

test("firma dei PF: chi non ha una scheda (i mostri) non conta, e senza scontro è vuota", () => {
  assert.equal(firmaPf([{ id: "lupo-1" }], pfDi), "");
  assert.equal(firmaPf(undefined, pfDi), "");
});

/* ---------- chi del gruppo può combattere ---------- */
import { delGruppo } from "../js/regole/battaglia.js";
const NOMI = { rex: "Rex", petrus: "Petrus", ireena: "Ireena", golem: "Golem" };
const persone = [
  { id: "dm", nome: "Fede", master: true, personaggi: ["golem"], congedati: [] },
  { id: "petrus", nome: "Eva", master: false, personaggi: ["petrus"], congedati: [] },
  { id: "rombosogliola", nome: "Ugo", master: false, personaggi: ["rombosogliola"], congedati: ["ireena"] },
];

test("Combattono i personaggi in gioco, anche quelli che tiene il master; chi è congedato no", () => {
  assert.deepEqual(delGruppo(persone, k => ({ ...NOMI, rombosogliola: "Rombosogliola" })[k]),
    [{ id: "petrus", nome: "Petrus", tipo: "scheda" }, { id: "rombosogliola", nome: "Rombosogliola", tipo: "scheda" }, { id: "golem", nome: "Golem", tipo: "scheda" }]);
});

test("Chi non ha ancora un personaggio entra con il suo nome, e il totale lo scrive il master", () => {
  assert.deepEqual(delGruppo([{ id: "ugo", nome: "Ugo", master: false, personaggi: [], congedati: [] }], k => NOMI[k]),
    [{ id: "ugo", nome: "Ugo", tipo: "manuale" }]);
});

test("Chi ha solo personaggi congedati non combatte: né loro né la persona al posto loro", () => {
  assert.deepEqual(delGruppo([{ id: "rex", nome: "Ugo", master: false, personaggi: [], congedati: ["rex"] }], k => NOMI[k]), []);
});

test("Una scheda che non si riesce a leggere si salta, e nessuno compare due volte", () => {
  assert.deepEqual(delGruppo([{ id: "a", nome: "A", personaggi: ["rex", "rotta"], congedati: [] }, { id: "dm", nome: "M", master: true, personaggi: ["rex"], congedati: [] }], k => NOMI[k]),
    [{ id: "rex", nome: "Rex", tipo: "scheda" }]);
});
