/* Salire di livello e completare il 1° livello (js/regole/salita.js): cosa cambia sulla scheda. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { aZero, annuncio, cheArriva, comeSiUsa, completaPrimo, conTesto, numeriCambiati, pfDelLivello, primoDaFare, sali } from "../js/regole/salita.js";
import { livelloPrima } from "../js/regole/livelli.js";
import { normalizza } from "../js/regole/base.js";
import { PERSONAGGI } from "../js/personaggi/index.js";

const scheda = (extra = {}) => ({ level: 3, maxhp: 28, hp: 20, dv: 0, scores: { for: 16, des: 12, cos: 14, int: 10, sag: 10, car: 8 },
  styles: ["Difesa"], asi: [], scelte: [{ livello: 1, classe: "guerriero", id: "x", valore: "y" }], history: [], ...extra });
const passo = (extra = {}) => ({ id: "guerriero", nome: "Guerriero", livello: 4, dado: 10, pfMedia: 6, pfExtra: 0, asi: false, stile: false, novita: [], scelte: [], ...extra });

test("un livello in più: PF dalla media del dado più la Costituzione, e la scheda di prima non si tocca", () => {
  const S = scheda(), prima = JSON.stringify(S);
  const { stato, pf } = sali(S, passo(), {});
  assert.equal(pf, 8);
  assert.deepEqual([stato.level, stato.maxhp, stato.hp], [4, 36, 28]);
  assert.equal(JSON.stringify(S), prima, "la scheda di partenza resta com'era");
  assert.equal(pfDelLivello(S, passo()), 8, "l'anteprima dice lo stesso numero");
});

test("lo storico ricorda com'era la scheda, e «Annulla l'ultimo livello» la riporta lì", () => {
  const S = scheda(), { stato } = sali(S, passo(), { stile: "Duellare", voci: [{ id: "preda", valore: "orde" }], sottoclasse: "campione" });
  assert.equal(stato.history.length, 1);
  assert.deepEqual(stato.history[0], { level: 3, maxhp: 28, scores: S.scores, styles: ["Difesa"], asi: [], scelte: S.scelte, livelli: null, sottoclassi: null });
  const indietro = { ...stato, ...livelloPrima(stato) };
  assert.deepEqual([indietro.level, indietro.maxhp, indietro.hp, indietro.styles, indietro.scelte, indietro.sottoclassi], [3, 28, 20, ["Difesa"], S.scelte, null]);
});

test("lo storico tiene gli ultimi dieci livelli", () => {
  const S = scheda({ history: Array.from({ length: 10 }, (_, i) => ({ level: i })) });
  const { stato } = sali(S, passo(), {});
  assert.equal(stato.history.length, 10);
  assert.equal(stato.history[9].level, 3);
  assert.equal(stato.history[0].level, 1);
});

test("aumento dei punteggi: se sale la Costituzione i PF contano anche per i livelli già fatti", () => {
  const S = scheda({ scores: { for: 16, des: 12, cos: 15, int: 10, sag: 10, car: 8 } });
  const { stato, pf } = sali(S, passo({ asi: true }), { asi: { abil: ["cos", "for"], step: 1 } });
  assert.deepEqual([stato.scores.cos, stato.scores.for], [16, 17]);
  assert.equal(pf, 6 + 3 + 3, "media 6, Costituzione +3, e +1 per ognuno dei 3 livelli già fatti");
  assert.deepEqual(stato.asi, [{ level: 4, abil: ["cos", "for"], step: 1 }]);
  const venti = sali(scheda({ scores: { ...S.scores, for: 19 } }), passo({ asi: true }), { asi: { abil: ["for"], step: 2 } });
  assert.equal(venti.stato.scores.for, 20, "mai oltre 20");
});

test("talento: si segna con le sue scelte; Robusto dà 2 PF per ogni livello, anche quelli passati", () => {
  const { stato, pf } = sali(scheda(), passo({ asi: true }), { asi: { feat: "robusto" } });
  assert.deepEqual(stato.asi, [{ level: 4, feat: "robusto" }]);
  assert.equal(pf, 6 + 2 + 2 + 2 * 3);
  const dopo = sali(stato, passo({ livello: 5 }), {});
  assert.equal(dopo.pf, 6 + 2 + 2, "ai livelli dopo: 2 in più ogni volta");
});

test("talento con +1 a una caratteristica e competenze in più", () => {
  const { stato } = sali(scheda(), passo({ asi: true }), { asi: { feat: "osservatore", scelta: "sag", abilita: [] } });
  assert.equal(stato.scores.sag, 11);
  assert.deepEqual(stato.asi, [{ level: 4, feat: "osservatore", scelta: "sag" }]);
});

test("PF in più a ogni livello dalla razza o dalla sottoclasse", () => {
  assert.equal(sali(scheda(), passo({ pfExtra: 1 }), {}).pf, 9);
  assert.equal(pfDelLivello(scheda(), passo({ pfExtra: 1 })), 9);
});

test("stile nuovo, cambio di stile, scelte e sottoclasse finiscono sulla scheda", () => {
  const { stato } = sali(scheda({ sottoclassi: { ranger: "cacciatore" } }), passo(), {
    stile: "Duellare", cambio: { togli: "Difesa", metti: "Protezione" }, voci: [{ id: "metamagia", valore: ["a", "b"] }], sottoclasse: "campione" });
  assert.deepEqual(stato.styles, ["Protezione", "Duellare"]);
  assert.deepEqual(stato.scelte[1], { livello: 4, classe: "guerriero", id: "metamagia", valore: ["a", "b"] });
  assert.deepEqual(stato.sottoclassi, { ranger: "cacciatore", guerriero: "campione" });
  assert.deepEqual(stato.history[0].sottoclassi, { ranger: "cacciatore" });
});

test("multiclasse: i livelli per classe diventano quelli nuovi; chi ha una classe sola non li ha", () => {
  assert.deepEqual(sali(scheda(), passo({ id: "ladro", livello: 1 }), {}, { guerriero: 3, ladro: 1 }).stato.livelli, { guerriero: 3, ladro: 1 });
  assert.equal("livelli" in sali(scheda(), passo(), {}).stato, false);
});

test("completare il 1° livello: entrano solo le scelte, il livello resta e lo storico pure", () => {
  const S = { level: 1, maxhp: 8, hp: 5, scores: scheda().scores, styles: [], asi: [], scelte: [], history: [], daCompletare: true };
  const st = passo({ id: "stregone", livello: 1, pfMedia: 4, pfExtra: 2 });
  const { stato, pf } = completaPrimo(S, st, { stile: "Tiro", voci: [{ id: "antenato-draconico", valore: "rosso" }], sottoclasse: "draconica" }, 1);
  assert.equal(pf, 1, "solo i PF che dà la sottoclasse: quelli della razza c'erano già");
  assert.deepEqual([stato.level, stato.maxhp, stato.hp], [1, 9, 6]);
  assert.deepEqual(stato.history, []);
  assert.deepEqual(stato.styles, ["Tiro"]);
  assert.deepEqual(stato.scelte, [{ livello: 1, classe: "stregone", id: "antenato-draconico", valore: "rosso" }]);
  assert.deepEqual(stato.sottoclassi, { stregone: "draconica" });
  assert.equal(stato.daCompletare, false, "la fascia sparisce (false, non tolto: il valore di partenza tornerebbe)");
  assert.equal(S.daCompletare, true, "la scheda di partenza resta com'era");
});

test("completare il 1° livello senza sottoclasse e senza stile: si segnano solo le scelte", () => {
  const S = { level: 1, maxhp: 12, hp: 12, scores: scheda().scores, styles: [], asi: [], scelte: [], history: [], daCompletare: true };
  const { stato, pf } = completaPrimo(S, passo({ id: "ranger", livello: 1 }), { voci: [{ id: "terreno", valore: "foresta" }] });
  assert.equal(pf, 0);
  assert.equal(stato.maxhp, 12);
  assert.equal("sottoclassi" in stato, false);
  assert.deepEqual(stato.scelte, [{ livello: 1, classe: "ranger", id: "terreno", valore: "foresta" }]);
});

/* ---------- la carta di fine livello ---------- */
const foto = (extra = {}) => ({ maxhp: 60, ca: 22, P: 3, perAzione: 2, ini: 2, vel: "9 m", scores: { for: 20, des: 14, cos: 14, int: 11, sag: 10, car: 14 }, slot: [], ...extra });

