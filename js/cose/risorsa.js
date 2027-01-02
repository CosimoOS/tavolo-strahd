/* Una cosa che si conta: quante volte, quando torna, che cosa fa. Qui le losanghe sono grandi e si toccano una per una; «Usa» ne segna una,
   e se è un potere che cura porta dritto al cuore. Le riserve di punti si spendono a numeri.
   Quella di una classe si corregge o si nasconde; se ne scrivono di nuove. E gli slot degli incantesimi, tutti insieme.
   I conti stanno in regole/aMano.js e regole/losanghe.js. */
import { cambiaRisorsa, conSlot, manoDi, nuovaRisorsa, quandoTorna, senzaRiposo, togliRisorsa } from "../regole/aMano.js";
import { posti, toccaScheda } from "../regole/losanghe.js";
import { origineRisorsa } from "../regole/origine.js";
import { massimo } from "../regole/pf.js";
import { figuraDi } from "../regole/qualeFigura.js";
import { dadoDiCura } from "../regole/segnaPf.js";
import { tabellaRisorse } from "../regole/tabelle.js";
import { dadiColLungo, perDado } from "../regole/riposo.js";
import { FREGIO, esc, los, medaglio } from "../disegno/pezzi.js";
import { suComputer } from "../schermo.js";
import { vociStemma } from "../stemmi.js";
import { daDoveHtml, toccoDaDove } from "./origine.js";
import { apriPagina, isola, titolo } from "./pagina.js";
import { apriPf } from "./pf.js";
import { apriStato } from "./stato.js";

