/* Un incantesimo della scheda: che cosa fa, con quale CD; si riscrive, si toglie, e se ne scrivono di nuovi, anche quelli che
   non vengono da una classe (un oggetto, un dono), con i loro usi. I conti stanno in regole/magieScelte.js. */
import { sg } from "../regole/base.js";
import { chiedeTiro, comeSiLancia, etichettaIncantesimo, livelloDi } from "../regole/magia.js";
import { altriIncantesimi, metti, riportaIncantesimo, riscrivi, togliIncantesimo } from "../regole/magieScelte.js";
import { origineIncantesimo } from "../regole/origine.js";
import { ELENCO } from "../classi/incantesimi.js";
import { chiave } from "../regole/armature.js";
import { incantesimiDellOggetto } from "../regole/oggetti.js";
import { apriIncantesimoOggetto } from "./oggetto.js";
import { daDoveHtml, toccoDaDove } from "./origine.js";
import { apriNumero } from "./numero.js";
import { RIPOSI, TORNA } from "./risorsa.js";
import { fatti } from "../disegno/pezzi.js";
import { figuraIncantesimo } from "../regole/qualeFigura.js";
import { apriPagina, testaCon, testo } from "./pagina.js";

const TEMPI = ["Azione", "Azione bonus", "Reazione", "1 minuto", "10 minuti", "1 ora", "8 ore", "24 ore"];
const magie = ctx => ctx.C.magie ? ctx.C.magie(ctx.S.level, ctx.X, ctx.S) : [];
/* quello dell'elenco dell'app con quel nome: scrivendolo per intero si compila il resto */
const dellElenco = nome => { const n = String(nome || "").trim().toLowerCase(); return n ? ELENCO.find(i => i.n.toLowerCase() === n) || null : null; };
const valori = i => ({ n: i.n, liv: i.liv || 0, t: i.t || "", tempo: comeSiLancia(i), conc: !!i.conc, rituale: !!i.rituale });

/** nome: quale; null per uno nuovo. classe: di quale classe («paladino»), vuota per quelli che non vengono da una classe.
    dono: uno nuovo che viene da un oggetto o da un dono. parte: { n, liv } già scritti; finito: dove tornare dopo aver salvato.
    subito: si apre già sul modulo per correggerlo. */
