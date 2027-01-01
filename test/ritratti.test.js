/* Test dei ritratti: quali immagini si accettano, dove restano e dove non devono finire, il ritaglio con il dito. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { daPronto, INGRANDIMENTO, inizio, nomePronto, pezzo, posa, prontiPer, pronto, quadro, senzaRitratti, tieniRitratti, trascina, valido, zoom } from "../js/regole/ritratti.js";
import { conChi, impostaRitratti, indirizzoPronto, ritrattoDi } from "../js/disegno/ritratti.js";

const FOTO = `data:image/jpeg;base64,${"AbC9+/".repeat(20)}==`, ALTRA = `data:image/png;base64,${"zZ01".repeat(20)}`;

test("un ritratto è un'immagine piccola scritta come testo: il resto si butta", () => {
  assert.equal(valido(FOTO), true); assert.equal(valido(ALTRA), true); assert.equal(valido(FOTO.replace("jpeg", "webp")), true);
  for (const t of ["", null, undefined, 7, {}, "https://esempio.it/foto.jpg", "data:image/svg+xml;base64," + "AbC9".repeat(20), "data:text/html;base64," + "AbC9".repeat(20), FOTO + '"onload="x', `data:image/jpeg;base64,${"<b>".repeat(30)}`, "data:image/jpeg;base64,AA"]) assert.equal(valido(t), false, String(t).slice(0, 40));
  assert.equal(valido(`data:image/jpeg;base64,${"AbC9".repeat(40000)}`), false, "troppo pesante");
});

const g = { nome: "La miniera", master: "dm", personaggi: { rex: { di: "rex", ritratto: FOTO }, lia: { di: "rex", P: { name: "Lia" }, ritratto: ALTRA, congedo: { motivo: "", dal: 1 } }, petrus: { di: "petrus" } } };
test("nelle copie di sicurezza del gruppo i ritratti non ci vanno, e il gruppo di adesso non si tocca", () => {
  const c = senzaRitratti(g);
  assert.deepEqual(c.personaggi, { rex: { di: "rex" }, lia: { di: "rex", P: { name: "Lia" }, congedo: { motivo: "", dal: 1 } }, petrus: { di: "petrus" } });
  assert.equal(c.nome, "La miniera"); assert.equal(g.personaggi.rex.ritratto, FOTO);
  assert.equal(senzaRitratti(null), null); assert.deepEqual(senzaRitratti({ nome: "x" }), { nome: "x" });
});
test("rimettendo una copia vecchia i ritratti di adesso restano; se la copia ne ha uno suo, vale quello", () => {
  const t = tieniRitratti(senzaRitratti(g), g);
  assert.equal(t.personaggi.rex.ritratto, FOTO); assert.equal(t.personaggi.lia.ritratto, ALTRA); assert.equal("ritratto" in t.personaggi.petrus, false);
  assert.equal(tieniRitratti({ personaggi: { rex: { di: "rex", ritratto: ALTRA } } }, g).personaggi.rex.ritratto, ALTRA);
  assert.deepEqual(tieniRitratti({ personaggi: { ada: { di: "" } } }, g), { personaggi: { ada: { di: "" } } }, "chi non è nella copia non torna");
  assert.deepEqual(tieniRitratti({ nome: "x" }, g), { nome: "x" }); assert.equal(tieniRitratti(g, null), g);
});

/* ---- il ritaglio: un quadrato dentro l'immagine, che si sposta e si ingrandisce ---- */
test("si parte dal quadrato più grande; in una foto alta si guarda in su, dove di solito c'è il viso", () => {
  assert.deepEqual(pezzo(inizio(1000, 1000)), { sx: 0, sy: 0, lato: 1000 });
  assert.deepEqual(pezzo(inizio(1600, 1000)), { sx: 300, sy: 0, lato: 1000 });
  const alta = pezzo(inizio(1000, 2000)); assert.equal(alta.lato, 1000); assert.ok(alta.sy > 0 && alta.sy < 500, String(alta.sy));
});
test("il ritaglio non esce mai dall'immagine, per quanto si trascini", () => {
  let q = inizio(1600, 1000);
  q = trascina(q, 99, 99); assert.deepEqual(pezzo(q), { sx: 0, sy: 0, lato: 1000 });
  q = trascina(q, -99, -99); assert.deepEqual(pezzo(q), { sx: 600, sy: 0, lato: 1000 });
  q = trascina(zoom(inizio(1000, 1000), 2), -.5, 0); assert.deepEqual(pezzo(q), { sx: 500, sy: 250, lato: 500 }, "l'immagine segue il dito: verso sinistra si vede quello che c'è a destra");
});
test("ingrandendo si resta sul punto che si guardava, entro il limite", () => {
  const q = zoom(inizio(1000, 1000), 4); assert.deepEqual(pezzo(q), { sx: 375, sy: 375, lato: 250 });
  assert.equal(zoom(q, 99).z, INGRANDIMENTO); assert.deepEqual(pezzo(zoom(q, 0)), { sx: 0, sy: 0, lato: 1000 });
  assert.deepEqual(pezzo(zoom(inizio(1000, 1000), 2, { x: 0, y: 0 })), { sx: 0, sy: 0, lato: 500 }, "con la rotella resta fermo il punto che c'è sotto"); assert.deepEqual(pezzo(zoom(inizio(1000, 1000), 2, { x: 1, y: 1 })), { sx: 500, sy: 500, lato: 500 });
  const angolo = trascina(zoom(inizio(1000, 1000), 4), 99, 99); assert.deepEqual(pezzo(zoom(angolo, 1)), { sx: 0, sy: 0, lato: 1000 }, "rimpicciolendo rientra da solo");
});
test("dove sta l'immagine dentro la cornice mentre la si sistema, in parti del suo lato", () => {
  assert.deepEqual(posa(inizio(1600, 1000)), { largo: 1.6, alto: 1, sinistra: -.3, sopra: 0 });
  assert.deepEqual(posa(zoom(inizio(1000, 1000), 2)), { largo: 2, alto: 2, sinistra: -.5, sopra: -.5 });
  assert.equal(quadro({ w: 100, h: 100, x: 5, y: -5, z: 1 }).x, .5);
});

