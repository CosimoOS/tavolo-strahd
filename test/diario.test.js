/* Il Diario del gruppo (js/regole/diario.js): chi gioca propone, il master pubblica. Con l'archivio finto a più telefoni. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DIARIO, daLeggere, manca, proponi, PROPOSTE, pubblica, pulita, rifiuta, togli, voci } from "../js/regole/diario.js";
import { nellaCampagna } from "../js/archivio.js";
import { serverFinto } from "../strumenti/archivio-finto.js";

const V = { titolo: "  Il ponte ", testo: "Siamo passati di notte.\n", spunto: "" };
const due = (db = {}, campagna = "tavolo") => { const s = serverFinto(db); return { s, io: nellaCampagna(s.telefono("io"), campagna), dm: nellaCampagna(s.telefono("dm"), campagna) }; };
const leggi = async a => voci(await a.leggiRaccolta(DIARIO));

test("una voce ha titolo e testo; lo spunto per ripartire è facoltativo, gli spazi in più se ne vanno", () => {
  assert.deepEqual(pulita(V), { titolo: "Il ponte", testo: "Siamo passati di notte.", spunto: "" });
  assert.equal(manca(V), ""); assert.match(manca({ titolo: " ", testo: "x" }), /titolo/); assert.match(manca({ titolo: "x", testo: "" }), /success/);
  assert.equal(pulita({ titolo: "a".repeat(99), testo: "b".repeat(5000), spunto: "c".repeat(999) }).titolo.length, 60);
});
test("una proposta la vede il master; nel Diario non c'è finché non la pubblica lui", async () => {
  const { s, io, dm } = due(); await proponi(io, "rex", V, 100);
  assert.deepEqual(s.db["proposte/rex/voci/100"], { titolo: "Il ponte", testo: "Siamo passati di notte.", spunto: "", t: 100, stato: "proposta" });
  assert.deepEqual(await leggi(io), []);
  const [p] = daLeggere({ rex: await dm.leggiRaccolta(PROPOSTE("rex")) }); assert.deepEqual([p.da, p.id, p.titolo], ["rex", "100", "Il ponte"]);
  assert.equal(await pubblica(dm, { ...p, testo: "Siamo passati di notte, in silenzio." }, { proposta: p, t: 200 }), true);
  assert.deepEqual((await leggi(io)).map(v => [v.titolo, v.testo, v.da]), [["Il ponte", "Siamo passati di notte, in silenzio.", "rex"]]);
  assert.equal(s.db["proposte/rex/voci/100"].stato, "pubblicata"); assert.equal(s.db["proposte/rex/voci/100"].testo, "Siamo passati di notte.", "la proposta resta com'era");
  assert.deepEqual(daLeggere({ rex: await dm.leggiRaccolta(PROPOSTE("rex")) }), []);
});
test("la stessa proposta non si pubblica due volte, nemmeno da due schermi del master", async () => {
  const { s, io, dm } = due(); await proponi(io, "rex", V, 100); const p = { da: "rex", id: "100" }, altro = s.telefono("dm2");
  const [a, b] = await Promise.all([pubblica(dm, V, { proposta: p, t: 200 }), pubblica(altro, V, { proposta: p, t: 201 })]);
  assert.deepEqual([a, b], [true, false]); assert.equal((await leggi(io)).length, 1);
});
test("una proposta non pubblicata sparisce dall'elenco del master, e chi l'ha mandata sa com'è andata", async () => {
  const { s, io, dm } = due(); await proponi(io, "rex", V, 100); await rifiuta(dm, { da: "rex", id: "100" });
  assert.equal(s.db["proposte/rex/voci/100"].stato, "no"); assert.deepEqual(daLeggere({ rex: await dm.leggiRaccolta(PROPOSTE("rex")) }), []); assert.deepEqual(await leggi(io), []);
});
test("il master scrive, corregge e toglie le sue voci; di una tolta non resta il testo", async () => {
  const { s, io, dm } = due(); await pubblica(dm, V, { t: 1 }); await pubblica(dm, { titolo: "Il mulino", testo: "Fumo.", spunto: "Chi c'è dentro?" }, { t: 2 });
  assert.deepEqual((await leggi(io)).map(v => v.titolo), ["Il mulino", "Il ponte"], "la più recente per prima");
  const [ultima] = await leggi(dm); await pubblica(dm, { ...ultima, testo: "Fumo nero." }, { voce: ultima });
  assert.deepEqual((await leggi(io)).map(v => [v.id, v.testo]), [["2", "Fumo nero."], ["1", "Siamo passati di notte."]]);
  await togli(dm, ultima); assert.deepEqual((await leggi(io)).map(v => v.titolo), ["Il ponte"]); assert.deepEqual(s.db["diario/2"], { t: 2, tolta: true });
});
test("ogni campagna ha il suo Diario", async () => {
  const { s, dm } = due({}, "cripte"); await pubblica(dm, V, { t: 1 }); assert.deepEqual(Object.keys(s.db), ["campagne/cripte/diario/1"]);
});
test("senza rete una proposta non parte e lo dice: niente «mandata» in anticipo", async () => {
  const s = serverFinto({}), t = s.telefono("io"); t.inRete = false; await assert.rejects(proponi(t, "rex", V, 100)); t.torna(); assert.deepEqual(s.db, {});
});
