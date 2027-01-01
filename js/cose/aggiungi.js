/* «Aggiungi»: tutto quello che si può mettere sulla scheda, in un menu solo. Prima ciò che nel manuale si sceglie (uno stile, un talento,
   una manovra in più), poi ciò che si scrive a mano; in fondo, ciò che si è tolto e si può rimettere. */
import { icona } from "../icone.js";
import { conMano, nascosti } from "../regole/aMano.js";
import { aggiunte } from "../regole/percorso.js";
import { apriAggiunta } from "../scelteFinestra.js";
import { apriIncantesimi } from "../sceltaIncantesimi.js";
import { apriOggetti } from "../sceltaOggetti.js";
import { apriArma, apriScorta } from "./attacco.js";
import { apriCompetenza, apriResistenze } from "./competenza.js";
import { apriEffetto } from "./effetto.js";
import { apriIncantesimo } from "./incantesimo.js";
import { apriElencoNumeri } from "./numero.js";
import { apriPrivilegio } from "./privilegio.js";
import { apriRisorsa } from "./risorsa.js";
import { apriPagina, esc, parte } from "./pagina.js";

const voce = (id, nome, sotto) => `<button type="button" class="riga riga-scelta" data-agg="${esc(id)}"><span class="riga-t"><b>${esc(nome)}</b><small>${esc(sotto)}</small></span>${icona("destra", "freccia")}</button>`;
/* ciò che si è tolto e si può rimettere */
const tolti = v => `<div class="cosa-lista">${v.map(x => `<div class="eff-riga"><span class="riga-t"><b>${esc(x.nome)}</b></span><button type="button" class="btn link" data-agg-rimetti="${esc(`${x.tipo}|${x.chiave}`)}">Rimetti</button></div>`).join("")}</div>`;
const rimetti = (ctx, r) => { const i = r.indexOf("|"); ctx.salva(conMano(ctx.S, r.slice(0, i), r.slice(i + 1), null)); };
const elenco = righe => `<div class="cosa-menu">${righe.join("")}</div>`;
/* le prime opzioni, per capire di che cosa si parla: «Duellare, Tiro, Protezione…» */
const primi = o => { const v = o.slice(0, 3).map(x => x.nome); return `${v.join(", ")}${o.length > 3 ? "…" : ""}`; };

/* ciò che si scrive a mano: chiave, nome, una riga che lo spiega, che cosa apre */
const A_MANO = [
  ["ogg", "Oggetto nell'inventario", "Dall'elenco, con la sua descrizione, o scritto da te", (ctx, o) => apriOggetti(ctx, o)],
  ["priv", "Privilegio o tratto", "Uno stile, un dono, un tratto: scegli tu a che cosa appartiene", (ctx, o) => apriPrivilegio(ctx, null, o)],
  ["eff", "Bonus o effetto", "Un numero che cambia finché dura: un incantesimo, una pozione, una maledizione", (ctx, o) => apriEffetto(ctx, null, o)],
  ["ris", "Risorsa con gli usi", "Qualcosa che si usa un certo numero di volte e torna con un riposo", (ctx, o) => apriRisorsa(ctx, null, o)],
  ["atk", "Attacco", "Un'arma, un morso, un colpo particolare", (ctx, o) => apriArma(ctx, null, o)],
  ["mun", "Munizioni", "Frecce d'argento, dardi magici: da contare", (ctx, o) => apriScorta(ctx, null, o)],
  ["inc", "Incantesimo", "Dall'elenco, scritto da te, o dato da un dono", (ctx, o) => apriNuovoIncantesimo(ctx, o)],
  ["num", "Abilità e tiri salvezza", "Una competenza in più, anche doppia", (ctx, o) => apriElencoNumeri(ctx, o)],
  ["kv", "Competenza o lingua", "Armature, armi, strumenti, lingue; e allineamento, ideali, legami, difetti", (ctx, o) => apriCompetenza(ctx, null, o)],
  ["res", "Resistenza a un danno", "Fuoco, veleno, tagliente: i danni si dimezzano da soli", (ctx, o) => apriResistenze(ctx, o)],
];

