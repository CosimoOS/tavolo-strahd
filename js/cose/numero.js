/* Un numero della scheda, toccandolo: quanto vale, da dove viene, e meno e più per portarlo dove deve stare.
   Vale per tutti: punteggi, tiri salvezza, abilità, CA, iniziativa, velocità, PF massimi, attacchi, CD degli incantesimi…
   I conti stanno in regole/numeri.js; la competenza a mano in regole/aMano.js. */
import { clone, sg } from "../regole/base.js";
import { AB, ABL, SERVE, SERVE_TS } from "../regole/abilita.js";
import { caScritta } from "../regole/armature.js";
import { conCompetenza, conMano, conTs, manoDi } from "../regole/aMano.js";
import { caratteristicaDi, conNumero, numero, scriviMetri, senzaCorrezione } from "../regole/numeri.js";
import { origineAbilita } from "../regole/origine.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { velocitaOra } from "../regole/condizioni.js";
import { apriPagina, esc } from "./pagina.js";
import { apriEffetto, rigaEffetto, senzaEffetto } from "./effetto.js";

const GRADI = [[0, "Niente"], [0.5, "Metà"], [1, "Competenza"], [2, "Doppia"]];
const nomeGrado = g => ({ 0: "nessuna competenza", 0.5: "metà competenza", 1: "competenza", 2: "competenza doppia" })[g];
/* che cos'è, in una riga, per chi non se lo ricorda */
const CHE = {
  ca: "Quanto è difficile colpirti.", vel: "Quanto ti muovi in un turno.", ini: "Si somma al d20 all'inizio di uno scontro.", pp: "Quello che noti senza cercare.",
  comp: "Entra in tutto ciò in cui hai competenza.", pf: "Quanti danni reggi prima di cadere.", attacchi: "Quanti colpi dai con l'azione di Attacco.", critico: "Con quali numeri sul d20 il colpo è critico.",
  cd: "Che cosa deve fare chi resiste ai tuoi incantesimi.", magia: "Si somma al d20 quando attacchi con un incantesimo.", ts: "Si somma a tutti e sei i tiri salvezza.", colpire: "Si somma a tutti i tuoi tiri per colpire.", danni: "Si somma ai danni di tutte le tue armi.",
};
/* come si calcola, dove i pezzi da soli non lo dicono */
const COME = {
  pf: "Al 1° livello: il dado vita pieno più la Costituzione. A ogni livello dopo: un tiro del dado, o la sua media, più la Costituzione.",
  comp: "Cresce con il livello del personaggio: +2 dal 1°, +3 dal 5°, +4 dal 9°, +5 dal 13°, +6 dal 17°.",
};
const COME_PUNTEGGIO = "Il modificatore è metà di quello che supera 10, per difetto: 14 dà +2, 15 ancora +2, 16 dà +3.";

