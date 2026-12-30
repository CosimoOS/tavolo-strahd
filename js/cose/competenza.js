/* Una riga di «Competenze» (armature, lingue, strumenti…) e le resistenze ai danni. Le regole stanno in regole/identita.js e regole/aMano.js. */
import { cambiaKv } from "../regole/identita.js";
import { conResistenza } from "../regole/aMano.js";
import { TIPI_DANNO } from "../regole/modifiche.js";
import { origineKv, origineResistenze } from "../regole/origine.js";
import { apriPagina, esc, parte, testa, testo, voci } from "./pagina.js";

/* chi la dà, e sotto che cosa: le parole sono lunghe, una riga ciascuno */
const righeKv = v => `<div class="cosa-menu">${v.map(([n, t]) => `<div class="riga"><span class="riga-t"><b>${esc(n)}</b><small>${esc(t)}</small></span></div>`).join("")}</div>`;

/** i: quale riga; null per una nuova. */
export function apriCompetenza(ctx, i = null, { indietro = null } = {}) {
  const r = i == null ? null : ctx.C.kv[i]; if (i != null && !r) return null;
  const chi = r ? origineKv(ctx.C, ctx.S, r[0]) : [];
  return apriPagina(ctx, {
    indietro,
    ...(r ? {
      vedi: () => `${testa(r[0])}${testo(r[1])}${chi.length ? `${parte("Da dove viene", righeKv(chi))}` : ""}`,
      comandi: () => [{ id: "modifica", nome: "Modifica", tono: "up" }],
    } : {}),
    modulo: {
      titolo: r ? r[0] : "Una competenza o una lingua", si: r ? "Salva" : "Aggiungi",
      aiuto: r ? "" : "Armature, armi, strumenti, lingue, o qualunque cosa da ricordare del personaggio. Per un'abilità o un tiro salvezza scegli «Abilità e tiri salvezza».",
      campi: [
        { id: "a", tipo: "testo", etichetta: "Titolo", max: 60, segnaposto: "Es. Lingue", elenco: ["Armature", "Armi", "Strumenti", "Lingue", "Sensi", "Allineamento", "Aspetto", "Tratti caratteriali", "Ideali", "Legami", "Difetti"] },
        { id: "b", tipo: "area", etichetta: "Che cosa", righe: 4, max: 600, segnaposto: "Es. Comune, Elfico, Draconico" },
      ],
      valori: () => r ? { a: r[0], b: r[1] } : { a: "", b: "" },
      manca: v => !v.a.trim() ? "Scrivi il titolo." : !v.b.trim() ? "Scrivi che cosa." : "",
      dopo: v => cambiaKv(ctx.S, ctx.C.kv, i, [v.a, v.b]), detto: v => `${r ? "Salvato" : "Aggiunto"}: ${v.a.trim()}`, anteprima: () => "",
      ...(r ? { togli: { nome: "Togli", dopo: () => cambiaKv(ctx.S, ctx.C.kv, i, null), detto: `Tolto: ${r[0]}` } } : {}),
    },
  });
}

/** Le resistenze: si accendono e si spengono con un tocco, da qualunque parte vengano. */
export function apriResistenze(ctx, { indietro = null } = {}) {
  return apriPagina(ctx, {
    indietro,
    vedi() {
      const ha = ctx.X.res, tutte = [...TIPI_DANNO, ...ha.filter(r => !TIPI_DANNO.some(t => t.toLowerCase() === r.toLowerCase()))];
      return `<h2 class="domanda">Resistenze</h2><p class="aiuto">I danni di questi tipi si dimezzano da soli, anche quando il master ti colpisce dall'app.</p>
        <div class="seg cosa-tipi">${tutte.map(t => `<button type="button" data-res="${esc(t)}" aria-pressed="${ha.some(r => r.toLowerCase() === t.toLowerCase())}">${esc(t)}</button>`).join("")}</div>
        ${parte("Da dove vengono", ha.length ? voci(origineResistenze(ctx.C, ctx.S, ctx.X)) : "")}
        <p class="cosa-nota">Se una resistenza dura poco (una pozione, un incantesimo), aggiungila agli effetti in corso: quando finisce la togli da lì.</p>`;
    },
    tocco(b, p) {
      if (!b.dataset.res) return false;
      ctx.salva(conResistenza(ctx.C, ctx.S, b.dataset.res, b.getAttribute("aria-pressed") !== "true")); p.disegna(); return true;
    },
  });
}
