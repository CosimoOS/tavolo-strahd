/* Quello che il master fa a tutto il gruppo in una volta: un riposo, l'ispirazione, danni e cure divisi. js/regole/insieme.js */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { clone } from "../js/regole/base.js";
import { cheTorna } from "../js/regole/riposo.js";
import { conIspirazione, daSegnare, dettoDivisi, dettoTutti, parteDi, rigaRiposo } from "../js/regole/insieme.js";

const C = PERSONAGGI.rombosogliola, P = PERSONAGGI.petrus;
const scheda = (Chi, altro = {}) => { const S = { ...clone(Chi.def), ...altro }; Chi.vediStato(S); return S; };

/* ---------- i riposi ---------- */
test("che cosa torna con un riposo, una voce per cosa: solo ciò che era stato speso", () => {
  assert.deepEqual(cheTorna(C, scheda(C, { ai: 1, re: 1, hp: 20 }), "breve"), ["Recuperare energie", "Azione impetuosa"], "i punti ferita, in quello breve, li decide chi gioca");
  assert.deepEqual(cheTorna(C, scheda(C), "breve"), []);
  const l = cheTorna(P, scheda(P, { slot1: 2, hp: 10, exh: 1 }), "lungo");
  assert.deepEqual([l[0], l[1], l.at(-1)], ["tutti i punti ferita", "gli slot incantesimo", "un livello di indebolimento in meno"]);
  assert.deepEqual(cheTorna(P, scheda(P), "lungo"), [], "chi è già a posto non recupera niente");
});
test("chiedere che cosa torna non tocca la scheda e non tira dadi", () => {
  const S = scheda(C, { ai: 1 }), prima = JSON.stringify(S); cheTorna(C, S, "lungo"); assert.equal(JSON.stringify(S), prima);
});
test("nell'elenco sta in una riga: poche cose per nome, le altre contate", () => {
  assert.equal(rigaRiposo([]), "Niente da recuperare");
  assert.equal(rigaRiposo(["Azione impetuosa"]), "Azione impetuosa");
  assert.equal(rigaRiposo(["tutti i punti ferita", "gli slot incantesimo", "Dadi vita"]), "Tutti i punti ferita, gli slot incantesimo e Dadi vita");
  assert.equal(rigaRiposo(["tutti i punti ferita", "gli slot incantesimo", "Dadi vita", "Indomito"]), "Tutti i punti ferita, gli slot incantesimo e altre 2 cose");
});
test("l'avviso dopo: per tutti, o per nome", () => {
  assert.equal(dettoTutti("Riposo breve", ["Ada", "Bruno"], 2), "Riposo breve per tutti");
  assert.equal(dettoTutti("Riposo lungo", ["Ada", "Bruno"], 3), "Riposo lungo: Ada e Bruno");
  assert.equal(dettoTutti("Ispirazione", ["Ada"], 1), "Ispirazione: Ada", "se nel gruppo c'è una persona sola si dice chi è");
});

/* ---------- l'ispirazione ---------- */
test("l'ispirazione: una in più, finché c'è posto", () => {
  assert.deepEqual(conIspirazione(C, scheda(C, { insp: 0 })), { insp: 1 });
  assert.deepEqual(conIspirazione(C, scheda(C, { insp: 3 })), { insp: 4 });
  assert.equal(conIspirazione(C, scheda(C, { insp: 4 })), null, "già al massimo");
  assert.equal(conIspirazione({ insp: false }, { insp: 0 }), null, "chi non la conta non la riceve");
});

/* ---------- danni e cure divisi ---------- */
test("tutto, metà (per difetto) o niente", () => {
  assert.deepEqual(["tutto", "meta", "niente"].map(x => parteDi(15, x)), [15, 7, 0]);
  assert.equal(parteDi(1, "meta"), 0); assert.equal(parteDi(9), 9, "se non si dice altro, tutto");
});
test("a chi si segna: a chi ne tocca, e una cura non a chi è già al massimo", () => {
  const chi = [{ id: "a", hp: 5, max: 11 }, { id: "b", hp: 11, max: 11 }, { id: "d", hp: 0, max: 11 }];
  assert.deepEqual(daSegnare(chi, "danno", 9, { a: "meta", d: "niente" }), [{ id: "a", n: 4 }, { id: "b", n: 9 }]);
  assert.deepEqual(daSegnare(chi, "cura", 9, {}), [{ id: "a", n: 9 }, { id: "d", n: 9 }]);
  assert.deepEqual(daSegnare(chi, "danno", 0, {}), [], "senza numero non si segna niente");
});
test("l'avviso dei danni divisi: chi ne prende quanti", () => {
  const r = (nome, n, prima, dopo, x = {}) => ({ nome, n, prima: { hp: prima, conc: "" }, dopo: { hp: dopo }, ...x });
  assert.equal(dettoDivisi("danno", [r("Ada", 14, 40, 26), r("Bruno", 14, 30, 16), r("Carla", 7, 20, 13)]), "Ada e Bruno −14 PF, Carla −7 PF");
  assert.equal(dettoDivisi("cura", [r("Ada", 10, 5, 15)]), "Ada +10 PF");
});
test("chi cade, chi fallisce contro la morte e chi deve tirare per la concentrazione si legge lì", () => {
  const v = [{ nome: "Ada", n: 24, prima: { hp: 20, conc: "" }, dopo: { hp: 0 } }, { nome: "Bruno", n: 24, prima: { hp: 60, conc: "Benedizione" }, dopo: { hp: 36 } }];
  assert.equal(dettoDivisi("danno", v), "Ada e Bruno −24 PF · a terra: Ada · concentrazione da tirare: Bruno, CD 12");
  assert.equal(dettoDivisi("danno", [{ nome: "Ada", n: 4, prima: { hp: 0, conc: "" }, dopo: { hp: 0 }, fallimenti: 1 }]), "Ada −4 PF: fallimento contro la morte");
  assert.equal(dettoDivisi("danno", [{ nome: "Ada", n: 90, prima: { hp: 20, conc: "" }, dopo: { hp: 0 }, morto: true }]), "Ada −90 PF: danni mortali");
});
test("quando vale per tutti quelli appena detti, i nomi non si ripetono", () => {
  const r = (nome, n, prima, dopo) => ({ nome, n, prima: { hp: prima, conc: "" }, dopo: { hp: dopo } });
  assert.equal(dettoDivisi("danno", [r("Lupo 1", 99, 11, 0), r("Lupo 2", 99, 11, 0)]), "Lupo 1 e Lupo 2 −99 PF: a terra");
  assert.equal(dettoDivisi("cura", [r("Ada", 4, 0, 4)]), "Ada +4 PF: di nuovo in piedi");
  assert.equal(dettoDivisi("cura", [r("Ada", 4, 0, 4), r("Bruno", 4, 9, 13)]), "Ada e Bruno +4 PF · di nuovo in piedi: Ada");
  assert.equal(dettoDivisi("danno", [r("Lupo 1", 20, 11, 0), r("Lupo 2", 10, 4, 0)]), "Lupo 1 −20 PF, Lupo 2 −10 PF · a terra: Lupo 1 e Lupo 2", "con danni diversi, «a terra» in fondo sembrerebbe solo dell'ultimo");
});
