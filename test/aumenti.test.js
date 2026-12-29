/* Scegliere un aumento o un talento: lo stato della finestra, quando è completo, e la voce che finisce sulla scheda. */
import test from "node:test";
import assert from "node:assert/strict";
import { statoAsi, prontoAsi, voceAsi, riconosciAsi, cambiaAsi } from "../js/regole/aumenti.js";

const giro = v => voceAsi(statoAsi(v));

test("statoAsi: da una voce della scheda alla finestra e ritorno, senza perdere niente", () => {
  [{ abil: ["for", "cos"], step: 1 }, { abil: ["des"], step: 2 }, { abil: ["sag"], step: 1 }, { feat: "robusto" },
    { feat: "resiliente", scelta: "sag" }, { feat: "abile", abilita: ["Atletica", "Furtività", "Storia"] },
    { feat: "Marchio della Casata", testo: "Un trucchetto in più." }].forEach(v => assert.deepEqual(giro(v), v));
});
test("prontoAsi: due caratteristiche diverse, o una sola", () => {
  assert.equal(prontoAsi(statoAsi()), false);
  assert.equal(prontoAsi({ ...statoAsi(), mode: "two", sel: ["for"] }), false);
  assert.equal(prontoAsi({ ...statoAsi(), mode: "two", sel: ["for", "des"] }), true);
  assert.equal(prontoAsi({ ...statoAsi(), mode: "one", sel: ["for"] }), true);
  assert.equal(prontoAsi({ ...statoAsi(), mode: "uno", sel: ["for"] }), true);
});
test("prontoAsi: un talento aspetta ciò che chiede", () => {
  const t = (feat, piu = {}) => ({ ...statoAsi(), mode: "feat", feat, ...piu });
  assert.equal(prontoAsi(t("")), false);
  assert.equal(prontoAsi(t("robusto")), true);
  assert.equal(prontoAsi(t("resiliente")), false);
  assert.equal(prontoAsi(t("resiliente", { featAb: "sag" })), true);
  assert.equal(prontoAsi(t("tenace")), true, "una caratteristica sola: non c'è niente da scegliere");
  assert.equal(prontoAsi(t("abile", { abilita: ["Atletica"] })), false);
  assert.equal(prontoAsi(t("+")), false, "uno scritto a mano vuole almeno il nome");
  assert.equal(prontoAsi(t("+", { nome: "  " })), false);
  assert.equal(prontoAsi(t("+", { nome: "Marchio" })), true);
});
test("voceAsi: di un talento scritto a mano si tengono nome e testo puliti", () => {
  assert.deepEqual(voceAsi({ ...statoAsi(), mode: "feat", feat: "+", nome: "  Marchio   antico ", testo: " Vede al buio. " }), { feat: "Marchio antico", testo: "Vede al buio." });
});
test("voceAsi: scrivere a mano il nome di un talento dell'elenco è quel talento", () => {
  assert.deepEqual(voceAsi({ ...statoAsi(), mode: "feat", feat: "+", nome: "robusto", testo: "…" }), { feat: "robusto" });
  assert.deepEqual(voceAsi({ ...statoAsi(), mode: "feat", feat: "+", nome: "Allerta", testo: "" }), { feat: "allerta" });
});
test("riconosciAsi: un nome scritto a mano che è nell'elenco diventa quel talento, e chiede ciò che gli serve", () => {
  const a = { ...statoAsi(), mode: "feat", feat: "+", nome: " resiliente " }, b = riconosciAsi(a);
  assert.equal(b.feat, "resiliente"); assert.equal(prontoAsi(b), false);
  const mio = { ...a, nome: "Marchio" }; assert.equal(riconosciAsi(mio), mio);
});
test("cambiaAsi: nessuna voce resta scritta a metà (Firestore rifiuta undefined)", () => {
  const S = { level: 3, scores: { for: 10, des: 10, cos: 10, int: 10, sag: 10, car: 10 }, maxhp: 20, hp: 20, asi: [] };
  assert.deepEqual(cambiaAsi(S, null, { feat: "resiliente" }).asi, [{ level: 3, feat: "resiliente", mano: true }]);
});
