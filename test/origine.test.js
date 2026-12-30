/* «Da dove viene»: una classe, un archetipo, la razza, il background spiegati; e per ogni cosa della scheda chi la dà, da che livello, da quale manuale. */
import test from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, clone } from "../js/regole/base.js";
import { origineAbilita, origineGruppo, origineIncantesimo, origineKv, origineResistenze, origineRisorsa, origineTag, origineVoce } from "../js/regole/origine.js";

const { rombosogliola, petrus, rex, ireena } = PERSONAGGI;
const di = (P, x = {}) => { const S = { ...clone(P.def), ...x }; P.vediStato(S); return S; }, X = (P, S) => { P.vediStato(S); return calcola(P, S); };
const gruppo = (P, S, id) => { P.vediStato(S); return origineGruppo(P, S, id); }, nota = (g, k) => (g.note.find(n => n[0] === k) || [])[1];
const voce = (P, S, n) => { const g = P.gruppiPrivilegi(S.level, X(P, S), S).find(g => g.voci.some(v => v[0] === n)); return origineVoce(P, S, g, g.voci.find(v => v[0] === n)); };
const crea = (classe, sottoclasse, level = 20) => componi({ id: "p", name: "P", classe, sottoclasse, tags: ["Tiefling", "Accolito"], skills: [], kv: [], privilegi: [],
  def: { ...clone(rombosogliola.def), level, livelli: undefined, styles: [], asi: [], scelte: [], privilegi: [] } }, CLASSI, () => ({ tasha: true }));

test("il Campione: che cos'è, quando si sceglie, che cosa porta e quando", () => {
  const g = gruppo(rombosogliola, di(rombosogliola), "guerriero.campione");
  assert.equal(g.nome, "Campione"); assert.equal(g.che, "Archetipo marziale · Guerriero"); assert.match(g.testo, /Critici/);
  assert.equal(nota(g, "Si sceglie"), "al 3° livello da guerriero"); assert.equal(g.fonte, "Manuale del Giocatore");
  assert.deepEqual(g.livelli.map(l => [l.livello, l.ora]), [[3, true], [7, false], [10, false], [15, false], [18, false]]);
  assert.equal(g.riga.def.tipo, "sottoclasse", "da qui si cambia");
});

test("la classe: dado vita, tiri salvezza, competenze, i livelli senza le righe che contano solo gli incantesimi", () => {
  const g = gruppo(rombosogliola, di(rombosogliola), "guerriero");
  assert.equal(nota(g, "Dado vita"), "d10"); assert.equal(nota(g, "Tiri salvezza"), "Forza e Costituzione"); assert.match(nota(g, "Competenze"), /armature pesanti/);
  assert.equal(nota(g, "Archetipo marziale"), "Campione, dal 3° livello"); assert.equal(nota(g, "Come seconda classe"), "chiede Forza o Destrezza 13");
  const P = crea("bardo", "sapienza"), b = gruppo(P, di(P), "bardo");
  assert.ok(!b.livelli.some(l => /in più$|^Slot/.test(l.nome))); assert.equal(nota(b, "Incantesimi"), "con Carisma, dal 1° livello");
});

test("lo stile del paladino e del ranger arriva al 2° livello e si legge tra le cose della classe", () => {
  for (const [c, s] of [["paladino", "vendetta"], ["ranger", "cacciatore"]]) { const P = crea(c, s); assert.ok(gruppo(P, di(P), c).livelli.some(l => l.livello === 2 && l.nome === "Stile di combattimento"), c); }
});

test("una classe presa dopo: lo dice, e dà meno competenze", () => {
  const S = di(rombosogliola, { level: 7, livelli: { guerriero: 6, paladino: 1 } }), g = gruppo(rombosogliola, S, "paladino");
  assert.equal(nota(g, "Si sceglie"), "salendo di livello, dopo il guerriero"); assert.match(nota(g, "Tiri salvezza"), /restano quelli della prima/); assert.ok(!/pesanti/.test(nota(g, "Competenze")));
});

test("razza e background si riconoscono dalle etichette, anche al femminile", () => {
  assert.equal(gruppo(petrus, di(petrus), "razza").nome, "Elfo dei boschi"); assert.match(gruppo(petrus, di(petrus), "razza").testo, /Destrezza/);
  assert.equal(gruppo(ireena, di(ireena), "razza").nome, "Umana");
  const n = gruppo(rombosogliola, di(rombosogliola), "background"); assert.equal(n.nome, "Nobile"); assert.equal(nota(n, "Abilità"), "Storia e Persuasione");
  assert.equal(gruppo(rex, di(rex), "background").nome, "Background", "Rex non ce l'ha scritto: si dice che cos'è un background");
});

