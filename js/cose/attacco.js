/* Un attacco della scheda: quanto colpisce, quanti danni fa e da dove vengono i numeri; si corregge tutto, o se ne scrive uno nuovo.
   Se si fa con un oggetto che ha delle cariche (la Mazza del terrore) si spendono anche da qui, o si legge che cosa manca per farlo.
   E le munizioni che si contano. I conti stanno in regole/attacchi.js e regole/munizioni.js. */
import { aggiungiOggetto, calcola, dado, danniDi, sg } from "../regole/base.js";
import { AB, ABL } from "../regole/abilita.js";
import { FACCE, NOMI_ARMI, TIPI_ATTACCO, ancheNelloZaino, caricheDi, conArma, danniDetti, togliArma, valoriArma, valoriDaOggetto } from "../regole/attacchi.js";
import { conMano } from "../regole/aMano.js";
import { aggiungiScorta, cambiaScorta, scortaAlPosto, togliScorta } from "../regole/munizioni.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { opzioni } from "../campagna.js";
import { apriPagina, esc, parte, testa, testo, voci } from "./pagina.js";
import { cambiaQui, caricheHtml, indossa, parla, sintonia, spese, titoloCariche } from "./usare.js";

/* un danno che non si tira (il colpo senz'armi): tanti danni quanti sono i «dadi» */
const DADI = [...FACCE.map(f => [f, `d${f}`]), [1, "1 fisso"]];
const scritto = q => q.map(([n, x]) => [n, sg(x)]);
const conta = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;

/* le cariche della cosa con cui si attacca. Finché non contano si dice perché, con il comando per farle contare */
const MANCA = { zaino: ["è nello zaino", "Metti nello zaino"], sintonia: ["è in sintonia con", "Metti in sintonia"], addosso: ["è addosso a", "Indossa"] };
function cariche(ctx, c) {
  if (!c.manca) return caricheHtml(c.d, c);
  const [quando, comando] = MANCA[c.manca], chi = c.manca === "zaino" ? "" : parla(ctx, " te", " chi ce l'ha");
  return parte(titoloCariche(c.d, c.max), `<p class="cosa-nota">${c.max === 1 ? "Si può usare" : `Ne ha ${c.max}. Si possono usare`} quando ${quando}${chi}.</p><div class="ogg-tasti"><button type="button" class="btn up" data-a-usa="${c.manca}">${comando}</button></div>`);
}

