/* Un attacco della scheda: quanto colpisce, quanti danni fa e da dove vengono i numeri; si corregge tutto, o se ne scrive uno nuovo.
   E le munizioni che si contano. I conti stanno in regole/attacchi.js e regole/munizioni.js. */
import { aggiungiOggetto, calcola, quantita, sg } from "../regole/base.js";
import { AB, ABL } from "../regole/abilita.js";
import { FACCE, NOMI_ARMI, TIPI_ATTACCO, conArma, danniScritti, togliArma, valoriArma, valoriDaOggetto } from "../regole/attacchi.js";
import { conMano } from "../regole/aMano.js";
import { aggiungiScorta, cambiaScorta, togliScorta } from "../regole/munizioni.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { opzioni } from "../campagna.js";
import { apriPagina, esc, parte, testa, testo, voci } from "./pagina.js";

const dadiInPiu = a => (a.altri || []).map(x => `${x.n}d${x.f} ${String(x.t || "").toLowerCase()}`);
const tipoDi = a => `${danniScritti(a)}${a.t ? ` ${a.t.toLowerCase()}` : ""}`.trim();
const scritto = q => q.map(([n, x]) => [n, sg(x)]);
const conta = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;

/** id: quale attacco della scheda; null per scriverne uno nuovo. nome: già scritto; daOggetto: l'arma dello zaino da cui prendere i numeri. */
export function apriArma(ctx, id = null, { nome = "", daOggetto = null, indietro = null, finito = null } = {}) {
  const trova = () => ctx.X.atk.find(a => a.id === id), prima = id && trova(); if (id && !prima) return null;
  const sua = prima && prima.propria;                             // lo dà la sottoclasse: correggendolo diventa una copia tua, e la prende al suo posto
  const nuova = !prima, nelloZaino = n => ctx.S.inv.some(t => quantita(t).nome.toLowerCase() === n.trim().toLowerCase());
  let dallElenco = "";
  const tipi = v => [...new Set([...TIPI_ATTACCO, ...(v.t && !TIPI_ATTACCO.includes(v.t) ? [v.t] : [])])].map(t => [t, t]);
  const modulo = {
    titolo: nuova ? "Un attacco" : prima.n, si: nuova ? "Aggiungi" : "Salva",
    aiuto: nuova ? "Scrivi il nome di un'arma del manuale e il resto si compila da solo, oppure inventala: la competenza e gli stili li aggiunge l'app." : sua ? "Te lo dà la sottoclasse: da qui in poi vale quello che scrivi tu." : "",
    campi: [
      { id: "nome", tipo: "testo", etichetta: "Nome", segnaposto: "Es. Spada lunga", elenco: nuova ? NOMI_ARMI : null },
      { id: "quanti", tipo: "numero", etichetta: "Dadi di danno", mezza: true, min: 0, max: 20 },
      { id: "facce", tipo: "scelta", etichetta: "Che dado", mezza: true, opzioni: FACCE.map(f => [f, `d${f}`]) },
      { id: "t", tipo: "scelta", etichetta: "Tipo di danno", mezza: true, opzioni: tipi },
      { id: "ab", tipo: "scelta", etichetta: "Caratteristica", mezza: true, opzioni: [["for", "Forza"], ["des", "Destrezza"], ["fin", "La migliore tra Forza e Destrezza"], ...AB.slice(2).map(k => [k, ABL[k]]), ["", "Nessuna"]] },
      { id: "magic", tipo: "numero", etichetta: "Arma magica", mezza: true, segno: true, min: 0, max: 5, aiuto: "Vale per colpire e per i danni." },
      { id: "mani", tipo: "scelta", etichetta: "Come si impugna", mezza: true, opzioni: [[1, "A una mano"], [2, "A due mani"], ["coppia", "Una per mano, in coppia"]], aiuto: "Lo guardano gli stili: Duellare vuole una mano sola." },
      { id: "ranged", tipo: "si", etichetta: "È a distanza" },
      { id: "mun", tipo: "scelta", etichetta: "Munizioni", se: v => v.ranged, opzioni: () => [["", "Non ne usa"], ["comuni", opzioni().munizioniInfinite ? "Comuni, senza contarle" : "Comuni"], ...(ctx.S.munizioni || []).map(m => [m.id, `${m.nome} (${m.n})`]), ["+", "Nuove, da contare…"]] },
      { id: "munNome", tipo: "testo", etichetta: "Che munizioni", mezza: true, max: 40, segnaposto: "Es. Frecce d'argento", se: v => v.ranged && v.mun === "+" },
      { id: "munN", tipo: "numero", etichetta: "Quante", mezza: true, min: 0, max: 999, se: v => v.ranged && v.mun === "+" },
      { id: "tit", tipo: "titolo", etichetta: "Se serve" },
      { id: "comp", tipo: "si", etichetta: "Ha la competenza", aiuto: "Senza, il bonus di competenza non si somma per colpire." },
      { id: "adjHit", tipo: "numero", etichetta: "In più per colpire", mezza: true, segno: true, min: -20, max: 20 },
      { id: "adjDmg", tipo: "numero", etichetta: "In più ai danni", mezza: true, segno: true, min: -20, max: 40 },
      { id: "altroN", tipo: "numero", etichetta: "Altri dadi di danno", min: 0, max: 20, aiuto: "Per esempio 2d6 da fuoco di una spada magica. Zero se non ce ne sono." },
      { id: "altroF", tipo: "scelta", etichetta: "Che dado", mezza: true, opzioni: FACCE.map(f => [f, `d${f}`]), se: v => v.altroN > 0 },
      { id: "altroT", tipo: "scelta", etichetta: "Di che tipo", mezza: true, opzioni: TIPI_ATTACCO.map(t => [t, t]), se: v => v.altroN > 0 },
      { id: "note", tipo: "testo", etichetta: "Nota breve", max: 80, segnaposto: "Es. versatile 1d10, leggera, portata" },
      { id: "testo", tipo: "area", etichetta: "Descrizione", max: 1200, segnaposto: "Che cos'ha di speciale, da dove viene…" },
      ...(nuova ? [{ id: "zaino", tipo: "si", etichetta: "Metti anche nello zaino" }] : []),
    ],
    valori: () => {
      const sua = nuova && daOggetto && valoriDaOggetto(ctx.S, daOggetto); if (sua) { dallElenco = sua.nome.toLowerCase(); return { ...sua, zaino: false }; }
      const v = nuova ? { ...(valoriArma(nome) || valoriArma()), nome } : valoriArma(prima); if (nuova && valoriArma(nome)) dallElenco = nome.toLowerCase();
      return nuova ? { ...v, zaino: !nelloZaino(nome) } : v;
    },
    /* scritto per intero il nome di un'arma dell'elenco: si compila il resto (una volta sola per nome) */
    cambia: (v, k) => { if (!nuova || k !== "nome") return; const a = valoriArma(v.nome.trim()), n = v.nome.trim().toLowerCase(); if (!a || dallElenco === n) return; dallElenco = n; Object.assign(v, a, { nome: v.nome, zaino: !nelloZaino(v.nome) }); },
    manca: v => v.nome.trim() ? v.ranged && v.mun === "+" && !v.munNome.trim() ? "Scrivi che munizioni sono." : "" : "Scrivi il nome dell'arma.",
    dopo: v => {
      let N = conArma(ctx.S, v, nuova || sua ? null : id); if (!N) return null;
      if (sua) N = conMano(N, "atk", prima.n, { via: true });
      return v.zaino ? { ...N, inv: aggiungiOggetto(N.inv, v.nome.trim()) } : N;
    },
    anteprima: (v, N) => { const a = calcola(ctx.C, N).atk.find(x => x.id === (nuova || sua ? N.weapons.at(-1).id : id)); ctx.C.vediStato(ctx.S); return a ? `Per colpire <b>${sg(a.hit)}</b>, danni <b>${esc([tipoDi(a), ...dadiInPiu(a)].join(" + "))}</b>.` : ""; },
    detto: (v, N) => nuova ? `Aggiunto agli attacchi: ${v.nome.trim()}` : [v.nome.trim(), inBreve(confronta(ctx.C, ctx.S, N))].filter(Boolean).join(". "),
  };
  if (nuova) return apriPagina(ctx, { indietro, finito, modulo });
  return apriPagina(ctx, {
    indietro, modulo,
    vedi() {
      const a = trova(), mun = a.mun && (ctx.S.munizioni || []).find(m => m.id === a.mun);
      return `${testa(a.n, [a.t, a.note].filter(Boolean).join(" · "))}
        <div class="cosa-due"><div><span class="lbl">Per colpire</span><b class="num">${sg(a.hit)}</b></div><div><span class="lbl">Danni</span><b class="num">${esc(danniScritti(a) || dadiInPiu(a)[0] || "nessuno")}</b><small>${esc([a.dice[0] || a.mod ? a.t.toLowerCase() : "", ...dadiInPiu(a).slice(a.dice[0] || a.mod ? 0 : 1).map(x => `più ${x}`)].filter(Boolean).join(", "))}</small></div></div>
        ${testo(a.testo)}
        ${parte("Per colpire", voci(scritto(a.da.colpire)))}${a.da.danni.length ? parte("Ai danni", voci(scritto(a.da.danni))) : ""}
        ${mun ? `<p class="cosa-nota">Usa ${esc(mun.nome)}: ${mun.n === 1 ? "ne resta una" : `ne restano ${mun.n}`}.</p>` : ""}`;
    },
    comandi: () => [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(sua ? conMano(ctx.S, "atk", prima.n, { via: true }) : togliArma(ctx.S, id), `Tolto dagli attacchi: ${prima.n}`) },
      !sua && { id: "parte", nome: "Metti da parte", fai: p => { p.chiudi(); ctx.daParte({ arma: id }); } },
      { id: "modifica", nome: "Modifica", tono: "up" },
    ],
  });
}

