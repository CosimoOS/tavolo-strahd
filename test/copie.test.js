/* Le copie di sicurezza (js/copie.js): un ripristino parte solo se la copia di adesso è riuscita, e la copia è proprio dello stato che se ne va.
   Il caso di partenza: 40 PF adesso, 30 nella versione scelta, e la copia che non riesce. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { adesso, avviaCopie, rimetti, ripristinaCopia, versioni } from "../js/copie.js";
import { serverFinto } from "../strumenti/archivio-finto.js";

const V = { t: 5, motivo: "uso", da: "rex", dati: { name: "Rex", hp: 30 } };
function banco(db) {
  const s = serverFinto({ "personaggi/rex": { name: "Rex", hp: 40 }, ...db }), t = s.telefono("dm"); avviaCopie({ archivio: t, profilo: { id: "dm" } });
  return { s, t, storia: id => Object.keys(s.db).filter(p => p.startsWith(`storico/${id}/`)).map(p => s.db[p]), toccati: () => s.diario.map(x => x.p).filter(p => !p.startsWith("storico/")) };
}
const rompi = id => (_, p) => p.startsWith(`storico/${id}/`);

test("se la copia di sicurezza non riesce la scheda resta com'era, e nessuno scrive al suo posto", async () => {
  const { s, t, storia, toccati } = banco(); t.guasto = rompi("rex");
  await assert.rejects(rimetti("rex", V, await adesso("rex")));
  assert.equal(s.db["personaggi/rex"].hp, 40); assert.deepEqual(toccati(), []); assert.deepEqual(storia("rex"), []);
});
test("«Riprova la copia» ripete tutto: se adesso riesce, la versione torna e nello storico c'è quella di prima", async () => {
  const { s, t, storia } = banco(), vista = await adesso("rex"); t.guasto = rompi("rex"); await assert.rejects(rimetti("rex", V, vista)); t.guasto = null;
  assert.equal(await rimetti("rex", V, vista), true);
  assert.deepEqual(s.db["personaggi/rex"], { name: "Rex", hp: 30 });
  const [c] = storia("rex"); assert.deepEqual([c.dati.hp, c.motivo, c.da], [40, "prima del ripristino", "dm"]); assert.equal(storia("rex").length, 1);
});
test("senza rete è sospeso, non in coda: quando la rete torna non succede niente da solo", async () => {
  const { s, t, toccati } = banco(), vista = await adesso("rex"); t.inRete = false; await assert.rejects(rimetti("rex", V, vista)); t.torna();
  assert.equal(s.db["personaggi/rex"].hp, 40); assert.deepEqual(toccati(), []);
});
test("se intanto la scheda è cambiata ci si ferma: si riparte da quella di adesso", async () => {
  const { s, storia } = banco(), vista = await adesso("rex"), altro = s.telefono("rex"); await altro.aggiorna("personaggi/rex", { hp: 35 });
  assert.equal(await rimetti("rex", V, vista), false); assert.equal(s.db["personaggi/rex"].hp, 35); assert.deepEqual(storia("rex"), []);
  assert.equal(await rimetti("rex", V, await adesso("rex")), true); assert.equal(storia("rex")[0].dati.hp, 35);
});
test("una scheda che non c'è più si rimette senza copia: non c'è niente da copiare", async () => {
  const { s, storia } = banco(); assert.equal(await rimetti("olmo", { dati: { hp: 9 } }, await adesso("olmo")), true); assert.deepEqual([s.db["personaggi/olmo"], storia("olmo")], [{ hp: 9 }, []]);
});
test("il gruppo si copia senza ritratti e tornando tiene quelli di adesso", async () => {
  const foto = "data:image/png;base64," + "A".repeat(80), { s, storia } = banco({ "campagna/gruppo": { personaggi: { rex: { di: "rex", ritratto: foto } } } });
  assert.equal(await rimetti("campagna-gruppo", { dati: { nome: "Prima", personaggi: { rex: { di: "rex" } } } }, await adesso("campagna-gruppo")), true);
  assert.deepEqual(s.db["campagna/gruppo"], { nome: "Prima", personaggi: { rex: { di: "rex", ritratto: foto } } }); assert.equal(storia("campagna-gruppo")[0].dati.personaggi.rex.ritratto, undefined);
});
const FILE = { percorsi: ["personaggi/rex", "personaggi/petrus", "dm/bestiario", "campagna/impostazioni"], documenti: { "personaggi/rex": { hp: 30 }, "personaggi/petrus": { hp: 12 }, "dm/bestiario": { creature: [] }, "campagna/impostazioni": { tasha: true } } };
const GRANDE = { "personaggi/petrus": { hp: 20 }, "dm/bestiario": { creature: [1] }, "campagna/impostazioni": { tasha: false }, "dm/campo": { x: 1 }, "scontro/attuale": { stato: "in corso" } };
test("da file: se una sola copia non riesce non cambia niente, nemmeno le schede già copiate", async () => {
  const { s, t, toccati } = banco(GRANDE); t.guasto = rompi("dm-bestiario"); await assert.rejects(ripristinaCopia(FILE));
  assert.deepEqual(toccati(), []); assert.deepEqual([s.db["personaggi/rex"].hp, s.db["personaggi/petrus"].hp], [40, 20]);
});
test("da file: prima le copie di tutte, poi tutte le schede; lo scontro in corso non si tocca", async () => {
  const { s, storia, toccati } = banco(GRANDE); assert.equal(await ripristinaCopia({ ...FILE, documenti: { ...FILE.documenti, "scontro/attuale": { stato: "vecchio" } } }), 4);
  assert.deepEqual(toccati(), FILE.percorsi); assert.deepEqual([storia("rex")[0].dati.hp, storia("petrus")[0].dati.hp, storia("dm-bestiario")[0].dati.creature], [40, 20, [1]]);
  assert.deepEqual([s.db["personaggi/rex"].hp, s.db["campagna/impostazioni"].tasha, s.db["scontro/attuale"].stato], [30, true, "in corso"]);
});
test("ci sono tutte le versioni, anche oltre la venticinquesima, ognuna con la sua ora", async () => {
  banco(Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`storico/rex/versioni/${1000 + i}`, { t: 1000 + i, dati: { hp: i } }])));
  const l = await versioni("rex"); assert.equal(l.length, 31); assert.deepEqual([l[0].t, l[25].t, l[30].dati.hp], [1030, 1005, 0]); assert.equal(new Set(l.map(v => v.t)).size, 31);
});