/** id: quale attacco della scheda; null per scriverne uno nuovo. nome: già scritto; daOggetto: l'arma dello zaino da cui prendere i numeri. */
export function apriArma(ctx, id = null, { nome = "", daOggetto = null, indietro = null, finito = null } = {}) {
  const trova = () => ctx.X.atk.find(a => a.id === id), prima = id && trova(); if (id && !prima) return null;
  const sua = prima && prima.propria;                             // lo dà la sottoclasse: correggendolo diventa una copia tua, e la prende al suo posto
  const nuova = !prima;
  let dallElenco = "", sceltoZaino = false;                       // il nome da cui si è già compilato; la spunta dello zaino messa o tolta a mano
  const tipi = v => [...new Set([...TIPI_ATTACCO, ...(v.t && !TIPI_ATTACCO.includes(v.t) ? [v.t] : [])])].map(t => [t, t]);
  const modulo = {
    titolo: nuova ? "Un attacco" : prima.n, si: nuova ? "Aggiungi" : "Salva",
    aiuto: nuova ? "Scrivi il nome di un'arma del manuale e il resto si compila da solo, oppure inventala: la competenza e gli stili li aggiunge l'app." : sua ? "Te lo dà la sottoclasse: da qui in poi vale quello che scrivi tu." : "",
    campi: [
      { id: "nome", tipo: "testo", etichetta: "Nome", segnaposto: "Es. Spada lunga", elenco: nuova ? NOMI_ARMI : null },
      { id: "quanti", tipo: "numero", etichetta: "Dadi di danno", mezza: true, min: 0, max: 20 },
      { id: "facce", tipo: "scelta", etichetta: "Che dado", mezza: true, opzioni: DADI },
      { id: "t", tipo: "scelta", etichetta: "Tipo di danno", mezza: true, opzioni: tipi },
      { id: "magic", tipo: "numero", etichetta: "Arma magica", mezza: true, segno: true, min: 0, max: 5, aiuto: "Vale per colpire e per i danni." },
      { id: "ab", tipo: "scelta", etichetta: "Caratteristica", opzioni: [["for", "Forza"], ["des", "Destrezza"], ["fin", "La migliore tra Forza e Destrezza"], ...AB.slice(2).map(k => [k, ABL[k]]), ["", "Nessuna"]] },
      { id: "mani", tipo: "scelta", etichetta: "Come si impugna", opzioni: [[1, "A una mano"], [2, "A due mani"], ["coppia", "Una per mano, in coppia"]], aiuto: "Lo guardano gli stili: Duellare vuole una mano sola." },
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
      return nuova ? { ...v, zaino: ancheNelloZaino(ctx.S, nome) } : v;
    },
    /* scritto per intero il nome di un'arma dell'elenco: si compila il resto (una volta sola per nome). La spunta dello zaino segue il nome finché non la si tocca */
    cambia: (v, k) => {
      if (!nuova) return;
      if (k === "zaino") sceltoZaino = true;
      if (k !== "nome") return;
      const n = v.nome.trim().toLowerCase(), a = dallElenco !== n && valoriArma(v.nome.trim());
      if (a) { dallElenco = n; Object.assign(v, a, { nome: v.nome }); }
      if (!sceltoZaino) v.zaino = ancheNelloZaino(ctx.S, v.nome);
    },
    manca: v => v.nome.trim() ? v.ranged && v.mun === "+" && !v.munNome.trim() ? "Scrivi che munizioni sono." : "" : "Scrivi il nome dell'arma.",
    dopo: v => {
      let N = conArma(ctx.S, v, nuova || sua ? null : id); if (!N) return null;
      if (sua) N = conMano(N, "atk", prima.n, { via: true });
      return v.zaino ? { ...N, inv: aggiungiOggetto(N.inv, v.nome.trim()) } : N;
    },
    anteprima: (v, N) => { const a = calcola(ctx.C, N).atk.find(x => x.id === (nuova || sua ? N.weapons.at(-1).id : id)); ctx.C.vediStato(ctx.S); return a ? `Per colpire <b>${sg(a.hit)}</b>, ${danniDi(a).length ? "danni " : ""}<b>${esc(danniDetti(a))}</b>.` : ""; },
    detto: (v, N) => nuova ? `Aggiunto agli attacchi: ${v.nome.trim()}` : [v.nome.trim(), inBreve(confronta(ctx.C, ctx.S, N))].filter(Boolean).join(". "),
  };
  if (nuova) return apriPagina(ctx, { indietro, finito, modulo });
  return apriPagina(ctx, {
    indietro, modulo,
    vedi() {
      const a = trova(), [p, ...altri] = danniDi(a), mun = a.mun && (ctx.S.munizioni || []).find(m => m.id === a.mun), c = caricheDi(ctx.S, a.n);
      return `${testa(a.n, [p && p.t.charAt(0).toUpperCase() + p.t.slice(1), a.note].filter(Boolean).join(" · "))}
        <div class="cosa-due"><div><span class="lbl">Per colpire</span><b class="num">${sg(a.hit)}</b></div><div><span class="lbl">Danni</span>${p ? `<b class="num">${dado(p)}</b><small>${esc([p.t, ...altri.map(x => `più ${dado(x)} ${x.t}`)].filter(Boolean).join(", "))}</small>` : `<b>nessuno</b>`}</div></div>
        ${testo(a.testo || (c && c.d.t))}
        ${c ? cariche(ctx, c) : ""}
        ${parte("Per colpire", voci(scritto(a.da.colpire)))}${a.da.danni.length ? parte("Ai danni", voci(scritto(a.da.danni))) : ""}
        ${mun ? `<p class="cosa-nota">Usa ${esc(mun.nome)}: ${mun.n === 1 ? "ne resta una" : `ne restano ${mun.n}`}.</p>` : ""}`;
    },
    tocco(b, p) {
      const k = b.dataset, a = trova(), c = (k.oUsa || k.aUsa) && caricheDi(ctx.S, a.n); if (!c) return false;
      if (k.oUsa) { ctx.salva(spese(c, +k.oUsa)); p.disegna(); }
      else if (c.manca === "zaino") cambiaQui(ctx, p, { inv: aggiungiOggetto(ctx.S.inv, a.n) }, `Nello zaino: ${a.n}`);
      else if (c.manca === "sintonia") sintonia(ctx, p, ctx.S.inv[c.posto], a.n);
      else indossa(ctx, p, c.posto);
      return true;
    },
    comandi: () => { const c = caricheDi(ctx.S, prima.n); return [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(sua ? conMano(ctx.S, "atk", prima.n, { via: true }) : togliArma(ctx.S, id), `Tolto dagli attacchi: ${prima.n}`) },
      !sua && { id: "parte", nome: "Metti da parte", fai: p => { p.chiudi(); ctx.daParte({ arma: id }); } },
      { id: "modifica", nome: "Modifica", tono: c && c.manca ? "" : "up" },   // d'oro solo se la pagina non ha già un comando suo
    ]; },
  });
}

