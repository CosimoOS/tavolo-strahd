/* «Da dove viene»: la riga in fondo alla pagina di ogni cosa, che porta a chi la dà; la pagina di una classe, di un archetipo, della razza,
   del background (che cos'è, quando si sceglie, che cosa porta e a che livello); e «Le scelte fatte», da rivedere e cambiare.
   Le regole stanno in regole/origine.js. */
import { icona } from "../icone.js";
import { origineGruppo } from "../regole/origine.js";
import { chiaveRiga } from "../regole/percorso.js";
import { apriScelta, elencoScelte } from "../scelteFinestra.js";
import { aiPunti } from "../regole/testo.js";
import { apriPagina, esc, parte, testa, testo, voci } from "./pagina.js";

const freccia = () => icona("destra", "freccia");
/** La parte «Da dove viene» di una pagina. o: { gruppo?, nome, sotto, fonte? } di regole/origine.js; con il gruppo si tocca e si apre. */
export function daDoveHtml(o) {
  if (!o || !o.nome) return "";
  const sotto = [o.sotto, o.fonte].filter(Boolean).join(" · "), dentro = `<span class="riga-t"><b>${esc(o.nome)}</b>${sotto ? `<small>${esc(aiPunti(sotto))}</small>` : ""}</span>`;
  return parte("Da dove viene", `<div class="cosa-menu">${o.gruppo ? `<button type="button" class="riga riga-scelta" data-vai="${esc(o.gruppo)}">${dentro}${freccia()}</button>` : `<div class="riga">${dentro}</div>`}</div>`);
}
/** Il tocco su quella riga. qui(): come si riapre la pagina da cui si parte. Vero se era lei. */
export function toccoDaDove(ctx, b, qui) { if (!b.dataset.vai) return false; apriOrigine(ctx, b.dataset.vai, { indietro: qui }); return true; }

/* un livello per riga: i nomi, e per un archetipo anche che cosa fanno */
function livelliHtml(v, conTesto) {
  const livelli = [...new Set(v.map(x => x.livello))];
  return v.length ? `<dl class="orig-livelli">${livelli.map(l => { const suoi = v.filter(x => x.livello === l);
    return `<div><dt>${l}°</dt><dd>${conTesto ? suoi.map(x => `<p><b>${esc(x.nome)}</b>${x.testo ? ` <span>${esc(x.testo)}</span>` : ""}</p>`).join("") : `<p>${esc(suoi.map(x => x.nome).join(", "))}</p>`}</dd></div>`; }).join("")}</dl>` : "";
}

/** id: il nome-chiave di un gruppo della pagina «Privilegi» («guerriero.campione», «razza», «t:Doni oscuri»). */
export function apriOrigine(ctx, id, { indietro = null } = {}) {
  const trova = () => origineGruppo(ctx.C, ctx.S, id); if (!trova()) return null;
  const archetipo = id.includes(".") && !id.startsWith("t:");
  return apriPagina(ctx, {
    indietro,
    vedi() {
      const o = trova(), note = [...o.note, ...(o.fonte ? [["Manuale", o.fonte]] : [])];
      return `${testa(o.nome, o.che)}${testo(o.testo)}${voci(note)}
        ${parte("Che cosa ti dà già", livelliHtml(o.livelli.filter(l => l.ora), archetipo))}
        ${parte("Più avanti", livelliHtml(o.livelli.filter(l => !l.ora), archetipo))}`;
    },
    comandi() { const r = trova().riga; return [r && { id: "cambia", nome: "Cambia", fai: () => apriScelta(ctx, chiaveRiga(r), { indietro: () => apriOrigine(ctx, id, { indietro }) }) }]; },
  });
}

/** Tutto ciò che si è scelto salendo di livello, da correggere. aggiungi(indietro): il menu delle scelte in più. */
export function apriScelte(ctx, { indietro = null, aggiungi } = {}) {
  const qui = () => apriScelte(ctx, { indietro, aggiungi });
  return apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Le scelte fatte</h2><p class="aiuto">Quello che hai scelto salendo di livello. Ne tocchi una e la cambi, senza tornare indietro di livello.</p>
      <div class="cosa-menu orig-scelte">${elencoScelte(ctx.C.percorso(ctx.S), true) || `<p class="vuoto">Ancora nessuna.</p>`}</div>`,
    tocco(b) { if (!b.dataset.scelta) return false; apriScelta(ctx, b.dataset.scelta, { indietro: qui }); return true; },
    comandi: () => [{ id: "piu", nome: "Aggiungi una scelta", fai: () => aggiungi(qui) }],
  });
}
