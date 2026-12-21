/* Test dell'elenco degli incantesimi (regole libere): forma di ogni voce, copertura per classe e livello,
   e qualche fatto che non deve cambiare. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { INCANTESIMI, incantesimiDi, trucchettiDi, semprePronti, perNome } from "../js/classi/incantesimi.js";
import { INCANTESIMI_DRUIDO } from "../js/classi/druido.js";

const CLASSI = ["bardo", "chierico", "druido", "mago", "paladino", "ranger", "stregone", "warlock"];
const voce = n => INCANTESIMI.find(i => i.n === n);

test("ogni incantesimo ha nome, livello, testo breve e le classi che lo lanciano", () => {
  assert.ok(INCANTESIMI.length >= 240, `sono ${INCANTESIMI.length}`);
  for (const i of INCANTESIMI) {
    assert.ok(typeof i.n === "string" && i.n.trim() === i.n && i.n.length > 2, JSON.stringify(i));
    assert.ok(Number.isInteger(i.liv) && i.liv >= 0 && i.liv <= 9, i.n);
    assert.ok(typeof i.t === "string" && i.t.length >= 15 && i.t.length <= 240, `${i.n}: testo di ${String(i.t).length} caratteri`);
    assert.ok(Array.isArray(i.classi) && i.classi.length && i.classi.every(c => CLASSI.includes(c)), i.n);
    for (const k of ["conc", "rituale"]) assert.ok(i[k] === undefined || i[k] === true, `${i.n}: ${k}`);
  }
  assert.equal(new Set(INCANTESIMI.map(i => i.n)).size, INCANTESIMI.length, "nessun nome doppio");
});

test("ogni classe ha incantesimi a tutti i livelli che può lanciare", () => {
  for (const c of ["bardo", "chierico", "druido", "mago", "stregone", "warlock"])
    for (let l = 1; l <= 9; l++) assert.ok(incantesimiDi(c).filter(i => i.liv === l).length >= 3, `${c}, ${l}° livello`);
  for (const c of ["bardo", "chierico", "mago", "stregone"]) assert.ok(incantesimiDi(c).filter(i => i.liv === 1).length >= 10, c);
  assert.ok(incantesimiDi("warlock").filter(i => i.liv === 1).length >= 5);
  const minimi = { bardo: 8, chierico: 6, mago: 12, stregone: 12, warlock: 6 };
  for (const [c, n] of Object.entries(minimi)) assert.ok(trucchettiDi(c).length >= n, `trucchetti: ${c} ne ha ${trucchettiDi(c).length}`);
});

test("fatti che non devono cambiare", () => {
  assert.equal(voce("Palla di fuoco").liv, 3);
  assert.ok(["mago", "stregone"].every(c => voce("Palla di fuoco").classi.includes(c)));
  assert.equal(voce("Dardo incantato").liv, 1);
  assert.ok(["bardo", "chierico", "druido"].every(c => voce("Cura ferite").classi.includes(c)));
  assert.deepEqual(voce("Deflagrazione occulta").classi, ["warlock"]);
  assert.equal(voce("Deflagrazione occulta").liv, 0);
  assert.equal(voce("Benedizione").conc, true);
  assert.equal(voce("Individuazione del magico").rituale, true);
  assert.equal(voce("Desiderio").liv, 9);
  assert.equal(voce("Fiamma sacra").liv, 0);
  assert.match(voce("Scudo").t, /^Reazione/);
  assert.match(voce("Parola guaritrice").t, /^Azione bonus/);
});

test("gli incantesimi che la scheda del druido ha già si chiamano allo stesso modo", () => {
  for (const i of INCANTESIMI_DRUIDO) {
    const v = voce(i.n);
    assert.ok(v, `manca ${i.n}`);
    assert.equal(v.liv, i.liv, i.n);
    assert.ok(v.classi.includes("druido"), i.n);
  }
});

test("incantesimi sempre pronti: presi dall'elenco per nome", () => {
  const v = semprePronti(["Benedizione", "Cura ferite", "Uno che non esiste"]);
  assert.deepEqual(v.map(i => [i.n, i.giur]), [["Benedizione", true], ["Cura ferite", true]]);
  assert.deepEqual(perNome(["Cura ferite", "Benedizione"]).map(i => [i.n, i.giur]), [["Cura ferite", undefined], ["Benedizione", undefined]]);
});

test("gli incantesimi che le sottoclassi danno per nome ci sono tutti", () => {
  const VITA = ["Benedizione", "Cura ferite", "Ristorare inferiore", "Arma spirituale", "Faro di speranza", "Rinascita", "Interdizione alla morte", "Guardiano della fede", "Cura ferite di massa", "Rianimare morti"];
  const IMMONDO = ["Mani brucianti", "Comando", "Cecità/Sordità", "Raggio rovente", "Palla di fuoco", "Nube maleodorante", "Scudo di fuoco", "Muro di fuoco", "Colpo infuocato", "Santificare"];
  assert.deepEqual(perNome(VITA).map(i => i.liv), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.deepEqual(perNome(IMMONDO).map(i => i.liv), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
});

test("chi ci mette più di un'azione lo dice", () => {
  assert.equal(voce("Identificare").tempo, "1 minuto");
  assert.equal(voce("Trova famiglio").tempo, "1 ora");
  assert.equal(voce("Palla di fuoco").tempo, undefined);
  assert.equal(voce("Scudo").tempo, undefined, "la reazione si legge dal testo");
  assert.equal(voce("Arma spirituale").tempo, undefined, "l'azione bonus si legge dal testo");
  for (const i of INCANTESIMI) assert.ok(i.tempo === undefined || /^\d+ (minuto|minuti|ora|ore)$|^1 azione o 8 ore$/.test(i.tempo), `${i.n}: ${i.tempo}`);
});
