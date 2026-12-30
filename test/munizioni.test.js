/* Test delle munizioni: regola della casa "munizioni comuni infinite", munizioni speciali per nome legate all'arma. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { scorte, usaMunizione, munizioneDi, aggiungiScorta, cambiaScorta, scortaDi, togliScorta } from "../js/regole/munizioni.js";
import { aggiungiAlloZaino, cambiaQuanti, mettiDaParte, righeZaino, rinominaOggetto, riprendi, togliDalloZaino } from "../js/regole/zaino.js";
import { impostaOpzioni, opzioni } from "../js/campagna.js";

const arco = { id: "w1", n: "Arco lungo", ranged: true, ammo: true };
const arcoArgento = { id: "w2", n: "Arco lungo", ranged: true, mun: "argento" };
const argento = { id: "argento", nome: "Frecce d'argento", n: 18 };

test("regola del tavolo: munizioni comuni infinite è accesa se il master non dice altro", () => {
  impostaOpzioni({});
  assert.equal(opzioni().munizioniInfinite, true);
  impostaOpzioni({ munizioniInfinite: false });
  assert.equal(opzioni().munizioniInfinite, false);
  impostaOpzioni({});
});

test("comuni infinite: non si contano e non si consumano", () => {
  const S = { weapons: [arco], ammo: 20, munizioni: [] };
  assert.deepEqual(scorte(S, true), []);
  assert.equal(usaMunizione(S, arco, true), null);
});

test("regola spenta: le comuni si contano e ogni tiro ne toglie una", () => {
  const S = { weapons: [arco], ammo: 20, munizioni: [] };
  assert.deepEqual(scorte(S, false), [{ id: "comuni", nome: "Munizioni", n: 20 }]);
  assert.deepEqual(usaMunizione(S, arco, false), { id: "comuni", nome: "Munizioni", restano: 19, cambia: { ammo: 19 } });
});

test("le munizioni speciali si contano sempre, ognuna con il suo nome", () => {
  const S = { weapons: [arcoArgento], ammo: 20, munizioni: [argento] };
  assert.deepEqual(scorte(S, true), [argento]);
  assert.deepEqual(usaMunizione(S, arcoArgento, true),
    { id: "argento", nome: "Frecce d'argento", restano: 17, cambia: { munizioni: [{ ...argento, n: 17 }] } });
});

test("finite le munizioni speciali: non si va sotto zero e l'app lo dice", () => {
  const S = { weapons: [arcoArgento], munizioni: [{ ...argento, n: 0 }] };
  assert.deepEqual(usaMunizione(S, arcoArgento, true), { id: "argento", nome: "Frecce d'argento", restano: 0, finite: true, cambia: {} });
});

test("ogni arma sa quale scorta usa e quante ne restano (per la scelta dell'arma nello scontro)", () => {
  const S = { weapons: [arco, arcoArgento], ammo: 20, munizioni: [argento] };
  assert.deepEqual(munizioneDi(S, arcoArgento, true), argento);
  assert.equal(munizioneDi(S, arco, true), null, "comuni infinite: niente da contare");
  assert.deepEqual(munizioneDi(S, arco, false), { id: "comuni", nome: "Munizioni", n: 20 });
  assert.equal(munizioneDi(S, { n: "Spada corta" }, false), null);
});

test("una scorta nuova prende un nome-chiave dal suo nome, senza doppioni", () => {
  const S = { munizioni: [{ id: "frecce-d-argento", nome: "Frecce d'argento", n: 3 }] };
  assert.deepEqual(aggiungiScorta(S, "Quadrelli +1", 6),
    { id: "quadrelli-1", munizioni: [...S.munizioni, { id: "quadrelli-1", nome: "Quadrelli +1", n: 6 }] });
  assert.equal(aggiungiScorta(S, "Frecce d'argento", 10).id, "frecce-d-argento-2");
  assert.equal(aggiungiScorta({}, "Frecce", -4).munizioni[0].n, 0, "mai sotto zero");
});

/* ---------- la stessa cosa nello zaino: un numero solo ---------- */
const inZaino = (n = 17) => ({ weapons: [arcoArgento], munizioni: [{ ...argento, n }, { id: "piu1", nome: "Freccia +1", n: 1 }], inv: ["Arco lungo", "18 frecce d'argento", "Freccia incantata +1", "Frecce ×20"], attuned: [] });
const righe = S => Object.fromEntries(righeZaino(S).map(r => [r.nome, r]));