/** Una scorta di munizioni da contare: id, o null per una nuova. */
export function apriScorta(ctx, id = null, { indietro = null } = {}) {
  const m = id === "comuni" ? { nome: "Munizioni", n: ctx.S.ammo || 0 } : (ctx.S.munizioni || []).find(x => x.id === id), usata = id && ctx.S.weapons.filter(w => id === "comuni" ? w.ammo && !w.mun : w.mun === id).map(w => w.n);
  return apriPagina(ctx, {
    indietro,
    modulo: {
      titolo: m ? m.nome : "Munizioni", si: m ? "Salva" : "Aggiungi",
      aiuto: m ? (usata.length ? `Le usa ${usata.join(", ")}: a ogni tiro ne scende una.` : "Nessun'arma le usa ancora: scegli quale, aprendola dagli attacchi.") : "Frecce d'argento, dardi magici: quelle che vuoi contare. Poi scegli quale arma le usa.",
      campi: [...(id === "comuni" ? [] : [{ id: "nome", tipo: "testo", etichetta: "Nome", max: 40, segnaposto: "Es. Frecce d'argento" }]), { id: "n", tipo: "numero", etichetta: "Quante", min: 0, max: 999 }],
      valori: () => ({ nome: m ? m.nome : "", n: m ? m.n : 20 }),
      manca: v => id === "comuni" || v.nome.trim() ? "" : "Scrivi come si chiamano.",
      dopo: v => m ? cambiaScorta(ctx.S, id, v) : { ...ctx.S, munizioni: aggiungiScorta(ctx.S, v.nome.trim(), v.n).munizioni },
      detto: v => m ? `${v.nome}: ${conta(v.n, "rimasta", "rimaste")}` : `Aggiunte: ${v.nome.trim()}`,
      ...(m && id !== "comuni" ? { togli: { nome: "Togli", dopo: () => togliScorta(ctx.S, id), detto: `Tolte: ${m.nome}` } } : {}),
    },
  });
}
