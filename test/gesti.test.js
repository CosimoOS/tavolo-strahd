import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GESTI } from "../js/disegno/gesti.js";
globalThis.document ??= { addEventListener() {}, createElement: () => ({ getContext: () => null }) };
const { ico } = await import("../js/disegno/pezzi.js");

/* le voci del menu si leggono dal testo: js/telaio.js vuole una pagina vera */
const telaio = readFileSync(new URL("../js/telaio.js", import.meta.url), "utf8");
const figure = ["GIOCO", "MASTER"].flatMap(n => [...telaio.match(new RegExp(`export const ${n} = (\\[.*\\]);`))[1].matchAll(/\["[^"]+", "[^"]+", "([^"]+)"\]/g)].map(m => m[1]));

test("ogni icona del menu ha il suo gesto", () => {
  assert.equal(new Set(figure).size, 11);
  for (const f of figure) assert.ok(GESTI[f] && GESTI[f].length, f);
});

/* un giro intero è come stare fermi; la stella a quattro punte è uguale anche girata di un quarto */
const DRITTE = ["translateY(0) rotate(360deg)", "perspective(120px) rotateY(360deg) scale(1)", "rotate(90deg)"];
test("un gesto dura meno di mezzo secondo, e l'icona torna com'era", () => {
  for (const [nome, parti] of Object.entries(GESTI)) for (const { pose, ms } of parti) {
    assert.ok(ms >= 200 && ms <= 500, `${nome}: ${ms}`);
    const fine = pose.at(-1); assert.ok([fine.transform, fine.opacity].every(v => v === undefined || v === "none" || v === 1 || DRITTE.includes(v)), nome);
  }
});

test("si muovono solo posizione e trasparenza: il resto farebbe ridisegnare la pagina", () => {
  for (const [nome, parti] of Object.entries(GESTI)) for (const { pose } of parti) for (const p of pose)
    for (const k of Object.keys(p)) assert.ok(["transform", "opacity", "offset", "easing"].includes(k), `${nome}: ${k}`);
});

/* la voce scelta è la stessa icona, riempita: cambiando l'ordine dei pezzi di un disegno il gesto muoverebbe quelli sbagliati */
const pezzi = f => [...ico(f).matchAll(/<(path|rect|circle|line|polyline)[^>]*>/g)].map(m => m[0]);
test("i pezzi che un gesto muove ci sono nel disegno", () => {
  for (const f of figure) for (const { parti = [] } of GESTI[f]) assert.ok(Math.max(-1, ...parti) < pezzi(f).length, f);
  assert.match(pezzi("boccetta")[2], /M7 16h10/);
  assert.ok(pezzi("scontro")[0].startsWith("<polyline") && pezzi("scontro")[4].startsWith("<polyline"));
});
test("riempita, un'icona tiene i suoi particolari: stanno dopo la forma che li contiene, e dicono di essere incavi", () => {
  const incavi = { dadi: 4, zaino: 3, penna: 1, tavolo: 1, bestiario: 3, boccetta: 1, campagna: 1 };
  for (const f of figure) {
    const p = pezzi(f), i = p.map((x, k) => /class="incavo"/.test(x) ? k : -1).filter(k => k >= 0);
    assert.equal(i.length, incavi[f] || 0, f);
    if (i.length) assert.ok(i[0] > 0, `${f}: l'incavo sta sotto la forma piena, e non si vede`);
  }
});
