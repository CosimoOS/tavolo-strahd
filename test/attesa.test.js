import { test } from "node:test";
import assert from "node:assert/strict";
import { appenaLibero } from "../js/regole/attesa.js";

/* un orologio finto: le attese si contano e si fanno scattare a mano */
function banco() {
  const attese = new Map(); let n = 0, libero = false;
  const chiedi = appenaLibero({ libero: () => libero, aspetta: fai => { attese.set(++n, fai); return n; }, lascia: id => attese.delete(id) });
  return { chiedi, attese, libera: si => { libero = si; }, scatta: () => { const fai = [...attese.values()]; attese.clear(); fai.forEach(f => f()); } };
}

test("se non c'è niente davanti si fa subito, senza lasciare attese", () => {
  const b = banco(), fatte = []; b.libera(true);
  b.chiedi(() => fatte.push("passa a Bruno"));
  assert.deepEqual(fatte, ["passa a Bruno"]); assert.equal(b.attese.size, 0);
});

test("con una finestra davanti si aspetta che si chiuda, poi si fa una volta sola", () => {
  const b = banco(), fatte = [];
  b.chiedi(() => fatte.push("passa a Bruno"));
  b.scatta(); b.scatta(); assert.deepEqual(fatte, []);
  b.libera(true); b.scatta(); b.scatta();
  assert.deepEqual(fatte, ["passa a Bruno"]); assert.equal(b.attese.size, 0);
});

test("una richiesta nuova prende il posto di quella che aspettava", () => {
  const b = banco(), fatte = [];
  b.chiedi(() => fatte.push("passa a Bruno")); b.chiedi(() => fatte.push("passa ad Ada"));
  assert.equal(b.attese.size, 1);
  b.libera(true); b.scatta();
  assert.deepEqual(fatte, ["passa ad Ada"]);
});

test("se intanto non serve più (il turno è passato oltre) non si fa niente", () => {
  const b = banco(), fatte = []; let suoTurno = true;
  b.chiedi(() => fatte.push("passa a Bruno"), () => suoTurno);
  suoTurno = false; b.libera(true); b.scatta();
  assert.deepEqual(fatte, []); assert.equal(b.attese.size, 0);
});