export const TORNA = { breve: "con ogni riposo", lungo: "con il riposo lungo", "": "quando li rimetti tu" };
/* le losanghe grandi stanno in file che non lasciano un avanzo storto: fino a sei su una riga, sette e otto a quattro, poi a cinque */
const fila = n => n <= 6 ? n : n <= 8 ? 4 : 5;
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
  const qui = () => apriRisorsa(ctx, k, { indietro });
  let quanti = 1;                                                  // quanti punti alla volta, per le riserve
  /* n sopra zero ne segna di usati, sotto zero ne rimette. Sul telefono prima il foglio scende: così il medaglione si vede vuotarsi */
  function segna(n, p) {
    const r = trova(), era = ctx.S[k] || 0, ora = Math.max(0, Math.min(r.max, era + n)), q = Math.abs(ora - era); if (!q) return;
    if (!suComputer()) p.via();
    ctx.conAnnulla({ [k]: ora }, r.punti || q > 1 ? `${r.nome}: ${n > 0 ? "spesi" : "rimessi"} ${q}` : `Segnato un uso: ${r.nome}`);
  }
  function usa(p) {
    const cura = !ctx.master && ctx.S.hp < massimo(ctx.S) && dadoDiCura(ctx.C, ctx.S, k); if (!cura) return segna(1, p);
    const { nome } = trova(); apriPf(ctx, "cura", { indietro: qui, con: { nome, nota: cura.detto, cambia: { [k]: (ctx.S[k] || 0) + 1 } } });
  }
  return apriPagina(ctx, {
    indietro, modulo, sulPosto: true,
    vedi() {
      const { C, S, X } = ctx, r = trova(), { restano, numeri } = tabellaRisorse(C, S, X).find(x => x.k === k), n = Math.min(quanti, r.max);
      const torna = (r.ogg && quandoTorna(r)) || TORNA[r.riposo] || TORNA[""];
      const conto = `<p class="n" role="status">${restano}<small> su ${r.max}</small></p>`;
      const usa = `<button type="button" class="b pieno largo" data-r-usa="1"${restano ? "" : " disabled"}>${restano ? "Usa" : r.max > 1 ? "Finiti" : "Già usato"}</button>`;
      const usi = `<div class="conta-g" style="--fila:${fila(r.max)};--l:${r.max === 6 ? 46 : 52}px">${los(k, r.max, posti((S.segni || {})[k], S[k], r.max))}${conto}</div>
        ${usa}`;
      const punti = () => `<div class="conta-g">${conto}<div class="passi grandi"><button type="button" data-r-piu="-1" aria-label="Uno in meno"${quanti > 1 ? "" : " disabled"}>−</button><input class="n" inputmode="numeric" maxlength="3" aria-label="Quanti alla volta" data-r-quanti value="${quanti || ""}"><button type="button" data-r-piu="1" aria-label="Uno in più"${quanti < r.max ? "" : " disabled"}>+</button></div></div>
        <div class="coppia"><button type="button" class="b" data-r-usa="-1"${n && restano < r.max ? "" : " disabled"}>Rimetti ${n || ""}</button><button type="button" class="b pieno" data-r-usa="1"${n && n <= restano ? "" : " disabled"}>Spendi ${n || ""}</button></div>`;
      /* i dadi vita: quanti se ne possono spendere, quanti sono già spesi, e che cosa rende ogni riposo */
      const spesi = r.max - restano, recupera = ctx.master ? "Recupera" : "Recuperi", dadi = () => `${FREGIO}<div class="conta-g dadi-v" style="--fila:${fila(r.max)};--l:${r.max === 6 ? 46 : 52}px"><p role="status"><b>${restano} su ${r.max}</b> ${r.max === 1 ? "disponibile" : "disponibili"}</p>${los(k, r.max, posti((S.segni || {})[k], S[k], r.max))}<p class="poco">${spesi} ${spesi === 1 ? "speso" : "spesi"}</p></div>
        <dl class="dadi-r"><div><dt>Riposo breve</dt><dd>${recupera} ${perDado(C, S)} PF per ogni dado speso.</dd></div><div><dt>Riposo lungo</dt><dd>${recupera} ${dadiColLungo(S) === 1 ? "un dado speso" : `fino a ${dadiColLungo(S)} dadi spesi`}.</dd></div></dl>
        ${ctx.riposa ? `<button type="button" class="b pieno largo" data-r-riposo${restano ? "" : " disabled"}>${restano ? "Fai un riposo breve" : "Finiti"}</button>` : usa}`;
      return `${isola(ctx, `<div class="ste-t${dv ? " di-chi" : ""}">${medaglio(figuraDi(r.nome, "altro"), vociStemma(C.stemma).colore, { usi: restano / Math.max(1, r.max) })}<div>${titolo(ctx, esc(r.nome))}<p class="poco">${dv ? esc(C.classiPerLivello(S).filter(c => c.livello > 0).map(c => `${c.nome} ${c.livello}`).join(" · ")) : `${r.max > 1 ? "Tornano" : "Torna"} ${esc(torna)}`}</p></div></div>
        ${dv ? dadi() : numeri ? punti() : usi}${(dv && !manoDi(S, "ris", k) ? "" : senzaRiposo(r.testo)).split(/\n+/).filter(x => x.trim()).map(x => `<p class="cosa">${esc(x)}</p>`).join("")}
        ${manoDi(S, "ris", k) ? `<div class="sotto-l"><p class="poco">Corretta a mano.</p><button type="button" class="b piccolo" data-r-suo>Riporta com'era</button></div>` : ""}`)}${daDoveHtml(origineRisorsa(C, S, X, r))}`;
    },
    scritto(el, p) { if (!("rQuanti" in el.dataset)) return; quanti = Math.min(trova().max, +el.value.replace(/\D/g, "") || 0); el.value = quanti || ""; p.disegna(); },
    tocco(b, p) {
      const d = b.dataset;
      if (toccoDaDove(ctx, b, qui)) return true;
      if (b.classList.contains("pip")) ctx.salva(toccaScheda(ctx.S, k, trova().max, +d.i));
      else if (d.rPiu) { quanti = Math.max(1, Math.min(trova().max, quanti + +d.rPiu)); const i = document.querySelector("#passi [data-r-quanti]"); if (i) i.value = quanti; }
      else if (d.rUsa) { if (tabellaRisorse(ctx.C, ctx.S, ctx.X).find(x => x.k === k).numeri) segna(+d.rUsa * quanti, p); else usa(p); return true; }
      else if ("rRiposo" in d) { apriStato(ctx, "riposo", "breve", { indietro: qui }); return true; }
      else if ("rSuo" in d) ctx.salva(cambiaRisorsa(ctx.C, ctx.S, k, null));
      else return false;
      p.disegna(); return true;
    },
    comandi: () => [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(togliRisorsa(ctx.S, k), prima.mia ? `Tolta: ${prima.nome}` : `Tolta: ${prima.nome}. La rimetti da «Aggiungi»`) },
      { id: "modifica", nome: "Modifica" },   // d'oro è già «Usa»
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
