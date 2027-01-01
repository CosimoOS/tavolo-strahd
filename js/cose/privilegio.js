/* Un privilegio, uno stile, un talento, un tratto di razza: che cosa fa, da dove viene; si riscrive, si cambia, si toglie.
   E uno nuovo scritto a mano, con i suoi usi e il suo bonus. I conti stanno in regole/aMano.js e regole/percorso.js. */
import { cambiaPrivilegio } from "../regole/aMano.js";
import { aggiungiPrivilegio, conManuale, delManuale, postiPrivilegi, riconosci } from "../regole/privilegi.js";
import { origineVoce } from "../regole/origine.js";
import { statoAsi } from "../regole/aumenti.js";
import { STILI } from "../regole/stili.js";
import { TALENTI } from "../regole/talenti.js";
import { chiaveRiga, siToglie, togliRiga } from "../regole/percorso.js";
import { coseDi } from "../regole/modifiche.js";
import { apriAggiunta, apriScelta } from "../scelteFinestra.js";
import { gruppiCose } from "./effetto.js";
import { daDoveHtml, toccoDaDove } from "./origine.js";
import { RIPOSI } from "./risorsa.js";
import { figuraDi } from "../regole/qualeFigura.js";
import { apriPagina, cheCambia, testaCon, testo } from "./pagina.js";

/* «A che cosa appartiene»: il menu, il titolo nuovo quando lo si scrive, e come si legge ciò che si è scelto */
const campiPosto = ctx => [
  { id: "dove", tipo: "scelta", etichetta: "A che cosa appartiene", gruppi: v => [...(v.dove ? [] : [["", [["", "Scegli…"]]]]), ...postiPrivilegi(ctx.C, ctx.S)], aiuto: v => v.dove === "altro" ? "Finisce in fondo, sotto «Altro»: quel titolo si vede solo se c'è qualcosa dentro." : "Il titolo sotto cui lo trovi tra i privilegi." },
  { id: "titolo", tipo: "testo", etichetta: "Il titolo", max: 40, segnaposto: "Es. Doni oscuri", se: v => v.dove === "titolo" },
];
const posto = v => v.dove === "titolo" ? `t:${v.titolo.trim()}` : v.dove;
const mancaPosto = v => !v.n.trim() ? "Scrivi come si chiama." : !v.dove ? "Scegli a che cosa appartiene: una classe, uno stile, la razza… o «Altro»." : v.dove === "titolo" && !v.titolo.trim() ? "Scrivi il titolo." : "";

