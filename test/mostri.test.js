/* Le creature delle regole libere nel bestiario del master: i dati sono interi e quelle della campagna hanno sempre la precedenza. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOSTRI } from "../js/mostri/srd.js";
import { sezioneBestiario, daManuale, valoreGs, media, incantesimi, fonteChiara, schiera } from "../js/regole/nemici.js";
import { specieDi } from "../js/regole/specie.js";

const uno = nome => MOSTRI.find(m => m.nome === nome);

test("ogni creatura ha quello che serve in campo", () => {
  assert.ok(MOSTRI.length >= 320);
  assert.equal(new Set(MOSTRI.map(m => m.id)).size, MOSTRI.length);
  for (const m of MOSTRI) {
    assert.ok(m.id.startsWith("srd-") && m.nome && m.genere && m.vel, m.nome);
    assert.ok(m.ca > 0 && m.pf > 0 && Number.isFinite(valoreGs(m.gs)), m.nome);
    assert.equal(m.ini, Math.floor((m.car.des - 10) / 2), m.nome);
    assert.ok(Object.values(m.car).every(v => v >= 1 && v <= 30), m.nome);
    assert.ok(Math.abs(media(m.dadiPf.replace("−", "-")) - m.pf) <= 1, `${m.nome}: ${m.dadiPf} e ${m.pf} PF`);
    for (const a of m.azioni) if (a.colpire != null) assert.ok(a.portata, `${m.nome}: ${a.nome}`);
  }
});

test("il danno medio di ogni attacco torna con i suoi dadi", () => {
  /* i manuali arrotondano per difetto dado per dado: con più tipi di danno può mancare un punto a tipo */
  for (const m of MOSTRI) for (const a of m.azioni) if (a.danni && /\d+d\d+/.test(a.danni)) {
    const pezzi = a.danni.split(" + ").length;
    assert.ok(Math.abs(media(a.danni) - a.medio) <= pezzi, `${m.nome}, ${a.nome}: ${a.danni} e ${a.medio}`);
  }
});

test("chi lancia incantesimi ha gli slot e l'elenco per livello; chi ha azioni leggendarie sa quante", () => {
  const l = uno("Lich"), t = l.tratti.find(x => x.nome === "Incantesimi");
  assert.deepEqual(l.slot, { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1, 7: 1, 8: 1, 9: 1 });
  assert.equal(incantesimi(t.testo).livelli.length, 10);
  assert.equal(l.leggendarie.quante, 3);
  assert.equal(l.leggendarie.azioni.length, 4);
});

test("la specie si legge dal genere", () => {
  assert.equal(specieDi({ genere: "Bestia Grande, senza allineamento" }), "Bestie");
  assert.equal(specieDi({ genere: "Non morto Medio, legale malvagio" }), "Non morti");
  assert.equal(specieDi({ genere: "Sciame Medio di bestie Minuscole, senza allineamento" }), "Sciami");
  assert.equal(specieDi({}), "");
  assert.deepEqual(MOSTRI.filter(m => !specieDi(m)).map(m => m.nome), []);
});

test("nel bestiario le creature libere stanno per conto loro, e quelle della campagna con lo stesso nome le coprono", () => {
  const libere = [{ id: "srd-lupo", nome: "Lupo" }, { id: "srd-orso", nome: "Orso" }, { id: "srd-ratto", nome: "Ratto" }];
  const mie = [{ id: "lupo", nome: "LUPO", tipo: "nemico" }, { id: "srd-ratto", nome: "Ratto gigantesco", tipo: "nemico" }];
  assert.deepEqual(daManuale(libere, mie).map(c => c.id), ["srd-orso"]);
  assert.equal(sezioneBestiario(daManuale(libere, mie)[0]), "manuale");
  assert.equal(sezioneBestiario(mie[1]), "mostri");
  assert.equal(libere[1].libera, undefined, "i dati di partenza non si toccano");
});

test("una creatura libera scende in campo come le altre", () => {
  const { creature } = schiera([{ creatura: "srd-lich", quanti: 1, modo: "uno" }], { "srd-lich": uno("Lich") });
  assert.equal(creature[0].pf, 135);
  assert.equal(creature[0].tipo, "nemico");
});

test("la fonte si legge per esteso", () => assert.equal(fonteChiara("SRD"), "Regole libere di D&D (SRD 5.1)"));
