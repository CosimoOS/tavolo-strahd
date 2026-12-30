/* Una cosa che si conta: quante volte, quando torna, che cosa fa. Quella di una classe si corregge o si nasconde; se ne scrivono di nuove.
   E gli slot degli incantesimi, tutti insieme. I conti stanno in regole/aMano.js. */
import { cambiaRisorsa, conSlot, manoDi, nuovaRisorsa, quandoTorna, senzaRiposo, togliRisorsa } from "../regole/aMano.js";
import { origineRisorsa } from "../regole/origine.js";
import { daDoveHtml, toccoDaDove } from "./origine.js";
import { apriPagina, parte, testa, testo, voci } from "./pagina.js";

export const TORNA = { breve: "con ogni riposo", lungo: "con il riposo lungo", "": "quando li rimetti tu" };
export const RIPOSI = [["breve", "Riposo breve"], ["lungo", "Riposo lungo"], ["", "Li rimetto io"]];

/** k: quale risorsa (S[k] sono gli usi spesi); null per una nuova. */
export function apriRisorsa(ctx, k = null, { indietro = null } = {}) {
  const trova = () => ctx.C.contate(ctx.S.level, ctx.X, ctx.S).find(r => r.k === k), prima = k && trova(); if (k && !prima) return null;
  const nuova = !prima, dv = k === "dv";                          // i dadi vita tornano per metà: quando, non si sceglie
  const modulo = {
    titolo: nuova ? "Una risorsa con gli usi contati" : prima.nome,
    aiuto: nuova ? "Un dono, un tratto, un oggetto che si usa un certo numero di volte. Compare tra le risorse con le sue losanghe." : "",
    campi: [
      { id: "nome", tipo: "testo", etichetta: "Nome", segnaposto: "Es. Dono della luna" },
      { id: "max", tipo: "numero", etichetta: prima && prima.punti ? "Quanti punti" : dv ? "Quanti dadi" : "Quante volte", min: 1, max: 200 },
      ...(dv ? [] : [{ id: "riposo", tipo: "scelta", etichetta: "Quando tornano", opzioni: RIPOSI }]),
      { id: "testo", tipo: "area", etichetta: "Che cosa fa", righe: 3, max: 200, segnaposto: "In poche parole: si legge sotto il nome" },
    ],
    valori: () => { const r = nuova ? { nome: "", max: 1, riposo: "lungo", testo: "" } : trova(); return { nome: r.nome, max: r.max, riposo: r.riposo, testo: r.testo || "" }; },
    manca: v => v.nome.trim() ? "" : "Scrivi come si chiama.",
    dopo: v => nuova ? nuovaRisorsa(ctx.S, v) : cambiaRisorsa(ctx.C, ctx.S, k, v),
    detto: v => nuova ? `Aggiunta alle risorse: ${v.nome.trim()}` : `Salvata: ${v.nome.trim()}`,
    anteprima: () => "",
  };
  if (nuova) return apriPagina(ctx, { indietro, modulo });
  return apriPagina(ctx, {
    indietro, modulo,
    vedi() {
      const r = trova(), resto = Math.max(0, r.max - (ctx.S[k] || 0));
      return `${testa(r.nome)}${testo(senzaRiposo(r.testo))}
        <div class="cosa-num"><button type="button" class="btn step" data-r-usa="1" aria-label="Usane una"${resto ? "" : " disabled"}>−</button><b class="num" aria-live="polite">${resto}<small> di ${r.max}</small></b><button type="button" class="btn step" data-r-usa="-1" aria-label="Rimettine una"${resto < r.max ? "" : " disabled"}>+</button></div>
        ${voci([["Tornano", dv ? "metà con il riposo lungo" : (r.ogg && quandoTorna(r)) || TORNA[r.riposo] || TORNA[""]]])}
        ${manoDi(ctx.S, "ris", k) ? `<p class="cosa-nota">Corretta a mano. <button type="button" class="btn link" data-r-suo>Riporta com'era</button></p>` : ""}${daDoveHtml(origineRisorsa(ctx.C, ctx.S, ctx.X, r))}`;
    },
    tocco(b, p) {
      if (toccoDaDove(ctx, b, () => apriRisorsa(ctx, k, { indietro }))) return true;
      if (b.dataset.rUsa) { const r = trova(); ctx.salva({ [k]: Math.max(0, Math.min(r.max, (ctx.S[k] || 0) + +b.dataset.rUsa)) }); }
      else if ("rSuo" in b.dataset) ctx.salva(cambiaRisorsa(ctx.C, ctx.S, k, null));
      else return false;
      p.disegna(); return true;
    },
    comandi: () => [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(togliRisorsa(ctx.S, k), prima.mia ? `Tolta: ${prima.nome}` : `Tolta: ${prima.nome}. La rimetti da «Aggiungi»`) },
      { id: "modifica", nome: "Modifica", tono: "up" },
    ],
  });
}

/** Quanti slot si hanno, livello per livello. */
export function apriSlot(ctx, { indietro = null } = {}) {
  const adesso = () => { const r = ctx.C.risorse(ctx.S.level, ctx.X, ctx.S); return Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, (r.find(x => x.k === "slot" + (i + 1)) || { max: 0 }).max])); };
  const corretti = Object.keys((ctx.S.mano || {}).ris || {}).filter(k => /^slot\d$/.test(k));
  return apriPagina(ctx, {
    indietro,
    modulo: {
      titolo: "Slot degli incantesimi", si: "Salva", aiuto: "Quanti ne hai in tutto, livello per livello. Li calcola l'app dalla classe: se un oggetto o il master te ne dà di più, scrivilo qui.",
      campi: Array.from({ length: 9 }, (_, i) => ({ id: String(i + 1), tipo: "numero", etichetta: `${i + 1}° livello`, mezza: true, min: 0, max: 20 })),
      valori: adesso, dopo: v => conSlot(ctx.C, ctx.S, v), detto: () => "Slot salvati", anteprima: () => "",
      ...(corretti.length ? { togli: { nome: "Riporta com'erano", tono: "", dopo: () => corretti.reduce((S, k) => cambiaRisorsa(ctx.C, S, k, null), ctx.S), detto: "Slot tornati quelli della classe" } } : {}),
    },
  });
}
