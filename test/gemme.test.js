import test from "node:test";
import assert from "node:assert/strict";
import { aTre, gemme, RIQUADRO } from "../js/regole/gemme.js";

const vicine = (a, b, g) => Math.abs(a.x - b.x) / g.w + Math.abs(a.y - b.y) / g.h;   // due rombi si toccano quando arriva a 2

test("una gemma per ogni uso, fino a otto; oltre si scrive il numero", () => {
  for (let n = 1; n <= 8; n++) assert.equal(gemme(n).punti.length, n);
  assert.equal(gemme(0), null);
  assert.equal(gemme(9), null);
});

test("le gemme stanno in basso, uguali a destra e a sinistra: pari o dispari il medaglione resta in equilibrio", () => {
  const mezzo = RIQUADRO.w / 2;
  for (let n = 1; n <= 8; n++) {
    const { punti } = gemme(n);
    punti.forEach((p, i) => { const q = punti[n - 1 - i];
      assert.ok(Math.abs((p.x - mezzo) + (q.x - mezzo)) < 0.02, `${n} gemme: la ${i + 1}ª ha la sua gemella dall'altra parte`);
      assert.ok(Math.abs(p.y - q.y) < 0.02);
    });
    if (n % 2) assert.ok(Math.abs(punti[(n - 1) / 2].x - mezzo) < 0.02, `${n} gemme: quella di mezzo sta in mezzo`);
  }
});

test("la prima è a sinistra, come nelle losanghe in fila", () => {
  for (let n = 2; n <= 8; n++) { const { punti } = gemme(n); assert.ok(punti.every((p, i) => !i || p.x > punti[i - 1].x)); }
});

test("non si toccano fra loro e non escono dal riquadro", () => {
  for (let n = 1; n <= 8; n++) {
    const g = gemme(n);
    g.punti.forEach((p, i) => {
      if (i) assert.ok(vicine(p, g.punti[i - 1], g) > 2.4, `${n} gemme: la ${i} e la ${i + 1} si toccano`);
      assert.ok(p.x - g.w >= 0 && p.x + g.w <= RIQUADRO.w && p.y - g.h >= 0 && p.y + g.h <= RIQUADRO.h, `${n} gemme: la ${i + 1} esce dal riquadro`);
    });
  }
});

/* quante per fila, rilette dalle colonne: una fila nuova comincia quando la colonna torna indietro */
const file = n => aTre(n).reduce((v, c, i, l) => { if (!i || c <= l[i - 1]) v.push(0); v[v.length - 1]++; return v; }, []);
test("i medaglioni in file da tre: in fondo non ne resta mai uno da solo", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 10].map(file), [[1], [2], [3], [2, 2], [3, 2], [3, 3], [3, 2, 2], [3, 3, 2], [3, 3, 2, 2]]);
  assert.deepEqual(aTre(0), []);
});
test("le file corte stanno in mezzo: tanto vuoto a sinistra quanto a destra, sulle sei colonne", () => {
  assert.deepEqual(aTre(1), [3]);
  assert.deepEqual(aTre(2), [2, 4]);
  assert.deepEqual(aTre(5), [1, 3, 5, 2, 4]);
});