test("la carta di fine livello dice i numeri cambiati, anche quelli che scendono", () => {
  const dopo = foto({ maxhp: 68, ca: 21, scores: { ...foto().scores, des: 15 } });
  assert.deepEqual(numeriCambiati(foto(), dopo), [["Punti ferita massimi", "60 → 68"], ["Classe Armatura", "22 → 21"], ["Destrezza", "14 → 15"]]);
  assert.deepEqual(numeriCambiati(foto(), foto({ P: 4, perAzione: 3, ini: 3, vel: "10,5 m" })), [["Bonus di competenza", "+3 → +4"], ["Attacchi per azione", "2 → 3"], ["Iniziativa", "+2 → +3"], ["Velocità", "9 m → 10,5 m"]]);
  assert.deepEqual(numeriCambiati(foto(), foto()), []);
});

test("gli slot nuovi partono da zero", () => {
  assert.deepEqual(numeriCambiati(foto({ slot: [{ liv: 1, max: 3 }] }), foto({ slot: [{ liv: 1, max: 4 }, { liv: 2, max: 2 }] })), [["Slot di 1° livello", "3 → 4"], ["Slot di 2° livello", "0 → 2"]]);
});

test("ciò che arriva si dice per nome; di una domanda si dice la risposta", () => {
  const st = passo({ novita: [["Aumento dei punteggi di caratteristica", "…"], ["Versatilità marziale (Tasha)", "…"], ["Azione impetuosa", "…"], ["Archetipo marziale", "…"]],
    scelte: [{ id: "sottoclasse", tipo: "sottoclasse", titolo: "Archetipo marziale" }, { id: "versatilita", tipo: "cambio-stile", titolo: "Versatilità marziale: cambiare uno stile?" }] });
  assert.deepEqual(cheArriva(st, { talenti: ["Robusto"], scelte: ["Campione"], cambio: { togli: "Difesa", metti: "Protezione" } }), ["Azione impetuosa", "Robusto", "Campione", "Protezione al posto di Difesa"]);
  assert.deepEqual(cheArriva(st, { cambio: { togli: "", metti: "" } }), ["Azione impetuosa"], "chi non cambia stile non ha niente di nuovo da quella domanda");
  assert.deepEqual(cheArriva(passo({ novita: [["Maestria", "…"]] }), { scelte: ["Maestria in Furtività e Storia"] }), ["Maestria in Furtività e Storia"]);
  assert.deepEqual(cheArriva(passo({ novita: [["Incantesimi", "…"]] }), { scelte: ["Duellare"], gia: "Duellare" }), ["Incantesimi"], "lo stile già messo a mano non è una cosa nuova");
});

