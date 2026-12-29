/* Che cosa cambia nei numeri della scheda con una modifica: è ciò che si legge prima di confermare. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { normalizza } from "../js/regole/base.js";
import { conAggiunta } from "../js/regole/percorso.js";
import { cambiaAsi } from "../js/regole/aumenti.js";
import { confronta, inBreve } from "../js/regole/confronta.js";

const { rombosogliola: R, petrus } = PERSONAGGI;
const spada = { id: "w1", n: "Spada lunga", dice: [1, 8], t: "Taglienti", ab: "for", magic: 0 }, arco = { id: "w2", n: "Arco lungo", dice: [1, 8], t: "Perforanti", ab: "des", ranged: true };
const di = (P, extra = {}) => normalizza(P.def, extra);

test("Duellare: cambia i danni della spada, non quelli dell'arco", () => {
  const S = di(R, { styles: [], weapons: [spada, arco] }), v = confronta(R, S, conAggiunta(R, S, "stile", "Duellare"));
  assert.equal(v.length, 1); assert.equal(v[0].nome, "Spada lunga: danni");
  const n = t => +(t.match(/[+−]\d+$/) || ["0"])[0].replace("−", "-");
  assert.equal(n(v[0].a) - n(v[0].da), 2);
});
test("niente di cambiato: elenco vuoto", () => { const S = di(R); assert.deepEqual(confronta(R, S, { ...S, notes: "ciao" }), []); });
test("un'arma nuova non è un numero cambiato", () => {
  const S = di(R, { weapons: [spada] }); assert.deepEqual(confronta(R, S, { ...S, weapons: [spada, arco] }), []);
});
test("un talento con i punti ferita: si vedono anche quelli", () => {
  const S = di(petrus), v = confronta(petrus, S, cambiaAsi(S, null, { feat: "robusto" }));
  assert.deepEqual(v.map(x => x.nome), ["PF massimi"]); assert.equal(+v[0].a - +v[0].da, 2 * S.level);
});
test("la stessa differenza su tutti i tiri salvezza si dice una volta sola", () => {
  const S = di(R), N = { ...S, effetti: [...(S.effetti || []), { id: "x", nome: "Mantello", cosa: "ts", come: "piu", n: 1, dura: "sempre" }] };
  assert.deepEqual(confronta(R, S, N), [{ nome: "Tutti i tiri salvezza", da: "", a: "+1" }]);
});
test("le resistenze che arrivano e quelle che se ne vanno", () => {
  const S = di(R, { effetti: [{ id: "a", nome: "Anello", cosa: "res", testo: "Freddo", dura: "sempre" }] });
  const N = { ...S, effetti: [{ id: "b", nome: "Bastone", cosa: "res", testo: "Fuoco", dura: "sempre" }, { id: "c", nome: "Idolo", cosa: "res", testo: "Necrotico", dura: "sempre" }] };
  assert.deepEqual(confronta(R, S, N), [{ nome: "Resisti a", da: "", a: "fuoco e necrotico" }, { nome: "Non resisti più a", da: "", a: "freddo" }]);
  assert.equal(inBreve(confronta(R, S, N)), "Resisti a fuoco e necrotico, Non resisti più a freddo");
  assert.deepEqual(confronta(R, S, { ...S, effetti: [...S.effetti, { id: "d", nome: "Mantello", cosa: "res", testo: "freddo", dura: "sempre" }] }), [], "averla due volte non cambia niente");
});
test("inBreve: le prime cose, e quante altre", () => {
  const v = ["a", "b", "c", "d"].map(nome => ({ nome, da: "1", a: "2" }));
  assert.equal(inBreve(v.slice(0, 1)), "a da 1 a 2"); assert.equal(inBreve(v), "a da 1 a 2, b da 1 a 2 e altri 2 numeri");
  assert.equal(inBreve([{ nome: "Tutti i tiri salvezza", da: "", a: "+1" }]), "Tutti i tiri salvezza +1"); assert.equal(inBreve([]), "");
});
test("inBreve: se i nomi sono lunghi se ne dice una sola, l'avviso deve stare in due righe", () => {
  const v = ["Ascia da battaglia", "Ascia d'argento", "Lancia"].map(n => ({ nome: `${n}: danni`, da: "1d8+5", a: "1d8+7" }));
  assert.equal(inBreve(v), "Ascia da battaglia: danni da 1d8+5 a 1d8+7 e altri 2 numeri");
  assert.equal(inBreve(v.slice(0, 2)), "Ascia da battaglia: danni da 1d8+5 a 1d8+7 e un altro numero");
  assert.equal(inBreve(v, 3), "Ascia da battaglia: danni da 1d8+5 a 1d8+7, Ascia d'argento: danni da 1d8+5 a 1d8+7 e un altro numero", "nella finestra c'è più posto");
});
