/* Le scelte del passaggio di livello (js/regole/scelte.js): quali opzioni si mostrano, cosa fa ogni tocco,
   quando la scelta è completa e che valore finisce sulla scheda. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { aElenco, opzioniDi, quanteDi, tocca, completa, daSalvare, raccogli, attive, piuAvanti } from "../js/regole/scelte.js";

const chi = { abilita: ["Acrobazia", "Arcano", "Atletica", "Furtività", "Inganno", "Percezione"], competenti: ["Acrobazia", "Furtività", "Inganno"], maestrie: ["Furtività"] };
const una = { id: "preda", titolo: "Preda", opzioni: [{ id: "colosso", nome: "Uccisore di colossi" }, { id: "orde", nome: "Distruttore di orde" }] };
const due = { id: "metamagia", titolo: "Metamagia", quante: 2, opzioni: [{ id: "a", nome: "A" }, { id: "b", nome: "B" }, { id: "c", nome: "C" }] };
const maestria = { id: "maestria-1", tipo: "maestria", titolo: "Maestria", quante: 2 };

test("ciò che una sottoclasse porterà più avanti: un nome una volta sola, con tutti i suoi livelli", () => {
  const v = (nome, livello) => ({ nome, livello });
  assert.equal(piuAvanti([v("Magia meccanica", 3), v("Magia meccanica", 5), v("Bastione della legge", 6), v("Magia meccanica", 7)]), "Magia meccanica (3°, 5° e 7°), Bastione della legge (6°)");
  assert.equal(piuAvanti([v("Aura", 7)]), "Aura (7°)"); assert.equal(piuAvanti([v("Aura", 7), v("Aura", 7)]), "Aura (7°)"); assert.equal(piuAvanti([]), "");
});

test("una scelta semplice: un tocco la prende, un altro la cambia", () => {
  assert.equal(aElenco(una), false);
  const o = opzioniDi(una, chi);
  assert.deepEqual(o.map(x => x.id), ["colosso", "orde"]);
  assert.equal(completa(una, undefined, "", o), false);
  const v = tocca(una, undefined, "colosso", o);
  assert.equal(v, "colosso");
  assert.equal(tocca(una, v, "orde", o), "orde");
  assert.equal(completa(una, "orde", "", o), true);
  assert.equal(completa(una, "inventata", "", o), false, "un valore fuori elenco non vale");
  assert.equal(daSalvare(una, "orde", ""), "orde");
});

test("più opzioni insieme: si toccano e si tolgono, mai più di quante ne servono", () => {
  assert.equal(aElenco(due), true);
  const o = opzioniDi(due, chi);
  let v = tocca(due, undefined, "a", o);
  assert.deepEqual(v, ["a"]);
  assert.equal(completa(due, v, "", o), false);
  v = tocca(due, v, "b", o);
  assert.deepEqual(v, ["a", "b"]);
  assert.equal(completa(due, v, "", o), true);
  assert.deepEqual(tocca(due, v, "c", o), ["a", "b"], "la terza non entra finché non se ne toglie una");
  assert.deepEqual(tocca(due, v, "a", o), ["b"], "toccarla di nuovo la toglie");
  assert.deepEqual(daSalvare(due, ["a", "b"], ""), ["a", "b"]);
});

test("«un'altra opzione» (quante: 1): il tocco la sostituisce e si salva come elenco", () => {
  const c = { ...due, quante: 1 }, o = opzioniDi(c, chi);
  assert.deepEqual(tocca(c, ["a"], "b", o), ["b"]);
  assert.equal(completa(c, ["b"], "", o), true);
  assert.deepEqual(daSalvare(c, ["b"], ""), ["b"]);
});

test("maestria: solo le abilità in cui si ha competenza e non ancora la maestria, più ciò che la classe aggiunge", () => {
  assert.deepEqual(opzioniDi(maestria, chi).map(x => x.id), ["Acrobazia", "Inganno"]);
  const ladro = { ...maestria, anche: ["Arnesi da scasso"] };
  assert.deepEqual(opzioniDi(ladro, chi).map(x => x.nome), ["Acrobazia", "Inganno", "Arnesi da scasso"]);
  assert.deepEqual(opzioniDi(ladro, { ...chi, maestrie: ["Furtività", "Arnesi da scasso"] }).map(x => x.id), ["Acrobazia", "Inganno"]);
});

test("se le opzioni sono meno di quante ne servirebbero, bastano quelle che ci sono", () => {
  const poche = { ...chi, competenti: ["Furtività", "Inganno"] }, o = opzioniDi(maestria, poche);
  assert.deepEqual(o.map(x => x.id), ["Inganno"]);
  assert.equal(quanteDi(maestria, o), 1);
  assert.equal(completa(maestria, ["Inganno"], "", o), true);
  const nessuna = opzioniDi(maestria, { ...chi, competenti: ["Furtività"] });
  assert.equal(completa(maestria, undefined, "", nessuna), true, "niente tra cui scegliere: non blocca la salita");
  assert.equal(daSalvare(maestria, undefined, ""), null, "e non si salva niente");
});

test("abilità nuove: solo quelle senza competenza; l'elenco della classe vale finché basta", () => {
  const c = { id: "abilita-3", tipo: "abilita", titolo: "Tre abilità", quante: 2, tra: ["Arcano", "Inganno", "Percezione"] };
  assert.deepEqual(opzioniDi(c, chi).map(x => x.id), ["Arcano", "Percezione"]);
  const stretta = { ...c, tra: ["Arcano", "Inganno"] };
  assert.deepEqual(opzioniDi(stretta, chi).map(x => x.id), ["Arcano", "Atletica", "Percezione"], "se l'elenco non basta si sceglie tra tutte le altre");
  assert.deepEqual(opzioniDi({ ...c, tra: undefined }, chi).map(x => x.id), ["Arcano", "Atletica", "Percezione"]);
});

test("testo scritto a mano: vale quando c'è scritto qualcosa, e si salva ripulito", () => {
  const c = { id: "arcanum-6", tipo: "testo", titolo: "Arcanum mistico" };
  assert.equal(completa(c, undefined, "   ", []), false);
  assert.equal(completa(c, undefined, " Occhio arcano ", []), true);
  assert.equal(daSalvare(c, undefined, " Occhio  arcano "), "Occhio arcano");
});

test("sottoclasse: una di quelle scritte, oppure «altra» con il nome a mano", () => {
  const c = { id: "sottoclasse", tipo: "sottoclasse", titolo: "Archetipo", opzioni: [{ id: "campione", nome: "Campione" }, { id: "altra", nome: "Un'altra" }] };
  const o = opzioniDi(c, chi);
  assert.equal(completa(c, "campione", "", o), true);
  assert.equal(completa(c, "altra", "", o), false, "«altra» senza nome non basta");
  assert.equal(completa(c, "altra", "Maestro di battaglia", o), true);
  assert.equal(daSalvare(c, "altra", " Maestro di battaglia "), "Maestro di battaglia");
  assert.equal(daSalvare(c, "campione", "scritto per sbaglio"), "campione");
});

test("cambiare stile è facoltativo: non blocca e non si salva tra le scelte", () => {
  const c = { id: "versatilita", tipo: "cambio-stile", titolo: "Versatilità marziale" };
  assert.equal(completa(c, undefined, "", []), true);
  assert.equal(daSalvare(c, undefined, ""), null);
});

test("raccogli: le voci da scrivere sulla scheda, la sottoclasse a parte, e se manca ancora qualcosa", () => {
  const sotto = { id: "sottoclasse", tipo: "sottoclasse", titolo: "Origine", opzioni: [{ id: "draconica", nome: "Discendenza Draconica" }, { id: "altra", nome: "Un'altra" }] };
  const testo = { id: "arcanum-6", tipo: "testo", titolo: "Arcanum" };
  const cambio = { id: "versatilita", tipo: "cambio-stile", titolo: "Versatilità" };
  const elenco = [sotto, una, due, maestria, testo, cambio];
  const r = raccogli(elenco, { scelte: { sottoclasse: "draconica", preda: "orde", metamagia: ["a", "c"], "maestria-1": ["Acrobazia", "Inganno"], vecchia: "x" }, testi: { "arcanum-6": "Occhio arcano" } }, chi);
  assert.equal(r.completa, true);
  assert.equal(r.sottoclasse, "draconica");
  assert.deepEqual(r.voci, [{ id: "preda", valore: "orde" }, { id: "metamagia", valore: ["a", "c"] }, { id: "maestria-1", valore: ["Acrobazia", "Inganno"] }, { id: "arcanum-6", valore: "Occhio arcano" }],
    "solo le scelte di questo passaggio: niente sottoclasse, niente cambio di stile, niente scelte rimaste da prima");
  const m = raccogli(elenco, { scelte: { sottoclasse: "draconica", preda: "orde", metamagia: ["a"] }, testi: {} }, chi);
  assert.equal(m.completa, false);
  assert.deepEqual(m.mancano, ["Metamagia", "Maestria", "Arcanum"]);
});

test("una scelta che dipende da un'altra dello stesso passaggio sparisce quando non serve più", () => {
  const favorito = { id: "nemico-favorito", titolo: "Nemico favorito?", opzioni: [{ id: "no", nome: "No" }, { id: "si", nome: "Sì" }] };
  const prescelto = { id: "nemico-prescelto", titolo: "Nemico prescelto", opzioni: [{ id: "bestie", nome: "Bestie" }, { id: "draghi", nome: "Draghi" }], senza: ["nemico-favorito", "si"] };
  assert.deepEqual(attive([favorito, prescelto], {}).map(c => c.id), ["nemico-favorito", "nemico-prescelto"]);
  assert.deepEqual(attive([favorito, prescelto], { "nemico-favorito": "no" }).map(c => c.id), ["nemico-favorito", "nemico-prescelto"]);
  assert.deepEqual(attive([favorito, prescelto], { "nemico-favorito": "si" }).map(c => c.id), ["nemico-favorito"]);
  const r = raccogli([favorito, prescelto], { scelte: { "nemico-favorito": "si", "nemico-prescelto": "bestie" }, testi: {} }, chi);
  assert.equal(r.completa, true);
  assert.deepEqual(r.voci, [{ id: "nemico-favorito", valore: "si" }], "ciò che si era scelto prima di cambiare idea non si salva");
  assert.equal(raccogli([favorito, prescelto], { scelte: { "nemico-favorito": "no" }, testi: {} }, chi).completa, false);
});
