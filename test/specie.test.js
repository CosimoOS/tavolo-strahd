/* Di che specie è una creatura e che segno porta nel bestiario. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOSTRI } from "../js/mostri/srd.js";
import { FIGURE } from "../js/disegno/figure.js";
import { SPECIE, specie, specieDi, segnoDi, chiaveSpecie, dividiGenere, unisciGenere, immagineDi } from "../js/regole/specie.js";

const uno = nome => MOSTRI.find(m => m.nome === nome);
const luce = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test("la specie si legge dal genere, e nel bestiario si dice al plurale", () => {
  assert.equal(specie({ genere: "Non morto Medio, legale malvagio" }), "Non morto");
  assert.equal(specie({ genere: "Sciame Medio di bestie Minuscole, senza allineamento" }), "Sciame");
  assert.equal(specieDi({ genere: "Mostruosità Grande, senza allineamento" }), "Mostruosità");
  assert.equal(specieDi({ genere: "Bestia Media" }), "Bestie");
});

test("se nessuno ha scritto il genere, la specie si prova a capire dal nome", () => {
  const per = { "Lupo": "Bestia", "Lupo crudele": "Bestia", "Lupo mannaro": "Umanoide", "Sciame di topi": "Sciame", "Zombi": "Non morto", "Scheletro di cavallo da guerra": "Non morto", "Ombra": "Non morto",
    "Golem di carne": "Costrutto", "Armatura animata": "Costrutto", "Drago rosso": "Drago", "Megera verde": "Folletto", "Megera notturna": "Immondo", "Cultista": "Umanoide", "Capo dei banditi": "Umanoide", "Gigante del gelo": "Gigante",
    "Ragno gigante": "Bestia", "Elementale dell'acqua": "Elementale", "Gargoyle": "Elementale", "Albero risvegliato": "Vegetale", "Melma grigia": "Melma", "Diavolo barbuto": "Immondo", "Grifone": "Mostruosità", "Unicorno": "Celestiale" };
  for (const [nome, attesa] of Object.entries(per)) assert.equal(specie({ nome }), attesa, nome);
  assert.equal(specie({ nome: "Vecchio Tom", categoria: "persona" }), "Umanoide", "una persona è un umanoide finché non si scrive altro");
  assert.equal(specie({ nome: "Fantasma del mulino", categoria: "persona" }), "Non morto", "ma il nome conta di più");
  assert.equal(specie({ nome: "La cosa nel pozzo" }), "", "se non si capisce, non si inventa");
  assert.equal(specie({}), ""); assert.equal(specie(null), "");
});

test("sulle creature delle regole libere il nome indovina quasi sempre la specie vera", () => {
  const sbagliate = MOSTRI.filter(m => { const s = specie({ nome: m.nome }); return s && s !== specie(m); }).map(m => `${m.nome}: ${specie({ nome: m.nome })}, non ${specie(m)}`);
  assert.deepEqual(sbagliate, [], "meglio non dire niente che dire una cosa sbagliata");
  assert.ok(MOSTRI.filter(m => specie({ nome: m.nome })).length >= MOSTRI.length * .8);
});

test("ogni specie ha il suo segno: una figura che esiste, su un fondo che la lascia leggere", () => {
  assert.equal(SPECIE.length, 15);
  for (const [s] of SPECIE) {
    const { figura, campo, filo } = segnoDi({ genere: s });
    assert.ok(Object.hasOwn(FIGURE, figura), `${s}: ${figura}`);
    assert.ok(contrasto(filo, campo) >= 4.5, `${s}: ${contrasto(filo, campo).toFixed(2)}`);
  }
  for (const m of MOSTRI) assert.ok(Object.hasOwn(FIGURE, segnoDi(m).figura), m.nome);
  assert.equal(segnoDi({ nome: "La cosa nel pozzo" }), null, "di chi non si sa la specie resta la sua iniziale");
});

test("tra le bestie si riconosce l'animale, e tra gli elementali l'elemento", () => {
  const f = nome => segnoDi(uno(nome)).figura;
  assert.equal(f("Lupo"), "lupo"); assert.equal(f("Mastino"), "lupo"); assert.equal(f("Tigre"), "gatto"); assert.equal(f("Cavallo da guerra"), "cavallo"); assert.equal(f("Cavalluccio marino"), "pesce");
  assert.equal(f("Corvo"), "uccello"); assert.equal(f("Serpente velenoso"), "serpe"); assert.equal(f("Ragno gigante"), "ragno"); assert.equal(f("Ragno lupo gigante"), "ragno"); assert.equal(f("Orso bruno"), "zampa");
  assert.equal(f("Elementale dell'acqua"), "goccia"); assert.equal(f("Elementale della terra"), "montagne"); assert.equal(f("Elementale del fuoco"), "fiamma"); assert.equal(f("Mephit del ghiaccio"), "fiocco di neve");
  assert.equal(f("Cavallo degli incubi"), segnoDi(uno("Imp")).figura, "un cavallo degli incubi è un immondo");
  assert.equal(segnoDi({ nome: "LUPO" }).figura, "lupo");
});

test("la parola che dà il nome al file del suo ritratto", () => {
  assert.equal(chiaveSpecie("Non morto"), "nonmorto"); assert.equal(chiaveSpecie("Mostruosità"), "mostruosita"); assert.equal(chiaveSpecie("Bestia"), "bestia"); assert.equal(chiaveSpecie(""), "");
});

test("l'immagine di una creatura: prima il suo animale, poi la sua specie, e solo se c'è davvero", () => {
  const TUTTE = ["aberrazione", "bestia", "celestiale", "costrutto", "drago", "elementale", "folletto", "gigante", "immondo", "melma", "mostruosita", "nonmorto", "umanoide", "vegetale", "orso", "ragno", "serpente", "rapace", "corvo", "cavallo", "ratto", "felino"];
  const f = (nome, ci = TUTTE, altro = {}) => immagineDi({ ...(MOSTRI.find(m => m.nome === nome) || { nome }), ...altro }, ci);
  assert.equal(f("Lupo"), "bestia", "la bestia è un lupo"); assert.equal(f("Mastino"), "bestia"); assert.equal(f("Alce gigante"), "", "un alce con il muso di un lupo no: resta il suo segno"); assert.equal(f("Rana"), "");
  assert.equal(f("Orso bruno"), "orso"); assert.equal(f("Orsogufo"), "mostruosita"); assert.equal(f("Ragno gigante"), "ragno"); assert.equal(f("Serpente velenoso"), "serpente"); assert.equal(f("Aquila gigante"), "rapace");
  assert.equal(f("Corvo"), "corvo"); assert.equal(f("Cavallo da guerra"), "cavallo"); assert.equal(f("Cavalluccio marino"), ""); assert.equal(f("Ratto gigante"), "ratto"); assert.equal(f("Tigre"), "felino");
  assert.equal(f("Sciame di ratti"), "ratto"); assert.equal(f("Sciame di corvi"), "corvo"); assert.equal(f("Sciame di insetti"), "");
  assert.equal(f("Lupo mannaro"), "bestia"); assert.equal(f("Ratto mannaro"), "ratto"); assert.equal(f("Goblin"), "umanoide"); assert.equal(f("Zombi"), "nonmorto"); assert.equal(f("Pegaso"), "cavallo");
  assert.equal(f("Orso bruno", ["bestia", "umanoide"]), "", "finché l'orso non c'è, non prende il lupo"); assert.equal(f("Ratto mannaro", ["umanoide"]), "umanoide"); assert.equal(f("Ragno-fase", ["mostruosita"]), "mostruosita");
  assert.equal(f("Goblin", []), ""); assert.equal(f("Un nome mai sentito"), ""); assert.equal(immagineDi(null, TUTTE), "");
});
test("i nemici più comuni hanno la loro immagine, e finché manca vale quella della specie", () => {
  const NEMICI = ["goblin", "orco", "coboldo", "gnoll", "soldato", "cultista", "incantatore", "scheletro", "zombi", "fantasma", "vampiro", "licantropo"], TUTTE = ["umanoide", "nonmorto", "bestia", "ratto", "cavallo", ...NEMICI];
  const f = (nome, ci = TUTTE, altro = {}) => immagineDi({ ...(MOSTRI.find(m => m.nome === nome) || { nome }), ...altro }, ci);
  for (const [nome, k] of [["Goblin", "goblin"], ["Hobgoblin", "goblin"], ["Bugbear", "goblin"], ["Orco", "orco"], ["Coboldo", "coboldo"], ["Gnoll", "gnoll"], ["Guardia", "soldato"], ["Veterano", "soldato"], ["Cavaliere", "soldato"], ["Cultista", "cultista"], ["Fanatico del culto", "cultista"],
    ["Mago", "incantatore"], ["Arcimago", "incantatore"], ["Scheletro", "scheletro"], ["Zombi", "zombi"], ["Ghoul", "zombi"], ["Fantasma", "fantasma"], ["Spettro", "fantasma"], ["Vampiro", "vampiro"], ["Progenie vampirica", "vampiro"], ["Lupo mannaro", "licantropo"]]) assert.equal(f(nome), k, nome);
  assert.equal(f("Ratto mannaro"), "ratto", "un ratto mannaro resta un ratto"); assert.equal(f("Scheletro di cavallo da guerra"), "nonmorto", "non è uno scheletro con l'elmo"); assert.equal(f("Bandito"), "umanoide"); assert.equal(f("Mezzodrago rosso veterano"), "umanoide", "ha il muso di un drago");
  assert.equal(f("Goblin", ["umanoide"]), "umanoide"); assert.equal(f("Zombi", ["nonmorto"]), "nonmorto"); assert.equal(f("Lupo mannaro", ["bestia", "umanoide"]), "bestia"); assert.equal(f("Goblin", []), "");
});
test("nel modulo la specie si sceglie, il resto del genere si scrive", () => {
  assert.deepEqual(dividiGenere("Non morto Medio, legale malvagio"), { specie: "Non morto", resto: "Medio, legale malvagio" });
  assert.deepEqual(dividiGenere("Bestia"), { specie: "Bestia", resto: "" });
  assert.deepEqual(dividiGenere("Cosa strana, media"), { specie: "", resto: "Cosa strana, media" });
  assert.deepEqual(dividiGenere(undefined), { specie: "", resto: "" });
  assert.equal(unisciGenere("Non morto", " Medio, legale malvagio "), "Non morto Medio, legale malvagio");
  assert.equal(unisciGenere("Bestia", ""), "Bestia"); assert.equal(unisciGenere("", "Medio"), "Medio"); assert.equal(unisciGenere("", ""), "");
  for (const m of MOSTRI) { const { specie: s, resto } = dividiGenere(m.genere); assert.equal(unisciGenere(s, resto), m.genere, m.nome); }
});
