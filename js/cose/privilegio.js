/* Un privilegio, uno stile, un talento, un tratto di razza: che cosa fa, da dove viene; si riscrive, si cambia, si toglie.
   E uno nuovo scritto a mano, con i suoi usi e il suo bonus. I conti stanno in regole/aMano.js e regole/percorso.js. */
import { cambiaPrivilegio, nuovoPrivilegio } from "../regole/aMano.js";
import { chiaveRiga, siToglie, togliRiga } from "../regole/percorso.js";
import { coseDi } from "../regole/modifiche.js";
import { apriScelta } from "../scelteFinestra.js";
import { gruppiCose } from "./effetto.js";
import { RIPOSI } from "./risorsa.js";
import { apriPagina, cheCambia, testa, testo } from "./pagina.js";

/** quale: "gruppo.voce", il posto nell'elenco di C.gruppiPrivilegi; null per scriverne uno nuovo. */
export function apriPrivilegio(ctx, quale = null, { indietro = null } = {}) {
  if (quale == null) return apriPagina(ctx, { indietro, modulo: nuovo(ctx) });
  const gruppi = () => ctx.C.gruppiPrivilegi(ctx.S.level, ctx.X, ctx.S), [g0, v0] = quale.split(".").map(Number), G = gruppi()[g0], V = G && G.voci[v0]; if (!V) return null;
  const { chiave, da, i } = V[2], trova = () => gruppi().flatMap(g => g.voci).find(v => v[2].chiave === chiave && v[2].i === i) || V;
  /* uno stile, un talento, una manovra vengono da una scelta: si cambiano da lì */
  const riga = () => ctx.C.percorso(ctx.S).find(r => r.indice === i && (da === "stile" ? r.def.tipo === "stile" : da === "talento" ? r.def.tipo === "asi" : da === "scelta" && r.mano && !r.def.tipo));
  const scelta = ["stile", "talento", "scelta"].includes(da) && riga(), nome = V[0];
  return apriPagina(ctx, {
    indietro,
    vedi: () => { const [n, t, info] = trova(); return `${testa(n, da === "mano" ? "Scritto da te" : G.titolo)}${testo(t) || `<p class="cosa-nota">Ancora nessuna descrizione: scrivila con «Modifica».</p>`}
      ${info.cambiata ? `<p class="cosa-nota">Riscritto a mano. <button type="button" class="btn link" data-p-suo>Riporta com'era</button></p>` : ""}`; },
    tocco(b, p) { if (!("pSuo" in b.dataset)) return false; const v = trova()[2]; ctx.salva(cambiaPrivilegio(ctx.S, v, { n: v.n0, t: v.t0 })); p.disegna(); return true; },
    comandi: () => [
      (!scelta || siToglie(scelta)) && { id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(scelta ? togliRiga(ctx.C, ctx.S, riga()) : cambiaPrivilegio(ctx.S, trova()[2], null), da === "scheda" ? `Tolto: ${nome}. Lo rimetti da «Aggiungi»` : `Tolto: ${nome}`) },
      { id: "modifica", nome: scelta ? "Riscrivi" : "Modifica", tono: scelta ? "" : "up" },
      scelta && { id: "cambia", nome: da === "talento" ? "Cambia talento" : da === "stile" ? "Cambia stile" : "Cambia", tono: "up", fai: () => apriScelta(ctx, chiaveRiga(riga())) },
    ],
    modulo: {
      titolo: nome, aiuto: da === "mano" ? "" : "Qui cambia solo quello che leggi: i numeri della scheda restano quelli.",
      campi: [{ id: "n", tipo: "testo", etichetta: "Nome", max: 60 }, { id: "t", tipo: "area", etichetta: "Che cosa fa", righe: 7, max: 1200 }],
      valori: () => ({ n: trova()[0], t: trova()[1] }), manca: v => v.n.trim() ? "" : "Scrivi come si chiama.",
      dopo: v => cambiaPrivilegio(ctx.S, trova()[2], v), detto: v => `Salvato: ${v.n.trim()}`,
    },
  });
}

const nuovo = ctx => ({
  titolo: "Un privilegio o un tratto", aiuto: "Un dono, una benedizione, un tratto di razza, un privilegio che l'app non ha.",
  campi: [
    { id: "n", tipo: "testo", etichetta: "Nome", max: 60, segnaposto: "Es. Dono della luna" },
    { id: "t", tipo: "area", etichetta: "Che cosa fa", righe: 5, max: 1200, segnaposto: "Con parole tue: si legge tra i privilegi" },
    { id: "usi", tipo: "si", etichetta: "Si usa un certo numero di volte", aiuto: "Compare anche tra le risorse, con le sue losanghe." },
    { id: "max", tipo: "numero", etichetta: "Quante volte", mezza: true, min: 1, max: 200, se: v => v.usi },
    { id: "riposo", tipo: "scelta", etichetta: "Quando tornano", mezza: true, opzioni: RIPOSI, se: v => v.usi },
    { id: "conta", tipo: "si", etichetta: "Cambia un numero della scheda", aiuto: "Per esempio +1 alla CA: entra subito nei conti." },
    { id: "cosa", tipo: "scelta", etichetta: "Quale numero", mezza: true, gruppi: gruppiCose(c => !c.testo && !c.soloFisso), se: v => v.conta },
    { id: "quanto", tipo: "numero", etichetta: "Di quanto", mezza: true, segno: true, passo: v => (coseDi(v.cosa) || {}).passo || 1, min: -60, max: 60, se: v => v.conta },
  ],
  valori: () => ({ n: "", t: "", usi: false, max: 1, riposo: "lungo", conta: false, cosa: "ca", quanto: 1 }),
  cambia: (v, k) => { if (k === "cosa") v.quanto = (coseDi(v.cosa) || {}).passo || 1; },
  manca: v => v.n.trim() ? v.conta && !v.quanto ? "Un bonus di zero non cambia niente: porta il numero più su o più giù." : "" : "Scrivi come si chiama.",
  dopo: v => nuovoPrivilegio(ctx.S, { n: v.n, t: v.t, ...(v.usi ? { max: v.max, riposo: v.riposo } : {}), ...(v.conta ? { cosa: v.cosa, quanto: v.quanto } : {}) }),
  anteprima: (v, N) => cheCambia(ctx, N), detto: v => `Aggiunto ai privilegi: ${v.n.trim()}`,
});
