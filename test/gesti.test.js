import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GESTI } from "../js/disegno/gesti.js";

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
