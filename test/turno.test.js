/* Test delle azioni del turno (Manuale del giocatore): Attacco extra, incantesimi, Azione impetuosa, bonus e reazione. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { statoTurno, dopoAttacco, dopoAzione, dopoRaggio, dopoBonus, conImpetuosa, giraAzione, giraBonus, impetuosaPronta, reazioneTornata, reazioneLibera, segnoReazione, chiaveTurno } from "../js/regole/turno.js";
import { togliDaOrdine, inserisciInOrdine } from "../js/regole/nemici.js";

const K = "s1:2:0", USI = { usate: 0, max: 1 };

test("Attacco extra: due attacchi, poi niente più attacchi", () => {
  let az = dopoAttacco(null, K, 2);
  let s = statoTurno(az, K, 2);
  assert.equal(s.prossimoAttacco, 2);
  assert.equal(s.puoAttaccare, true);
  assert.equal(s.puoAzione, false, "a metà dell'azione d'attacco non si lancia un incantesimo");
  az = dopoAttacco(az, K, 2);
  s = statoTurno(az, K, 2);
  assert.equal(s.puoAttaccare, false);
  assert.equal(s.puoAzione, false);
});

test("Azione impetuosa: solo quando gli attacchi sono finiti, poi altri due attacchi o un incantesimo", () => {
  let az = dopoAttacco(null, K, 2);
  assert.equal(impetuosaPronta(az, K, 2, USI), false, "resta ancora un attacco");
  az = dopoAttacco(az, K, 2);
  assert.equal(impetuosaPronta(az, K, 2, USI), true);
  az = conImpetuosa(az, K);
  assert.equal(impetuosaPronta(az, K, 2, USI), false, "una volta per turno");
  let s = statoTurno(az, K, 2);
  assert.equal(s.puoAttaccare, true);
  assert.equal(s.puoAzione, true);
  az = dopoAttacco(dopoAttacco(az, K, 2), K, 2);
  assert.equal(statoTurno(az, K, 2).puoAttaccare, false, "quattro attacchi e basta");
  assert.equal(impetuosaPronta(az, K, 2, { usate: 1, max: 1 }), false);
});

test("un incantesimo costa l'azione intera", () => {
  const az = dopoAzione(null, K);
  const s = statoTurno(az, K, 2);
  assert.equal(s.puoAttaccare, false);
  assert.equal(impetuosaPronta(az, K, 2, USI), true);
});

test("un turno nuovo riparte da zero", () => {
  const az = dopoBonus(dopoAzione(null, K), K);
  assert.equal(statoTurno(az, K).bonus, true);
  const nuovo = statoTurno(az, "s1:2:1");
  assert.equal(nuovo.bonus, false);
  assert.equal(nuovo.puoAttaccare, true);
  assert.equal(chiaveTurno({ id: "s1", round: 2, turno: 0 }), K);
  assert.equal(statoTurno({ chiave: K, azioni: 1, attacchi: 0 }, K).puoAttaccare, true, "conto della versione vecchia: si riparte");
});

test("i gettoni si girano a mano (eccezioni concesse dal master)", () => {
  let az = giraAzione(null, K);
  assert.equal(statoTurno(az, K).puoAttaccare, false);
  az = giraAzione(az, K);
  assert.equal(statoTurno(az, K).puoAttaccare, true);
  assert.equal(giraBonus(giraBonus(null, K), K).bonus, false);
});

test("la reazione torna all'inizio del proprio turno", () => {
  const usata = { scontro: "s1", round: 2, turno: 3 };
  assert.equal(reazioneTornata(usata, { round: 2, turno: 4 }, 1), false);
  assert.equal(reazioneTornata(usata, { round: 3, turno: 0 }, 1), false);
  assert.equal(reazioneTornata(usata, { round: 3, turno: 1 }, 1), true);
  assert.equal(reazioneTornata(usata, { round: 2, turno: 5 }, 5), true);
  assert.equal(reazioneLibera(usata, { id: "altro", round: 2, turno: 4, ordine: [] }, "x"), true);
  assert.equal(reazioneLibera(null, { id: "s1" }, "x"), true);
});

/* Un turno è di chi lo gioca, non del posto nella coda: quando un nemico cade la coda si accorcia, e il posto di tutti gli altri cambia. */
const CODA = ["lupo", "ada", "corvo", "bruno"].map((id, i) => ({ id, nome: id, tot: 20 - i, bonus: 0 }));
const scontro = (chi, round = 2, ordine = CODA) => ({ id: "s1", round, ordine, turno: ordine.findIndex(v => v.id === chi) });
const senza = (SC, id) => ({ ...SC, ...togliDaOrdine(SC, id) });