test("le munizioni contate e quelle nello zaino sono le stesse: si riconoscono dal nome, comunque sia scritto", () => {
  const S = inZaino();
  assert.equal(scortaDi(S, "18 frecce d'argento").id, "argento"); assert.equal(scortaDi(S, "Freccia d'argento").id, "argento");
  assert.equal(scortaDi(S, "Freccia incantata +1").id, "piu1", "incantata o magica vuol dire +1: è la stessa freccia");
  assert.equal(scortaDi(S, "Frecce ×20"), null, "quelle comuni non sono d'argento"); assert.equal(scortaDi(S, "Arco lungo"), null); assert.equal(scortaDi({}, "Frecce"), null);
});
test("nello zaino si legge il numero della scorta, non quello scritto tempo fa; finite si dice", () => {
  const r = righe(inZaino(17)); assert.equal(r["Frecce d'argento"].n, 17); assert.equal(r["Frecce d'argento"].scorta, "argento");
  assert.equal(r["Frecce"].n, 20); assert.equal(r["Frecce"].scorta, "");
  const zero = righe(inZaino(0))["Frecce d'argento"]; assert.equal(zero.n, 0); assert.match(zero.sotto, /finite/);
});
test("un tiro ne toglie una da tutti e due i posti", () => {
  const S = inZaino(18), r = usaMunizione(S, arcoArgento, true), N = { ...S, ...r.cambia };
  assert.equal(r.restano, 17); assert.equal(N.munizioni[0].n, 17); assert.equal(N.inv[1], "frecce d'argento ×17"); assert.equal(S.inv[1], "18 frecce d'argento", "la scheda di partenza non si tocca");
});
test("più e meno nello zaino cambiano la scorta, fino a zero; per il resto si resta ad almeno uno", () => {
  const S = inZaino(2), uno = cambiaQuanti(S, 1, -1), N = { ...S, ...uno.campi };
  assert.equal(N.munizioni[0].n, 1); assert.equal(uno.t, N.inv[1]); assert.equal(righe({ ...N, ...cambiaQuanti(N, 1, -1).campi })["Frecce d'argento"].n, 0);
  const comuni = cambiaQuanti({ inv: ["Torcia"], attuned: [] }, 0, -1); assert.deepEqual(comuni.campi, { inv: ["Torcia"], attuned: [] }); assert.equal(comuni.t, "Torcia");
});
test("aggiungerne altre nello zaino le aggiunge alla scorta", () => {
  const S = inZaino(17), N = { ...S, ...aggiungiAlloZaino(S, "Frecce d'argento ×5").campi };
  assert.equal(N.munizioni[0].n, 22); assert.equal(righe(N)["Frecce d'argento"].n, 22); assert.equal(N.inv.length, 4, "non nasce una riga in più");
  assert.ok(!("munizioni" in aggiungiAlloZaino(S, "Torcia").campi), "le altre cose non toccano le scorte");
});
test("correggere la scorta, nel numero o nel nome, corregge anche lo zaino; e viceversa", () => {
  const S = inZaino(17), n = cambiaScorta(S, "argento", { nome: "Frecce d'argento", n: 9 }); assert.equal(righe(n)["Frecce d'argento"].n, 9); assert.equal(n.inv[1], "frecce d'argento ×9");
  const nome = cambiaScorta(S, "argento", { nome: "Frecce benedette", n: 17 }); assert.deepEqual([nome.munizioni[0].nome, nome.inv[1]], ["Frecce benedette", "Frecce benedette ×17"]); assert.equal(righe(nome)["Frecce benedette"].n, 17);
  const dalloZaino = rinominaOggetto(S, 1, "Frecce benedette"); assert.equal(dalloZaino.munizioni[0].nome, "Frecce benedette"); assert.equal(righe(dalloZaino)["Frecce benedette"].n, 17);
});
test("smettere di contarle lascia nello zaino quante ne restavano; finite, escono anche da lì", () => {
  const N = togliScorta(inZaino(17), "argento"); assert.equal(righe(N)["Frecce d'argento"].n, 17); assert.equal(righe(N)["Frecce d'argento"].scorta, "");
  assert.ok(!righe(togliScorta(inZaino(0), "argento"))["Frecce d'argento"]);
});
test("toglierle dallo zaino vuol dire non averne più; da parte, tornano quando si riprendono", () => {
  const S = inZaino(17), via = { ...S, ...togliDalloZaino(S, 1).campi }; assert.equal(via.munizioni[0].n, 0); assert.equal(via.munizioni[1].n, 1, "le altre restano");
  const parte = { ...S, ...mettiDaParte(S, { i: 1 }).campi }; assert.equal(parte.munizioni[0].n, 0);
  const torna = { ...parte, ...riprendi(parte, parte.daParte[0].id).campi }; assert.equal(torna.munizioni[0].n, 17); assert.equal(righe(torna)["Frecce d'argento"].n, 17);
  assert.ok(!("munizioni" in togliDalloZaino(S, 0).campi));
});