export function apriIncantesimo(ctx, nome = null, { classe = "", dono = false, parte = {}, indietro = null, finito = null, subito = false } = {}) {
  const trova = () => {
    if (!classe) { const i = altriIncantesimi(ctx.S).find(x => x.n === nome); return i && { i, m: null }; }
    const m = magie(ctx).find(x => x.id === classe); if (!m) return null;
    const fisso = m.fissi.find(x => x.n === nome); if (fisso) return { i: { ...fisso, fisso: true }, m };
    const i = [...m.scelti, ...(m.trucchetti ? m.trucchetti.scelti : [])].find(x => x.n === nome); if (i) return { i, m };
    const mio = (ctx.S.incantesimiMiei || []).find(x => !x.extra && x.n === nome); return mio && { i: { ...mio, mio: true }, m };   // scritto da te, ma adesso non scelto
  };
  const nuovo = nome == null, qui = nuovo ? null : trova(); if (!nuovo && !qui) return null;
  /* lo fa lanciare un oggetto dello zaino: ha la sua pagina */
  if (qui && qui.i.ogg) { const p = ctx.S.inv.findIndex(t => chiave(t) === qui.i.ogg); return apriIncantesimoOggetto(ctx, p, incantesimiDellOggetto(ctx.S, ctx.S.inv[p]).findIndex(x => x.n === nome), { indietro }); }
  const classi = magie(ctx), diClasse = v => classi.find(m => m.id === v.da), fuori = v => !v.da || (!v.liv && !(diClasse(v) || {}).trucchetti);
  let scritto = "";
  const modulo = {
    titolo: nuovo ? "Un incantesimo" : nome, si: nuovo ? "Aggiungi" : "Salva",
    aiuto: nuovo ? "Scrivi il nome di uno del manuale e il resto si compila da solo, oppure inventalo." : qui.i.extra ? "" : `Vale solo ${ctx.master ? "su questa" : "sulla tua"} scheda: quello dell'elenco resta com'è.`,
    campi: [
      { id: "n", tipo: "testo", etichetta: "Nome", max: 60, segnaposto: "Es. Dardo incantato", elenco: nuovo ? ELENCO.map(i => i.n) : null },
      ...(nuovo && classi.length ? [{ id: "da", tipo: "scelta", etichetta: "Da dove viene", opzioni: [...classi.map(m => [m.id, m.nome]), ["", "Un oggetto, un dono, un talento"]] }] : []),
      { id: "liv", tipo: "scelta", etichetta: "Livello", mezza: true, opzioni: Array.from({ length: 10 }, (_, l) => [l, livelloDi({ liv: l })]) },
      { id: "tempo", tipo: "scelta", etichetta: "Si lancia con", mezza: true, opzioni: v => [...new Set([...TEMPI, ...(v.tempo ? [v.tempo] : [])])].map(t => [t, t]) },
      { id: "t", tipo: "area", etichetta: "Che cosa fa", righe: 5, max: 1200, segnaposto: "Es. una creatura entro 18 m fa un tiro salvezza su Destrezza o subisce 2d6 danni da fuoco" },
      { id: "conc", tipo: "si", etichetta: "Richiede concentrazione", mezza: true }, { id: "rituale", tipo: "si", etichetta: "Si può fare come rituale", mezza: true },
      { id: "tit", tipo: "titolo", etichetta: "Quanto lo puoi usare", se: fuori },
      { id: "max", tipo: "numero", etichetta: "Quante volte", mezza: true, min: 0, max: 50, se: fuori, aiuto: "Zero: quanto vuoi." },
      { id: "riposo", tipo: "scelta", etichetta: "Quando tornano", mezza: true, opzioni: RIPOSI, se: v => fuori(v) && v.max > 0 },
      { id: "cd", tipo: "numero", etichetta: "CD, se è sua", mezza: true, vuoto: true, min: 1, max: 40, se: fuori, segnaposto: "la tua" },
      { id: "colpire", tipo: "numero", etichetta: "Per colpire, se è suo", mezza: true, vuoto: true, segno: true, min: -10, max: 30, se: fuori, segnaposto: "il tuo" },
    ],
    valori: () => nuovo ? { n: parte.n || "", da: dono ? "" : classe || (classi[0] || { id: "" }).id, liv: parte.liv ?? 1, t: "", tempo: "Azione", conc: false, rituale: false, max: 0, riposo: "lungo", cd: "", colpire: "" }
      : (({ i }) => ({ ...valori(i), da: classe, max: i.max || 0, riposo: i.riposo ?? "lungo", cd: i.cd ?? "", colpire: i.colpire ?? "" }))(trova()),
    cambia: (v, k) => { const e = nuovo && k === "n" && dellElenco(v.n); if (!e || scritto === e.n) return; scritto = e.n; Object.assign(v, valori(e), { n: v.n }); },
    manca: v => v.n.trim() ? "" : "Scrivi il nome.",
    dopo: v => {
      const m = diClasse(v), chiave = m && (v.liv ? m.chiave : (m.trucchetti || m).chiave), e = nuovo && !fuori(v) && dellElenco(v.n);
      /* uno dell'elenco, com'è scritto lì: si mette tra i propri e basta, senza farne una copia */
      if (e && JSON.stringify({ ...valori(e), n: "" }) === JSON.stringify({ ...valori(v), tempo: v.tempo, n: "" })) return metti(ctx.S, chiave, e.n);
      return riscrivi(ctx.S, nuovo ? null : trova().i, { ...v, ...(fuori(v) ? { extra: true } : {}) }, chiave);
    },
    detto: v => nuovo ? `Aggiunto agli incantesimi: ${v.n.trim()}` : `Salvato: ${v.n.trim()}`, anteprima: () => "",
  };
  if (nuovo) return apriPagina(ctx, { indietro, finito, modulo });
  return apriPagina(ctx, {
    indietro, finito, modulo, subito,
    vedi() {
      const { i, m } = trova(), prima = classi[0], serve = chiedeTiro(i), cd = i.cd ?? (m || prima || {}).cd, col = i.colpire ?? (m || prima || {}).colpire;
      const restano = i.k ? Math.max(0, i.max - (ctx.S[i.k] || 0)) : 0;
      const numeri = [i.k && [`${restano}<span class="u">/${i.max}</span>`, i.max === 1 ? "uso" : "usi"], serve.colpire && col != null && [sg(col), "per colpire"], serve.cd && cd != null && [cd, "CD salvezza"]].filter(Boolean);
      return `${testaCon(ctx, figuraIncantesimo(i), i.n, { sotto: [livelloDi(i), etichettaIncantesimo(i, m && classi.length > 1 ? m.nome : "")].join(", "), usi: i.k ? restano / Math.max(1, i.max) : null, dopo: numeri.length ? fatti(numeri) : "" })}
        ${i.k ? `<p class="cosa-nota">${i.max > 1 ? "Gli usi tornano" : "L'uso torna"} ${TORNA[i.riposo ?? "lungo"]}.</p>` : ""}${testo(i.t) || `<p class="cosa-nota">Nessuna descrizione: scrivila con «Modifica».</p>`}
        ${i.fisso ? `<p class="cosa-nota">Non conta tra quelli che scegli.</p>` : i.extra ? `<p class="cosa-nota">Non usa gli slot.</p>` : ""}
        ${i.mio && dellElenco(i.n) ? `<p class="cosa-nota">Riscritto a mano. <button type="button" class="btn link" data-i-suo>Riporta com'era</button></p>` : ""}
        ${daDoveHtml(origineIncantesimo(ctx.C, ctx.S, i, m))}${m && serve.cd && i.cd == null ? `<button type="button" class="bv piccolo" data-i-cd>Come si arriva alla CD ${cd}</button>` : ""}`;
    },
    tocco(b, p) {
      const qui = () => apriIncantesimo(ctx, nome, { classe, indietro, finito });
      if (toccoDaDove(ctx, b, qui)) return true;
      if ("iCd" in b.dataset) { apriNumero(ctx, "cd", { classe, indietro: qui }); return true; }
      if (!("iSuo" in b.dataset)) return false; ctx.salva(riportaIncantesimo(ctx.S, nome)); p.disegna(); return true;
    },
    comandi: () => [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => { const { i } = trova(); p.fatto(togliIncantesimo(ctx.S, i), i.fisso ? `Tolto: ${i.n}. Lo rimetti da «Aggiungi»` : `Tolto: ${i.n}`); } },
      { id: "modifica", nome: "Modifica", tono: "up" },
    ],
  });
}