test("la finestra annuncia per nome che cosa dà il livello dopo, stile e sottoclasse compresi", () => {
  const paladino = passo({ id: "paladino", nome: "Paladino", livello: 2, stile: true, novita: [["Incantesimi e Punizione divina", "…"]] });
  assert.deepEqual(annuncio(paladino), ["Al 2° livello da paladino", "Stile di combattimento, Incantesimi e Punizione divina"]);
  const giuramento = passo({ nome: "Paladino", livello: 3, novita: [["Salute divina", "…"]], scelte: [{ id: "sottoclasse", tipo: "sottoclasse", titolo: "Giuramento sacro" }] });
  assert.deepEqual(annuncio(giuramento), ["Al 3° livello da paladino", "Giuramento sacro, Salute divina"]);
});

test("l'annuncio non ripete la stessa cosa e non dice ciò che ritocca soltanto una scelta già fatta", () => {
  const collegio = passo({ nome: "Bardo", livello: 3, novita: [["Collegio bardico", "…"], ["Maestria", "…"]], scelte: [{ id: "sottoclasse", tipo: "sottoclasse", titolo: "Collegio bardico" }] });
  assert.equal(annuncio(collegio)[1], "Collegio bardico, Maestria");
  const campione = passo({ livello: 10, stile: true, novita: [["Stile di combattimento aggiuntivo", "…"]] });
  assert.equal(annuncio(campione)[1], "Stile di combattimento aggiuntivo");
  const quarto = passo({ livello: 4, asi: true, novita: [["Aumento dei punteggi di caratteristica", "…"], ["Versatilità marziale (Tasha)", "…"]] });
  assert.equal(annuncio(quarto)[1], "Aumento dei punteggi o talento");
  assert.equal(annuncio(passo({ nome: "Stregone", livello: 8, novita: [["Stregoneria versatile (Tasha)", "…"], ["Trucchetti versatili (Tasha)", "…"], ["Slot di 4° livello", "…"]] }))[1], "Slot di 4° livello");
});

test("l'annuncio si scrive bene: all'8° e all'11°, e tace quando non arriva niente", () => {
  const un = livello => annuncio(passo({ livello, novita: [["Elusione", "…"]] }))[0];
  assert.deepEqual([7, 8, 11, 18].map(un), ["Al 7° livello da guerriero", "All'8° livello da guerriero", "All'11° livello da guerriero", "Al 18° livello da guerriero"]);
  assert.equal(annuncio(passo({ livello: 15 })), null);
});