test("chi abbatte un nemico che stava prima nella coda è sempre nello stesso turno", () => {
  const prima = scontro("ada"), dopo = senza(prima, "lupo");
  assert.equal(dopo.turno, 0, "il posto cambia");
  assert.equal(chiaveTurno(dopo), chiaveTurno(prima), "il turno no");
  const az = dopoAttacco(null, chiaveTurno(prima), 2);
  assert.equal(statoTurno(az, chiaveTurno(dopo), 2).prossimoAttacco, 2, "il primo attacco resta fatto");
});

test("un nemico che muore nel proprio turno: per chi viene dopo comincia un turno nuovo", () => {
  const prima = scontro("corvo"), dopo = senza(prima, "corvo");
  assert.equal(dopo.ordine[dopo.turno].id, "bruno");
  assert.equal(dopo.turno, prima.turno, "il posto è lo stesso");
  assert.notEqual(chiaveTurno(dopo), chiaveTurno(prima), "il turno è di un altro");
});

test("i rinforzi che entrano più in alto non cambiano il turno di chi sta giocando", () => {
  const prima = scontro("ada"), dopo = { ...prima, ...inserisciInOrdine(prima, { id: "orso", nome: "orso", tot: 30, bonus: 0 }) };
  assert.equal(dopo.turno, 2);
  assert.equal(chiaveTurno(dopo), chiaveTurno(prima));
});

test("lo stesso personaggio, un round dopo: un altro turno", () => {
  assert.notEqual(chiaveTurno(scontro("ada", 3)), chiaveTurno(scontro("ada", 2)));
});

test("la reazione torna al proprio turno anche se nel frattempo la coda si è accorciata", () => {
  /* Bruno reagisce mentre gioca Ada: in questo round deve ancora giocare, e la reazione gli torna al suo turno di questo round */
  let SC = scontro("ada");
  const usata = segnoReazione(SC, "bruno");
  assert.equal(reazioneLibera(usata, SC, "bruno"), false);
  SC = senza(senza(SC, "lupo"), "corvo");
  assert.equal(reazioneLibera(usata, SC, "bruno"), false, "sta ancora giocando Ada");
  SC = { ...SC, turno: SC.turno + 1 };
  assert.equal(SC.ordine[SC.turno].id, "bruno");
  assert.equal(reazioneLibera(usata, SC, "bruno"), true, "tocca a Bruno");
  /* Ada reagisce nel turno del corvo: ha già giocato, le torna al round dopo */
  let dopo = scontro("corvo");
  const diAda = segnoReazione(dopo, "ada");
  dopo = senza(senza(dopo, "lupo"), "corvo");
  assert.equal(reazioneLibera(diAda, dopo, "ada"), false, "tocca a Bruno, stesso round");
  assert.equal(reazioneLibera(diAda, { ...dopo, turno: 0, round: 3 }, "ada"), true);
  /* usata nel proprio turno: torna al prossimo */
  const mia = segnoReazione(scontro("ada"), "ada");
  assert.equal(reazioneLibera(mia, scontro("ada"), "ada"), false);
  assert.equal(reazioneLibera(mia, scontro("ada", 3), "ada"), true);
});

test("Azione impetuosa: un Dardo con l'azione e un altro Dardo con l'azione in più (regola del master)", () => {
  let az = dopoAzione(null, K);                                   // primo Dardo caotico: un'azione intera
  assert.equal(statoTurno(az, K, 2).puoAzione, false);
  assert.equal(impetuosaPronta(az, K, 2, USI), true);
  az = conImpetuosa(az, K);
  assert.equal(statoTurno(az, K, 2).puoAzione, true, "con l'azione in più si può lanciare di nuovo");
  az = dopoAzione(az, K);                                         // secondo Dardo
  assert.equal(statoTurno(az, K, 2).puoAzione, false);
});

test("incantesimo con l'azione bonus: con l'azione, nello stesso turno, solo trucchetti (Manuale del giocatore)", async () => {
  const { puoIncantesimo } = await import("../js/regole/turno.js");
  let az = dopoBonus(null, K, { incantesimo: true });
  assert.equal(puoIncantesimo(az, K, { come: "azione", livello: 1 }), false);
  assert.equal(puoIncantesimo(az, K, { come: "azione", livello: 0 }), true, "un trucchetto sì");
  assert.equal(puoIncantesimo(dopoBonus(null, K), K, { come: "azione", livello: 1 }), true, "Recuperare energie non è un incantesimo");
});

