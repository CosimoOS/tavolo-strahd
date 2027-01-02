/* Test dell'archivio visto da una campagna: stessi nomi per tutti i dati, ma ognuna nella sua cartella. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nellaCampagna, soloLettura } from "../js/archivio.js";

function finto() {
  const chiamate = [], segna = nome => (p, ...altro) => { chiamate.push([nome, p]); return nome; };
  return { chiamate, modalita: "locale", entra: segna("entra"), ...Object.fromEntries(["leggi", "leggiRaccolta", "ascolta", "ascoltaRaccolta", "scrivi", "aggiorna"].map(n => [n, segna(n)])) };
}
test("la prima campagna usa l'archivio com'è", () => {
  const a = finto(), b = nellaCampagna(a, "tavolo");
  b.leggi("personaggi/rex"); b.scrivi("campagna/gruppo", {});
  assert.deepEqual(a.chiamate, [["leggi", "personaggi/rex"], ["scrivi", "campagna/gruppo"]]);
  assert.equal(b.campagna, "tavolo");
});
test("le altre leggono e scrivono nella loro cartella, con ogni funzione", () => {
  const a = finto(), b = nellaCampagna(a, "cripte");
  b.leggi("personaggi/rex"); b.leggiRaccolta("storico/rex/versioni"); b.ascolta("scontro/attuale", () => {}); b.ascoltaRaccolta("dm/bestiario/voci", () => {});
  b.scrivi("campagna/gruppo", {}); b.aggiorna("campagna/gruppo", {}); b.aggiorna("pubblico/cripte", {});
  assert.deepEqual(a.chiamate.map(c => c[1]), ["campagne/cripte/personaggi/rex", "campagne/cripte/storico/rex/versioni", "campagne/cripte/scontro/attuale", "campagne/cripte/dm/bestiario/voci",
    "campagne/cripte/campagna/gruppo", "campagne/cripte/campagna/gruppo", "pubblico/cripte"]);
  assert.equal(b.campagna, "cripte"); assert.equal(b.modalita, "locale");
});
test("una transazione tocca i documenti della sua campagna, anche più d'uno", () => {
  const chiesti = [], b = nellaCampagna({ ...finto(), transazione: (ps, fn) => { chiesti.push(ps); return fn; } }, "cripte"), fn = () => null;
  assert.equal(b.transazione(["personaggi/rex", "pubblico/cripte"], fn), fn);
  assert.deepEqual(chiesti, [["campagne/cripte/personaggi/rex", "pubblico/cripte"]]);
});
test("in sola lettura non scrive niente, in nessuna campagna", async () => {
  const a = finto(), b = nellaCampagna(soloLettura(a), "cripte");
  await b.scrivi("personaggi/rex", {}); await b.aggiorna("personaggi/rex", {});
  assert.deepEqual(a.chiamate, []);
});