/** quale: "gruppo.voce", il posto nell'elenco di C.gruppiPrivilegi; null per scriverne uno nuovo. */
export function apriPrivilegio(ctx, quale = null, { indietro = null } = {}) {
  if (quale == null) return apriPagina(ctx, { indietro, modulo: nuovo(ctx) });
  const gruppi = () => ctx.C.gruppiPrivilegi(ctx.S.level, ctx.X, ctx.S), [g0, v0] = quale.split(".").map(Number), G = gruppi()[g0], V = G && G.voci[v0]; if (!V) return null;
  const { chiave, da, i } = V[2], trova = () => gruppi().flatMap(g => g.voci).find(v => v[2].chiave === chiave && v[2].i === i) || V;
  /* uno stile, un talento, una manovra vengono da una scelta: si cambiano da lì */
  const riga = () => ctx.C.percorso(ctx.S).find(r => r.indice === i && (da === "stile" ? r.def.tipo === "stile" : da === "talento" ? r.def.tipo === "asi" : da === "scelta" && r.mano && !r.def.tipo));
  const scelta = ["stile", "talento", "scelta"].includes(da) && riga(), nome = V[0];
  /* scritto a mano, ma nel manuale c'è: con un tocco diventa quello vero, e conta nei numeri. Se chiede una scelta, si apre la sua finestra */
  const vero = () => { const v = trova(); return da === "mano" ? delManuale(ctx.C, ctx.S, v[0], v[2].dove) : null; };
  const conVero = r => conManuale(ctx.C, ctx.S, r, trova()[1], trova()[2]);
  const delLibro = () => { const r = vero(); if (!r) return "";
    return `<p class="cosa-nota">${r.pronto ? "Nel manuale c'è già. Scritto a mano si legge e basta; con «Fallo contare» entra nei numeri, e le tue parole restano." : "Nel manuale c'è già, e chiede una scelta: finché non la fai si legge e basta."}</p><p class="cambia-num">${r.pronto ? cheCambia(ctx, conVero(r)) : ""}</p>`; };
  return apriPagina(ctx, {
    indietro,
    vedi: () => { const [n, t, info] = trova(), g = gruppi().find(g => g.voci.some(v => v[2].chiave === info.chiave && v[2].i === info.i)) || G, o = origineVoce(ctx.C, ctx.S, g, trova()); return `${testaCon(ctx, figuraDi(n, g.id), n, { sotto: o.gruppo === g.id ? "" : `Adesso sta sotto «${g.titolo}»` })}${testo(t) || `<p class="cosa-nota">Ancora nessuna descrizione: scrivila con «Modifica».</p>`}
      ${delLibro()}${info.cambiata ? `<p class="cosa-nota">Cambiato a mano. <button type="button" class="btn link" data-p-suo>Riporta com'era</button></p>` : ""}${daDoveHtml(o)}`; },
    tocco(b, p) { if (toccoDaDove(ctx, b, () => apriPrivilegio(ctx, quale, { indietro }))) return true; if (!("pSuo" in b.dataset)) return false; const v = trova()[2]; ctx.salva(cambiaPrivilegio(ctx.S, v, { n: v.n0, t: v.t0, dove: v.d0 })); p.disegna(); return true; },
    comandi: () => [
      (!scelta || siToglie(scelta)) && { id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(scelta ? togliRiga(ctx.C, ctx.S, riga()) : cambiaPrivilegio(ctx.S, trova()[2], null), da === "scheda" ? `Tolto: ${nome}. Lo rimetti da «Aggiungi»` : `Tolto: ${nome}`) },
      { id: "modifica", nome: scelta ? "Riscrivi" : "Modifica", tono: scelta || vero() ? "" : "up" },
      vero() && { id: "vero", nome: vero().pronto ? "Fallo contare" : "Fai la scelta", tono: "up", fai: p => { const r = vero(); if (r.pronto) return p.fatto(conVero(r), `${r.nome}: adesso conta nei numeri`);
        apriAggiunta(ctx, { id: "talento" }, { asi: { ...statoAsi(), mode: "feat", feat: r.valore }, base: cambiaPrivilegio(ctx.S, trova()[2], null) }); } },
      scelta && { id: "cambia", nome: da === "talento" ? "Cambia talento" : da === "stile" ? "Cambia stile" : "Cambia", tono: "up", fai: () => apriScelta(ctx, chiaveRiga(riga())) },
    ],
    modulo: {
      titolo: nome, aiuto: da === "mano" ? "" : "Qui cambia solo quello che leggi: i numeri della scheda restano quelli.",
      campi: [{ id: "n", tipo: "testo", etichetta: "Nome", max: 60 }, { id: "t", tipo: "area", etichetta: "Che cosa fa", righe: 7, max: 1200 }, ...(scelta ? [] : campiPosto(ctx))],
      valori: () => ({ n: trova()[0], t: trova()[1], dove: trova()[2].dove, titolo: "" }), manca: mancaPosto,
      dopo: v => {
        /* con il nome e il posto di uno del manuale diventa quello, come quando lo si aggiunge */
        const info = trova()[2], r = da === "mano" ? delManuale(ctx.C, ctx.S, v.n, posto(v)) : null;
        return r && r.pronto ? conManuale(ctx.C, ctx.S, r, v.t, info) : cambiaPrivilegio(ctx.S, info, { n: v.n, t: v.t, ...(scelta ? {} : { dove: posto(v) }) });
      }, detto: v => `Salvato: ${v.n.trim()}`,
    },
  });
}

/* i nomi suggeriti mentre si scrive: gli stili, i talenti */
const nomi = () => [...STILI, ...TALENTI].map(x => x.nome);
const nuovo = ctx => ({
  titolo: "Un privilegio o un tratto", aiuto: "Uno stile, un talento, un dono, un tratto di razza: se nel manuale c'è, l'app lo riconosce dal nome.",
  campi: [
    { id: "n", tipo: "testo", etichetta: "Nome", max: 60, segnaposto: "Es. Duellare, Dono della luna", elenco: nomi() },
    ...campiPosto(ctx),
    { id: "t", tipo: "area", etichetta: "Che cosa fa", righe: 5, max: 1200, segnaposto: v => delManuale(ctx.C, ctx.S, v.n, v.dove) ? "Puoi lasciarlo vuoto: c'è già il testo dell'app" : "Con parole tue: si legge tra i privilegi" },
    { id: "usi", tipo: "si", etichetta: "Si usa un certo numero di volte", aiuto: "Compare anche tra le risorse, con le sue losanghe." },
    { id: "max", tipo: "numero", etichetta: "Quante volte", mezza: true, min: 1, max: 200, se: v => v.usi },
    { id: "riposo", tipo: "scelta", etichetta: "Quando tornano", mezza: true, opzioni: RIPOSI, se: v => v.usi },
    { id: "conta", tipo: "si", etichetta: "Cambia un numero della scheda", aiuto: "Per esempio +1 alla CA: entra subito nei conti." },
    { id: "cosa", tipo: "scelta", etichetta: "Quale numero", gruppi: gruppiCose(c => !c.testo && !c.soloFisso), se: v => v.conta },
    { id: "quanto", tipo: "numero", etichetta: "Di quanto", segno: true, passo: v => (coseDi(v.cosa) || {}).passo || 1, min: -60, max: 60, se: v => v.conta },
  ],
  valori: () => ({ n: "", dove: "", titolo: "", t: "", usi: false, max: 1, riposo: "lungo", conta: false, cosa: "ca", quanto: 1 }),
  /* il posto lo propone il nome, finché non lo sceglie chi scrive */
  cambia: (v, k) => {
    if (k === "cosa") v.quanto = (coseDi(v.cosa) || {}).passo || 1;
    if (k === "dove") v.scelto = true;
    if (k === "n" && !v.scelto) v.dove = (riconosci(ctx.C, ctx.S, v.n) || {}).gruppo || "";
  },
  manca: v => mancaPosto(v) || (v.conta && !v.quanto ? "Un bonus di zero non cambia niente: porta il numero più su o più giù." : ""),
  dopo: v => aggiungiPrivilegio(ctx.C, ctx.S, { n: v.n, t: v.t, dove: posto(v), ...(v.usi ? { max: v.max, riposo: v.riposo } : {}), ...(v.conta ? { cosa: v.cosa, quanto: v.quanto } : {}) }),
  anteprima: (v, N) => {
    const r = riconosci(ctx.C, ctx.S, v.n), suo = delManuale(ctx.C, ctx.S, v.n, posto(v));
    const dice = r && r.gia ? "Ce l'hai già: questo si aggiunge solo come testo." : suo && !suo.pronto ? "Nel manuale chiede una scelta: dopo averlo aggiunto, toccalo per farla." : suo ? "È quello del manuale." : "";
    return [dice, cheCambia(ctx, N)].filter(Boolean).join(" ");
  },
  detto: v => `Aggiunto ai privilegi: ${v.n.trim()}`,
});