/** quale: apre subito quella cosa («ris», «atk»…); «scelte»: solo ciò che nel manuale si sceglie; niente: il menu intero. */
export function apriAggiungi(ctx, { quale = "", indietro = null } = {}) {
  const diretto = A_MANO.find(x => x[0] === quale); if (diretto) return diretto[3](ctx, { indietro });
  const soloScelte = quale === "scelte", qui = () => apriAggiungi(ctx, { quale, indietro });
  const scelte = () => [...aggiunte(ctx.C, ctx.S), { id: "talento", titolo: "Talento" }, { id: "punti", titolo: "Aumento dei punteggi" }];
  const riga = (a, i) => voce(`s:${i}`, a.titolo, a.id === "talento" ? "Dal manuale, o inventato dal master" : a.id === "punti" ? "Due punti a una caratteristica, o uno a due" : `${a.nomeClasse ? `${a.nomeClasse}: ` : ""}${primi(a.opzioni)}`);
  return apriPagina(ctx, {
    indietro,
    vedi() {
      const via = soloScelte ? [] : nascosti(ctx.C, ctx.S, ctx.X), s = scelte().map(riga);
      return `<h2 class="domanda">${soloScelte ? "Aggiungi una scelta" : "Aggiungi alla scheda"}</h2>
        <p class="aiuto">${soloScelte ? "In più rispetto a quelle che ti danno i livelli. I bonus entrano subito nei numeri." : "Quello che aggiungi conta nei numeri come il resto, e si toglie quando vuoi."}</p>
        ${soloScelte ? elenco(s) : `${parte("Scritto da te", elenco(A_MANO.map(x => voce(x[0], x[1], x[2]))))}${parte("Dal manuale", elenco(s))}`}
        ${via.length ? parte("Tolto dalla scheda", tolti(via)) : ""}`;
    },
    tocco(b, p) {
      const k = b.dataset.agg, r = b.dataset.aggRimetti;
      if (r) { rimetti(ctx, r); p.disegna(); return true; }
      if (!k) return false;
      if (k.startsWith("s:")) apriAggiunta(ctx, scelte()[+k.slice(2)], { indietro: qui });
      else A_MANO.find(x => x[0] === k)[3](ctx, { indietro: qui });
      return true;
    },
  });
}

/** Ciò che si è tolto da un elenco della scheda («ris», «priv», «atk», «inc»): si rimette con un tocco. */
export function apriTolti(ctx, tipo) {
  const v = () => nascosti(ctx.C, ctx.S, ctx.X).filter(x => x.tipo === tipo);
  return apriPagina(ctx, {
    vedi: () => `<h2 class="domanda">Tolto dalla scheda</h2><p class="aiuto">Le classi lo danno ancora: rimettendolo torna al suo posto.</p>${tolti(v())}`,
    tocco(b, p) { if (!b.dataset.aggRimetti) return false; rimetti(ctx, b.dataset.aggRimetti); if (v().length) p.disegna(); else p.chiudi(); return true; },
  });
}

/* un incantesimo: dall'elenco di una sua classe, o scritto a mano. Chi non ne lancia arriva subito a scriverlo */
function apriNuovoIncantesimo(ctx, { indietro }) {
  const classi = ctx.C.magie ? ctx.C.magie(ctx.S.level, ctx.X, ctx.S) : [];
  if (!classi.length) return apriIncantesimo(ctx, null, { indietro });
  const qui = () => apriNuovoIncantesimo(ctx, { indietro });
  return apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Un incantesimo</h2>${elenco([...classi.map(m => voce(`c:${m.id}`, `Dall'elenco: ${m.nome}`, `${m.preparati ? "Preparati" : "Conosciuti"} ${m.scelti.length} di ${m.limite}. Si cerca anche tra quelli delle altre classi`)),
      voce("mio", "Scrivilo tu", "Di un altro manuale, o inventato dal master"), voce("dono", "Da un oggetto o da un dono", "Con i suoi usi: non spende gli slot")])}`,
    tocco(b) {
      const k = b.dataset.agg; if (!k) return false;
      if (k.startsWith("c:")) apriIncantesimi(ctx, k.slice(2)); else apriIncantesimo(ctx, null, { dono: k === "dono", indietro: qui });
      return true;
    },
  });
}