/** Una scorta di munizioni da contare: id, o null per una nuova. */
export function apriScorta(ctx, id = null, { indietro = null } = {}) {
  const m = id === "comuni" ? { nome: "Munizioni", n: ctx.S.ammo || 0 } : (ctx.S.munizioni || []).find(x => x.id === id), dentro = id && ctx.S.inv.some((_, i) => (scortaAlPosto(ctx.S, i) || {}).id === id), usata = id && ctx.S.weapons.filter(w => id === "comuni" ? w.ammo && !w.mun : w.mun === id).map(w => w.n);
  return apriPagina(ctx, {
    indietro,
    modulo: {
      titolo: m ? m.nome : "Munizioni", si: m ? "Salva" : "Aggiungi",
      aiuto: m ? `${usata.length ? `Le usa ${usata.join(", ")}: a ogni tiro ne scende una.` : "Nessun'arma le usa ancora: scegli quale, aprendola dagli attacchi."}${dentro ? " Nello zaino leggi lo stesso numero." : ""}` : "Frecce d'argento, dardi magici: quelle che vuoi contare. Poi scegli quale arma le usa.",
      campi: [...(id === "comuni" ? [] : [{ id: "nome", tipo: "testo", etichetta: "Nome", max: 40, segnaposto: "Es. Frecce d'argento" }]), { id: "n", tipo: "numero", etichetta: "Quante", min: 0, max: 999 }],
      valori: () => ({ nome: m ? m.nome : "", n: m ? m.n : 20 }),
      manca: v => id === "comuni" || v.nome.trim() ? "" : "Scrivi come si chiamano.",
      dopo: v => m ? cambiaScorta(ctx.S, id, v) : { ...ctx.S, munizioni: aggiungiScorta(ctx.S, v.nome.trim(), v.n).munizioni },
      detto: v => m ? `${v.nome}: ${conta(v.n, "rimasta", "rimaste")}` : `Aggiunte: ${v.nome.trim()}`,
      ...(m && id !== "comuni" ? { togli: { nome: "Togli", dopo: () => togliScorta(ctx.S, id), detto: `Tolte: ${m.nome}` } } : {}),
    },
  });
}