test("ogni gruppo della pagina ha la sua spiegazione, anche quelli scritti a mano", () => {
  const S = di(rombosogliola, { asi: [{ feat: "allerta", level: 4 }], privilegi: [["A", "x", "t:Doni oscuri"], ["B", "x", "altro"]] });
  for (const g of rombosogliola.gruppiPrivilegi(6, X(rombosogliola, S), S)) { const o = gruppo(rombosogliola, S, g.id); assert.ok(o && o.nome && o.testo, g.id); }
  assert.equal(gruppo(rombosogliola, S, "guerriero.campione").nome, "Campione"); assert.equal(gruppo(rombosogliola, S, "mago"), null, "una classe che non ha");
});

test("un privilegio dice chi lo dà, da che livello e da quale manuale", () => {
  const S = di(rombosogliola, { asi: [{ feat: "allerta", level: 6 }], privilegi: [["Dono", "x", "altro"]] });
  assert.deepEqual(voce(rombosogliola, S, "Critico migliorato"), { gruppo: "guerriero.campione", nome: "Campione", sotto: "Dal 3° livello da guerriero", fonte: "Manuale del Giocatore" });
  assert.equal(voce(rombosogliola, S, "Difesa").sotto, "Scelto al 1° livello da guerriero"); assert.equal(voce(rombosogliola, S, "Allerta").sotto, "Preso al 6° livello");
  assert.equal(voce(rombosogliola, S, "Dono").sotto, "Scritto a mano"); assert.equal(voce(rombosogliola, S, "Posizione privilegiata").nome, "Nobile");
});

