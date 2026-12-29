/* «Modifica scheda»: chi è il personaggio, le sue classi e i numeri di base, in un modulo solo. Il resto si corregge toccandolo.
   I conti stanno in regole/chi.js. */
import { CLASSI } from "../classi/index.js";
import { AB, ABL } from "../regole/abilita.js";
import { POSTI, conChi, mancaChi, valoriChi } from "../regole/chi.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { apriPagina } from "./pagina.js";

export function apriChi(ctx, { indietro = null } = {}) {
  const { C, S } = ctx, sue = C.classiPerLivello(S).map(c => c.id), prima = valoriChi(C, S), diverse = v => POSTI.some(i => v["c" + i] !== prima["c" + i] || (v["c" + i] && v["l" + i] !== prima["l" + i]));
  const classi = Object.entries(CLASSI).filter(([id, c]) => !c.seguace || sue.includes(id)).map(([id, c]) => [id, c.seguace ? `${c.nome} (seguace)` : c.nome]);
  return apriPagina(ctx, {
    indietro,
    modulo: {
      titolo: "Modifica scheda", si: "Salva",
      aiuto: "Qui il nome, le classi e i numeri di base. Tutto il resto (abilità, attacchi, privilegi, risorse, incantesimi) si corregge toccandolo sulla scheda.",
      campi: [
        { id: "nome", tipo: "testo", etichetta: "Nome", max: 30 },
        { id: "tags", tipo: "testo", etichetta: "In breve", max: 80, segnaposto: "Umano, Nobile", aiuto: "Razza, background e simili, separati da una virgola: sono le etichette sotto il nome." },
        { id: "tClassi", tipo: "titolo", etichetta: "Classi e livelli", aiuto: "Per salire con le sue scelte c'è «Sali di livello». Qui si scrivono e basta: la scheda segue, e in alto ti dice se resta qualcosa da scegliere." },
        ...POSTI.flatMap(i => [
          { id: "c" + i, tipo: "scelta", etichetta: i ? "Altra classe" : "Classe", mezza: true, opzioni: [["", i ? "Nessuna" : "Scegli…"], ...classi], se: v => !i || !!v["c" + (i - 1)] },
          { id: "l" + i, tipo: "numero", etichetta: "Livello", mezza: true, min: 1, max: 20, se: v => (!i || !!v["c" + (i - 1)]) && !!v["c" + i] }]),
        { id: "segue", tipo: "si", etichetta: "Aggiorna anche i PF massimi", aiuto: "La media del dado di ogni livello, più la Costituzione.", se: diverse },
        { id: "tCar", tipo: "titolo", etichetta: "Caratteristiche" },
        ...AB.map(k => ({ id: k, tipo: "numero", etichetta: ABL[k], mezza: true, min: 1, max: 30 })),
        { id: "tNum", tipo: "titolo", etichetta: "Numeri", aiuto: "Un bonus che va e viene (un incantesimo, una pozione) si segna invece in Effetti in corso." },
        { id: "maxhp", tipo: "numero", etichetta: "PF massimi", mezza: true, min: 1, max: 999 },
        { id: "vel", tipo: "numero", etichetta: "Velocità, in metri", mezza: true, min: 0, max: 60, passo: 1.5 },
        { id: "ca", tipo: "numero", etichetta: Array.isArray(S.indossati) ? "CA scritta a mano" : "CA", mezza: true, min: 1, max: 40, aiuto: Array.isArray(S.indossati) ? "Da parte: adesso la conta l'app da ciò che indossi." : "" },
        { id: "sintonia", tipo: "numero", etichetta: "Oggetti in sintonia", mezza: true, min: 0, max: 20 },
        { id: "insp", tipo: "numero", etichetta: "Ispirazioni, al massimo", mezza: true, min: 0, max: 20 },
      ],
      valori: () => valoriChi(ctx.C, ctx.S), manca: v => mancaChi(ctx.C, ctx.S, v), dopo: v => conChi(ctx.C, ctx.S, v),
      detto: (v, N) => ["Scheda aggiornata", inBreve(confronta(ctx.C, ctx.S, N))].filter(Boolean).join(". "),
      motivo: v => diverse(v) ? "prima di cambiare le classi a mano" : "",
    },
  });
}