test("incantesimo di livello con l'azione: poi niente incantesimi con l'azione bonus", async () => {
  const { puoIncantesimo } = await import("../js/regole/turno.js");
  const az = dopoAzione(null, K, { livello: 1 });
  assert.equal(puoIncantesimo(az, K, { come: "bonus", livello: 1 }), false);
  assert.equal(puoIncantesimo(dopoAzione(null, K, { livello: 0 }), K, { come: "bonus", livello: 1 }), true, "dopo un trucchetto sì");
  assert.equal(puoIncantesimo(null, K, { come: "bonus", livello: 1 }), true);
});

test("incantesimi a raggi (Deflagrazione occulta): un'azione sola, un raggio per volta, ognuno con il suo tiro", () => {
  const EB = "Deflagrazione occulta";
  let az = dopoRaggio(null, K, 3, EB), s = statoTurno(az, K, 1);
  assert.deepEqual([s.azioniLibere, s.puoAzione, s.puoAttaccare], [0, false, true], "l'azione è spesa, ma i raggi restano da tirare");
  assert.deepEqual(s.raggio, { nome: EB, n: 2, di: 3 });
  az = dopoRaggio(az, K, 3, EB);
  assert.deepEqual(statoTurno(az, K, 1).raggio, { nome: EB, n: 3, di: 3 });
  az = dopoRaggio(az, K, 3, EB); s = statoTurno(az, K, 1);
  assert.equal(s.raggio, null); assert.equal(s.puoAttaccare, false, "finiti i raggi, finita l'azione");
  assert.equal(statoTurno(dopoRaggio(null, K, 1, EB), K, 1).raggio, null, "un raggio solo è un'azione come le altre");
  /* un'azione d'attacco con le armi (Azione impetuosa) dopo i raggi non si confonde con loro */
  az = dopoAttacco(conImpetuosa(az, K), K, 2); s = statoTurno(az, K, 2);
  assert.equal(s.raggio, null); assert.equal(s.prossimoAttacco, 2);
  assert.equal(statoTurno(dopoAttacco(null, K, 2), K, 2).raggio, null, "chi attacca con le armi non ha raggi");
  /* il gettone Azione toccato a mano chiude i raggi rimasti */
  assert.equal(statoTurno(giraAzione(dopoRaggio(null, K, 3, EB), K), K, 1).raggio, null);
});

/* ---- chi di un gruppo ha già agito ---- */
test("chi ha agito: per creatura, per turno del gruppo, senza confondere i turni", async () => {
  const { haAgito, segnaAgito } = await import("../js/regole/turno.js");
  const scontro = (round, turno) => ({ id: "s1", round, turno, ordine: [{ id: "rex" }, { id: "gn1" }, { id: "gn3" }] }), K1 = chiaveTurno(scontro(1, 1));
  let a = {};
  assert.deepEqual(haAgito(undefined, "gn1", K1), [], "all'inizio nessuno");
  a = { ...a, gn1: segnaAgito(a, "gn1", K1, "n1", true) };
  assert.deepEqual(haAgito(a, "gn1", K1), ["n1"]);
  assert.deepEqual(segnaAgito(a, "gn1", K1, "n1", true).ids, ["n1"], "un doppio tocco non la conta due volte");
  a = { ...a, gn1: segnaAgito(a, "gn1", K1, "n2", true) };
  assert.deepEqual(haAgito(a, "gn1", K1), ["n1", "n2"]);
  a = { ...a, gn1: segnaAgito(a, "gn1", K1, "n1", false) };
  assert.deepEqual(haAgito(a, "gn1", K1), ["n2"], "annullare riguarda solo quella");
  /* un altro gruppo segna i suoi, poi si torna indietro: il primo ritrova i propri */
  a = { ...a, gn3: segnaAgito(a, "gn3", chiaveTurno(scontro(1, 2)), "n3", true) };
  assert.deepEqual(haAgito(a, "gn1", K1), ["n2"]);
  assert.deepEqual(haAgito(a, "gn1", chiaveTurno(scontro(2, 1))), [], "al round dopo si ricomincia");
  assert.deepEqual(haAgito(a, "gn1", chiaveTurno({ ...scontro(1, 1), id: "s2" })), [], "e in un altro scontro anche");
});