test("in tutte le classi, a ogni privilegio si sa dare il suo livello", () => {
  for (const [id, c] of Object.entries(CLASSI)) for (const s of Object.keys(c.sottoclassi || {})) {
    const P = crea(id, s), S = di(P);
    for (const g of P.gruppiPrivilegi(20, X(P, S), S).filter(g => g.id.startsWith(id))) for (const v of g.voci) {
      const o = origineVoce(P, S, g, v); if (v[0] === "Parata") { assert.equal(o.fonte, ""); continue; }   // è del personaggio, non del manuale dei seguaci
      assert.match(o.sotto, /^Dal(l')? ?\d+° livello/, `${g.id}: ${v[0]}`);
    }
  }
});

test("una risorsa: la dà la classe, l'archetipo, la razza, un oggetto, o l'ha scritta chi gioca", () => {
  const S = di(rombosogliola, { risorseMie: [{ k: "m1", nome: "Dono", max: 1, riposo: "lungo" }] }), x = X(rombosogliola, S), r = k => rombosogliola.contate(6, x, S).find(r => r.k === k);
  assert.deepEqual(origineRisorsa(rombosogliola, S, x, r("ai")), { gruppo: "guerriero", nome: "Guerriero", sotto: "Dal 2° livello da guerriero" });
  assert.equal(origineRisorsa(rombosogliola, S, x, r("m1")).nome, "Scritta a mano"); assert.equal(origineRisorsa(rombosogliola, S, x, r("dv")).sotto, "Uno per ogni livello: d10");
  const M = crea("guerriero", "maestro-battaglia", 5), SM = di(M), xm = X(M, SM);
  assert.ok(M.contate(5, xm, SM).some(r => origineRisorsa(M, SM, xm, r).gruppo === "guerriero.maestro-battaglia"));
});

test("un incantesimo: scelto, sempre pronto grazie al giuramento, o dato da un oggetto", () => {
  const S = di(rex), x = X(rex, S), m = rex.magie(6, x, S)[0];
  assert.deepEqual(origineIncantesimo(rex, S, m.scelti.find(i => i.n === "Benedizione"), m), { gruppo: "paladino", nome: "Paladino", sotto: "Preparato tra quelli della classe" });
  assert.equal(origineIncantesimo(rex, S, m.fissi[0], m).gruppo, "paladino.vendetta");
  assert.equal(origineIncantesimo(rex, S, { n: "X", ogg: "corno", di: "Corno", extra: true }, null).nome, "Corno");
});

test("competenze: riga per riga, chi le dà", () => {
  const S = di(rombosogliola, { level: 7, livelli: { guerriero: 6, paladino: 1 } }); rombosogliola.vediStato(S);
  assert.deepEqual(origineKv(rombosogliola, S, "Armi")[0], ["Guerriero", "armi semplici, armi da guerra"]);
  assert.ok(origineKv(rombosogliola, S, "Lingue").some(([n]) => n === "Umano")); assert.deepEqual(origineKv(rombosogliola, S, "Aspetto"), []);
});

test("lingue e strumenti dicono anche quelli del background", () => {
  const S = di(rombosogliola);
  assert.deepEqual(origineKv(rombosogliola, S, "Lingue"), [["Umano", "Comune e una a scelta"], ["Nobile", "una a scelta"]]);
  assert.deepEqual(origineKv(rombosogliola, S, "Strumenti"), [["Nobile", "un tipo di gioco"]]);
  const g = gruppo(rombosogliola, S, "background"); assert.equal(nota(g, "Lingue"), "una a scelta"); assert.equal(nota(g, "Strumenti"), "un tipo di gioco");
  assert.equal(nota(gruppo(rombosogliola, S, "razza"), "Lingue"), "Comune e una a scelta");
  assert.ok(origineKv(petrus, di(petrus), "Lingue").some(([n]) => n === "Elfo dei boschi"));
});

test("un'etichetta in cima alla scheda porta alla razza, al background o all'archetipo", () => {
  const S = di(rombosogliola); assert.equal(origineTag(rombosogliola, S, "Umano"), "razza"); assert.equal(origineTag(rombosogliola, S, "Nobile"), "background");
  assert.equal(origineTag(ireena, di(ireena), "Umana"), "razza"); assert.equal(origineTag(rombosogliola, S, "Boh"), "");
  for (const [P, t] of [[rex, "Vendetta"], [petrus, "Cacciatore"], [ireena, "Attaccante"]]) { const Q = di(P), id = origineTag(P, Q, t); assert.ok(id.includes("."), `${t}: ${id}`); assert.ok(gruppo(P, Q, id)); }
});

test("un'abilità con competenza dice da dove viene, solo se si sa", () => {
  const S = di(rombosogliola); assert.equal(origineAbilita(rombosogliola, S, "Storia"), "dal background Nobile");
  assert.equal(origineAbilita(rombosogliola, S, "Medicina"), "");
  const N = di(rombosogliola, { asi: [{ feat: "esperto-abilita", level: 4, abilita: ["Medicina"] }] }); assert.equal(origineAbilita(rombosogliola, N, "Medicina"), "dal talento Esperto di abilità");
});

test("una resistenza dice da dove viene", () => {
  const S = di(rombosogliola, { res: ["Veleno"], effetti: [{ id: "e1", cosa: "res", testo: "Fuoco", nome: "Pozione" }] }), r = origineResistenze(rombosogliola, S, X(rombosogliola, S));
  assert.equal(r.find(x => x[0] === "Fuoco")[1], "Pozione"); assert.equal(r.find(x => x[0] === "Veleno")[1], "Scritta sulla scheda"); assert.match(r.find(x => x[0] === "Fulmine")[1], /Cremesi/i);
});

test("i numeri dicono il nome di chi li dà, non «dalla classe»", () => {
  const x = X(rombosogliola, di(rombosogliola)); assert.equal(x.da.critico[0][0], "Campione"); assert.equal(x.da.attacchi[0][0], "Guerriero");
});

test("ciò che viene da Tasha non si attribuisce al Manuale del Giocatore", () => {
  const D = crea("druido", "terra"), V = crea("paladino", "vendetta"); assert.equal(voce(D, clone(D.def), "Compagno selvatico").fonte, "Calderone di Tasha"); assert.equal(voce(V, clone(V.def), "Imbrigliare il potere divino").fonte, "Calderone di Tasha");
  assert.equal(voce(rex, di(rex), "Aura di protezione").fonte, "Manuale del Giocatore");
});
test("una risorsa di un archetipo non arriva prima dell'archetipo", () => {
  const D = crea("druido", "terra"), S = clone(D.def), x = X(D, S), r = D.contate(x.L, x, S).find(r => r.k === "recuperoNaturale"); assert.equal(origineRisorsa(D, S, x, r).sotto, "Dal 2° livello da druido");
});
test("un'opzione scelta dentro un archetipo dice a che livello si è scelta", () => {
  const o = voce(petrus, di(petrus), "Uccisore di colossi"); assert.equal(o.sotto, "Scelto al 3° livello da ranger"); assert.equal(o.fonte, "Manuale del Giocatore");
});