/** prima: la scheda com'era quando si è aperta la pagina: chiudendola si può annullare tutto in un colpo. */
export function apriNumero(ctx, cosa, { classe, indietro = null, prima = clone(ctx.S) } = {}) {
  const n = () => numero(ctx.C, ctx.S, ctx.X, cosa, classe), carta = AB.includes(cosa), ts = cosa.startsWith("ts:") && cosa.slice(3), ab = cosa.startsWith("ab:") && cosa.slice(3);
  if (!n()) return null;
  const cosPrima = Math.floor((ctx.S.scores.cos - 10) / 2);          // per proporre i PF in più se la Costituzione cambia
  const scrivi = q => cosa === "vel" ? `${q < 0 ? "−" : "+"}${scriviMetri(Math.abs(q))}` : sg(q);
  const porta = (n1, p) => { ctx.salva(conNumero(ctx.C, ctx.S, cosa, n1, classe)); p.disegna(); };

  const aMano = () => cosa === "ca" ? caScritta(ctx.S, ctx.X.voci) : null;   // la CA di prima, se da quando si è accesa l'armatura la conta l'app
  /* la competenza: un'abilità ha quattro gradi, un tiro salvezza due. Se è diversa da quella che la scheda sa da sola, si può riportare */
  function competenza(X) {
    if (ab) {
      const s = X.skills.find(x => x.n === ab), mia = manoDi(ctx.S, "ab", ab) != null, da = s.auto ? origineAbilita(ctx.C, ctx.S, ab) : "";
      return `<section class="cosa-parte"><h3>Competenza</h3><div class="seg">${GRADI.map(([g, t]) => `<button type="button" data-n-grado="${g}" aria-pressed="${s.grado === g}">${t}</button>`).join("")}</div>
        ${mia ? `<p class="cosa-nota">Scelta a mano: di suo ha ${nomeGrado(s.auto)}. <button type="button" class="btn link" data-n-suo>Riporta com'era</button></p>` : da ? `<p class="cosa-nota">Ti arriva ${esc(da)}.</p>` : ""}</section>`;
    }
    const k = ts || (carta && cosa); if (!k) return "";
    const mia = manoDi(ctx.S, "ts", k) != null;
    return `<section class="cosa-parte"><h3>Tiro salvezza${carta ? ` <b class="num">${sg(X.saves[k])}</b>` : ""}</h3><label class="spunta"><input type="checkbox" data-n-ts${X.tsComp[k] ? " checked" : ""}><span>Competenza nel tiro salvezza su ${ABL[k]}</span></label>
      ${mia ? `<p class="cosa-nota">Scelta a mano. <button type="button" class="btn link" data-n-suo>Riporta com'era</button></p>` : ""}
      ${carta ? `<button type="button" class="bv piccolo" data-n-vai="ts:${k}">Da dove viene</button>` : ""}</section>`;
  }
  /* gli effetti in corso che toccano questo numero, più «tutti i tiri salvezza» per ognuno di loro */
  const suoi = () => (ctx.S.effetti || []).filter(e => !e.mano && (e.cosa === cosa || (ts && e.cosa === "ts")));

  return apriPagina(ctx, {
    indietro,
    /* si salva a ogni tocco: chiudendo la pagina si dice che cosa è cambiato, e si può tornare indietro */
    chiuso() { const v = confronta(ctx.C, prima, ctx.S); ctx.C.vediStato(ctx.S); if (v.length) ctx.ricorda(inBreve(v), prima); },
    vedi() {
      const v = n(), X = ctx.X, eff = suoi(), piu = carta && cosa === "cos" ? Math.floor((ctx.S.scores.cos - 10) / 2) - cosPrima : 0;
      const sotto = ts ? SERVE_TS[ts] : ab ? `${SERVE[ab]} Abilità di ${caratteristicaDi(cosa)}.` : carta ? `Modificatore ${sg(X.M[cosa])}` : CHE[cosa] || "";
      const ora = cosa === "vel" ? velocitaOra({ ...ctx.S, vel: X.vel }) : {};
      return `<div class="cosa-testa"><div><h2 class="domanda">${esc(cosa === "ca" ? "Classe Armatura" : v.nome)}</h2>${sotto ? `<p class="aiuto">${esc(sotto)}</p>` : ""}</div></div>
        <div class="cosa-num" style="--car:${String(v.testo).length}"><button type="button" class="btn step" data-n-d="-1" aria-label="Meno"${v.valore <= v.min ? " disabled" : ""}>−</button>
          <input type="text" inputmode="decimal" data-n-scritto value="${esc(v.testo)}" aria-label="${esc(v.nome)}" autocomplete="off">
          <button type="button" class="btn step" data-n-d="1" aria-label="Più"${v.valore >= v.max ? " disabled" : ""}>+</button></div>
        <p class="cosa-nota centro" role="status">${v.corretto ? `Corretto a mano: ${scrivi(v.corretto)}. <button type="button" class="btn link" data-n-riporta>Riporta com'era</button>`
          : ora.per ? `Adesso è ${esc(ora.metri)} (${esc(ora.per.toLowerCase())}: ${esc(ora.che.toLowerCase())}). Questa è la base: torna quando finisce.`
          : v.scritto ? "È scritto sulla scheda: se lo cambi resta così." : "Lo calcola l'app: se lo cambi, la differenza resta anche salendo di livello."}</p>
        ${aMano() != null ? `<p class="cosa-nota centro">La conta da ciò che ${ctx.master ? "ha" : "hai"} addosso. Prima era&nbsp;${aMano()}, scritta a mano. <button type="button" class="btn link" data-n-scritta>Torna a quella</button></p>` : ""}
        ${piu ? `<div class="cosa-avviso"><p>Con la Costituzione cambiata, ai PF massimi ${piu > 0 ? "andrebbero aggiunti" : "andrebbero tolti"} ${Math.abs(piu) * X.L} punti, ${Math.abs(piu)} per livello.</p><button type="button" class="bv piccolo oro" data-n-cos="${piu * X.L}">${piu > 0 ? "Aggiungili" : "Toglili"}</button></div>` : ""}
        ${v.voci.length ? vociHtml(v, scrivi, carta ? COME_PUNTEGGIO : COME[cosa]) : ""}
        ${competenza(X)}
        <section class="cosa-parte"><h3>Bonus che va e viene</h3>${eff.length ? `<div class="cosa-lista">${eff.map(e => rigaEffetto(ctx, e)).join("")}</div>` : `<p class="cosa-nota">Un incantesimo, una pozione, un oggetto: quando finisce, il numero torna com'era.</p>`}
          <button type="button" class="bv piccolo" data-n-effetto>Aggiungi un bonus</button></section>`;
    },
    cambio(el, p) {
      if (el.matches("[data-n-ts]")) { ctx.salva(conTs(ctx.C, ctx.S, ts || cosa, el.checked)); return p.disegna(); }
      if (!el.matches("[data-n-scritto]")) return;
      const t = parseFloat(el.value.replace("−", "-").replace(",", ".")); if (Number.isFinite(t)) porta(t, p); else p.disegna();
    },
    tocco(b, p) {
      const d = b.dataset, qui = () => apriNumero(ctx, cosa, { classe, indietro, prima });
      if (d.nD) { const v = n(); porta(v.valore + +d.nD * v.passo, p); }
      else if ("nScritta" in d) { ctx.salva({ indossati: null, caContata: false }); p.disegna(); ctx.avvisa(`La CA torna quella scritta a mano: ${n().valore}`, 3600); }
      else if ("nRiporta" in d) { ctx.salva(senzaCorrezione(ctx.S, cosa)); p.disegna(); }
      else if (d.nGrado) { ctx.salva(conCompetenza(ctx.C, ctx.S, ab, +d.nGrado)); p.disegna(); }
      else if ("nSuo" in d) { ctx.salva(ab ? conMano(ctx.S, "ab", ab, null) : conMano(ctx.S, "ts", ts || cosa, null)); p.disegna(); }
      else if (d.nVai) apriNumero(ctx, d.nVai, { indietro: qui });
      else if (d.nCos) { ctx.salva(conNumero(ctx.C, ctx.S, "pf", numero(ctx.C, ctx.S, ctx.X, "pf").valore + +d.nCos)); p.chiudi(); }
      else if ("nEffetto" in d) apriEffetto(ctx, null, { cosa, indietro: qui });
      else if (d.effTogli) { ctx.salva(senzaEffetto(ctx.S, d.effTogli)); p.disegna(); }
      else if (d.apri && d.apri.startsWith("eff:")) apriEffetto(ctx, d.apri.slice(4), { indietro: qui });
      else return false;
      return true;
    },
  });
}
/* i pezzi di un numero: il primo è la base e si legge com'è, gli altri si sommano */
function vociHtml(v, scrivi, come) {
  const base = i => i === 0 && !v.segno && !["ts", "colpire", "danni"].includes(v.cosa);
  return `<section class="cosa-parte"><h3>Da dove viene</h3><dl class="cosa-voci">${v.voci.map(([n, q], i) => `<div><dt>${esc(n)}</dt><dd class="num">${esc(base(i) ? (v.cosa === "vel" ? scriviMetri(q) : String(q)) : scrivi(q))}</dd></div>`).join("")}</dl>${come ? `<p class="cosa-nota">${come}</p>` : ""}</section>`;
}

/** Tutte le abilità, o tutti i tiri salvezza, in un elenco: per chi arriva dal menu «Aggiungi» e vuole segnare una competenza. */
export function apriElencoNumeri(ctx, { indietro = null } = {}) {
  const qui = () => apriElencoNumeri(ctx, { indietro });
  return apriPagina(ctx, {
    indietro,
    vedi() {
      const X = ctx.X, riga = (cosa, nome, grado, v) => `<button type="button" class="riga riga-scelta" data-n-vai="${esc(cosa)}"><span class="riga-t"><b>${esc(nome)}</b><small>${grado ? nomeGrado(grado) : "nessuna competenza"}</small></span><span class="num cosa-q${grado ? " si" : ""}">${sg(v)}</span></button>`;
      return `<h2 class="domanda">Competenze</h2><p class="aiuto">Scegli dove: dentro si accende, si raddoppia o si toglie.</p>
        <section class="cosa-parte"><h3>Abilità</h3><div class="cosa-lista">${X.skills.map(s => riga("ab:" + s.n, s.n, s.grado, s.v)).join("")}</div></section>
        <section class="cosa-parte"><h3>Tiri salvezza</h3><div class="cosa-lista">${AB.map(k => riga("ts:" + k, ABL[k], X.tsComp[k] ? 1 : 0, X.saves[k])).join("")}</div></section>`;
    },
    tocco(b) { if (!b.dataset.nVai) return false; apriNumero(ctx, b.dataset.nVai, { indietro: qui }); return true; },
  });
}
