import test from "node:test";
import assert from "node:assert/strict";
import { posti, segniPuliti, tocca, toccaScheda } from "../js/regole/losanghe.js";

test("si riempie solo la losanga toccata, in qualunque posto sia", () => {
  for (let i = 0; i < 4; i++) assert.deepEqual(posti(tocca(undefined, 0, 4, i), 1, 4), [i]);
  const due = tocca(tocca(undefined, 0, 4, 1), 1, 4, 3); assert.deepEqual(posti(due, 2, 4), [1, 3]);
});
test("toccandone una piena si svuota lei e basta", () => {
  assert.deepEqual(posti(tocca([0, 2, 3], 3, 4, 2), 2, 4), [0, 3]);
});
test("le schede di prima hanno solo il numero: si disegnano come sempre", () => {
  assert.deepEqual(posti(undefined, 2, 4), [2, 3]); assert.deepEqual(posti(undefined, 2, 4, true), [0, 1]);
  assert.deepEqual(posti(undefined, 9, 3), [0, 1, 2]); assert.deepEqual(posti(undefined, undefined, 3), []);
});
test("se il numero lo cambia l'app, quelle già segnate restano al loro posto", () => {
  assert.deepEqual(posti([0], 2, 4), [0, 3], "speso uno slot lanciando"); assert.deepEqual(posti([0, 2], 1, 4), [0], "ne è tornato uno: va via l'ultima segnata");
  assert.deepEqual(posti([5, 1, 1, "x"], 2, 3), [1, 2], "posti che non ci sono più, o doppi");
});
test("sulla scheda cambiano il conto e il posto, senza toccare le altre cose", () => {
  const S = { slot1: 1, re: 1, segni: { slot1: [0], re: [0] } }, N = toccaScheda(S, "slot1", 4, 2);
  assert.deepEqual(N, { slot1: 2, segni: { slot1: [0, 2], re: [0] } }); assert.deepEqual(S.segni.slot1, [0]);
  assert.deepEqual(toccaScheda({}, "insp", 4, 2, true), { insp: 1, segni: { insp: [2] } });
  assert.deepEqual(toccaScheda({ insp: 1 }, "insp", 4, 0, true), { insp: 0, segni: {} });
});
test("dopo un riposo i posti si dimenticano", () => {
  assert.deepEqual(segniPuliti({ slot1: 0, re: 1, segni: { slot1: [0, 2], re: [1], via: [0] } }), { re: [1] });
  assert.equal(segniPuliti({ slot1: 1 }), null); const S = { re: 1, segni: { re: [1] } }; assert.equal(segniPuliti(S), null, "niente da cambiare");
});