test("chi prende il paladino legge che lo stile arriva al livello dopo", () => {
  const C = PERSONAGGI.rombosogliola, S = normalizza(C.def, {}), primo = C.passo(S, "paladino");
  assert.ok(!primo.stile, "al 1° livello il paladino non ha ancora lo stile");
  const poi = C.passo(sali(S, primo, {}, C.livelliDopo(S, "paladino")).stato, "paladino");
  assert.deepEqual(annuncio(poi), ["Al 2° livello da paladino", "Stile di combattimento, Incantesimi e Punizione divina"]);
});

test("ciò che è arrivato si dice con che cosa fa: vale la prima fonte che lo conosce", () => {
  const livello = [["Attacco extra", "due attacchi con un'azione"], ["Stile di combattimento", "ne scegli uno"]], scheda = [["Duellare", "+2 ai danni con un'arma sola", { da: "scheda" }], ["Attacco extra", "un testo di prima"]];
  assert.deepEqual(conTesto(["Attacco extra", "Duellare", "Competenza in Furtività"], livello, scheda),
    [{ nome: "Attacco extra", testo: "due attacchi con un'azione" }, { nome: "Duellare", testo: "+2 ai danni con un'arma sola" }, { nome: "Competenza in Furtività", testo: "" }]);
});
test("un potere si riconosce anche se il nome porta una parentesi o il gruppo davanti", () => {
  assert.equal(conTesto(["Stile di combattimento: Duellare"], [["Duellare", "+2 ai danni"]])[0].testo, "+2 ai danni");
  assert.equal(conTesto(["Azione impetuosa"], [["Azione impetuosa (1/riposo)", "un'azione in più"]])[0].testo, "un'azione in più");
  assert.equal(conTesto(["Azione impetuosa"], [["Azione impetuosa", ""]], [["Azione impetuosa", "un'azione in più"]])[0].testo, "un'azione in più", "un testo vuoto non conta");
});

test("il 1° livello resta da completare finché c'è qualcosa da scegliere", () => {
  const C = (st = {}) => ({ classeId: "stregone", passo: (S, id) => { assert.equal(S.level, 0, "si parte da zero"); assert.equal(id, "stregone"); return passo({ stile: false, scelte: [], ...st }); } });
  const S = { level: 1, livelli: { stregone: 1 }, daCompletare: true }, scelta = { id: "antenato", titolo: "Antenato draconico", opzioni: [] };
  assert.equal(primoDaFare(C({ scelte: [scelta] }), S), true);
  assert.equal(primoDaFare(C({ stile: true }), S), true, "lo stile di combattimento è una scelta");
  assert.equal(primoDaFare(C(), S), false, "una classe che al 1° non chiede niente è già completa");
  assert.equal(primoDaFare(C({ scelte: [{ ...scelta, tipo: "cambio-stile" }] }), S), false, "cambiare uno stile si può sempre rimandare");
  assert.equal(primoDaFare(C({ scelte: [scelta] }), { ...S, daCompletare: false }), false);
  assert.deepEqual(aZero(S), { level: 0, livelli: null, daCompletare: true });
});

test("un potere nuovo dice subito che cosa costa usarlo, e poi che cosa fa", () => {
  assert.deepEqual(comeSiUsa("Azione e un uso di Forma selvatica, per 10 minuti: 8 PF temporanei; l'Alone è più forte. Finisce se li perdi."), { costo: "Azione e un uso di Forma selvatica, per 10 minuti", fa: "8 PF temporanei; l'Alone è più forte" });
  assert.deepEqual(comeSiUsa("Reazione, quando subisci danni: li dimezzi."), { costo: "Reazione, quando subisci danni", fa: "li dimezzi" });
  assert.deepEqual(comeSiUsa("Azione bonus: un attacco in più."), { costo: "Azione bonus", fa: "un attacco in più" });
  assert.deepEqual(comeSiUsa("Due attacchi quando usi l'azione di attacco."), { costo: "", fa: "Due attacchi quando usi l'azione di attacco." }, "uno che vale sempre non costa niente");
  assert.deepEqual(comeSiUsa(""), { costo: "", fa: "" });
});
test("la carta dice anche le risorse che crescono; una che nasce adesso sta già nella riga del suo potere", () => {
  assert.deepEqual(numeriCambiati(foto({ risorse: [{ nome: "Punti ki", max: 5 }] }), foto({ risorse: [{ nome: "Punti ki", max: 6 }, { nome: "Forma selvatica", max: 2 }] })), [["Punti ki", "5 → 6"]]);
});