/* ---- chi ha un ritratto: lo dice la parola del suo stemma ---- */
test("lo stemma di chi ha un ritratto porta il suo nome-chiave; di chi non ce l'ha resta com'era", () => {
  impostaRitratti("prova", { rex: FOTO, ada: "robaccia" });
  assert.equal(conChi("F-lupo-viola", "rex"), "F-lupo-viola@rex"); assert.equal(conChi("F-lupo-viola", "ada"), "F-lupo-viola"); assert.equal(conChi("F-lupo-viola", "ugo"), "F-lupo-viola");
  assert.equal(conChi("F-lupo-viola@rex", "rex"), "F-lupo-viola@rex", "non si aggiunge due volte");
  assert.equal(ritrattoDi("rex"), FOTO); assert.equal(ritrattoDi("ada"), "");
});
test("ogni elenco di ritratti sostituisce il suo, senza toccare gli altri", () => {
  impostaRitratti("prova", { rex: FOTO }); impostaRitratti("mostri", { "srd-lupo": ALTRA });
  impostaRitratti("prova", { petrus: ALTRA });
  assert.equal(ritrattoDi("rex"), ""); assert.equal(ritrattoDi("petrus"), ALTRA); assert.equal(ritrattoDi("srd-lupo"), ALTRA);
  impostaRitratti("prova", null); impostaRitratti("mostri", undefined); assert.equal(ritrattoDi("petrus"), ""); assert.equal(ritrattoDi("srd-lupo"), "");
});

/* ---- i ritratti pronti: immagini uguali per tutti, una o più per classe ---- */
test("un ritratto pronto si salva con il suo nome, non con l'immagine; tutto il resto non passa", () => {
  assert.equal(daPronto("guerriero"), "pronto:guerriero"); assert.equal(pronto("pronto:guerriero"), "guerriero"); assert.equal(pronto("pronto:mago-2"), "mago-2");
  assert.equal(valido("pronto:guerriero"), true); assert.equal(valido("pronto:mago-2"), true);
  for (const t of ["pronto:", "pronto:../segreto", "pronto:Guerriero", 'pronto:mago"onload=', "pronto:mago-22", "guerriero", FOTO, null]) assert.equal(pronto(t), "", String(t).slice(0, 30));
  assert.equal(valido("pronto:../segreto"), false);
});
test("un ritratto pronto che in questa versione non c'è non lascia un buco: resta lo stemma", () => {
  assert.equal(indirizzoPronto("pronto:mago", ["mago"]), "img/classi/mago.jpg"); assert.equal(indirizzoPronto("pronto:ladro", ["mago"]), ""); assert.equal(indirizzoPronto(FOTO, ["mago"]), "");
});
test("tra i pronti viene prima la propria classe, poi le altre in ordine", () => {
  const ci = ["barbaro", "druido", "guerriero", "guerriero-2", "ranger"];
  assert.deepEqual(prontiPer("Guerriero 6", ci), ["guerriero", "guerriero-2", "barbaro", "druido", "ranger"]);
  assert.deepEqual(prontiPer("Ranger 5 · Druido 1", ci), ["ranger", "druido", "barbaro", "guerriero", "guerriero-2"]);
  assert.deepEqual(prontiPer("", ci), ci); assert.deepEqual(prontiPer("Mago 3", []), []);
  assert.equal(nomePronto("guerriero"), "Guerriero"); assert.equal(nomePronto("guerriero-2"), "Guerriero 2");
});
