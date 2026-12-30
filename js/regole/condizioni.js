/* Che cosa comporta ogni condizione, in due righe, e l'indebolimento livello per livello.
   Sono le regole libere (SRD) riassunte con parole nostre: al tavolo nessuno ricorda a memoria che cosa fa "Trattenuto".
   Funzioni pure, provate da test/condizioni.test.js. */
import { CONDS } from "./base.js";

export const COSA_FA = {
  Accecato: "Fallisci le prove che richiedono la vista. Svantaggio ai tuoi tiri per colpire; chi ti attacca ha vantaggio.",
  Affascinato: "Non puoi attaccare chi ti ha affascinato né colpirlo con effetti dannosi. Lui ha vantaggio alle prove per trattare con te.",
  Afferrato: "Velocità 0. Finisce se chi ti afferra è incapacitato o se vieni spinto fuori dalla sua portata.",
  Assordato: "Non senti: fallisci le prove che richiedono l'udito.",
  Avvelenato: "Svantaggio ai tiri per colpire e alle prove di caratteristica.",
  Incapacitato: "Niente azioni e niente reazioni.",
  Invisibile: "Non ti si vede senza magia o sensi speciali. Vantaggio ai tuoi tiri per colpire; chi ti attacca ha svantaggio.",
  Paralizzato: "Incapacitato: non ti muovi e non parli. Fallisci i tiri salvezza su Forza e Destrezza. Chi ti attacca ha vantaggio, e da entro 1,5 m ogni colpo è un critico.",
  Pietrificato: "Sei di pietra: incapacitato, non ti muovi e non parli. Fallisci i tiri salvezza su Forza e Destrezza; chi ti attacca ha vantaggio. Resistenza a tutti i danni, immune a veleno e malattie.",
  Prono: "Puoi solo strisciare; rialzarti costa metà del movimento. Svantaggio ai tuoi tiri per colpire. Chi ti attacca ha vantaggio da entro 1,5 m, svantaggio da più lontano.",
  Spaventato: "Finché vedi la fonte della paura: svantaggio ai tiri per colpire e alle prove di caratteristica. Non puoi avvicinarti a lei di tua volontà.",
  Stordito: "Incapacitato: non ti muovi e parli a fatica. Fallisci i tiri salvezza su Forza e Destrezza. Chi ti attacca ha vantaggio.",
  Trattenuto: "Velocità 0. Svantaggio ai tuoi tiri per colpire e ai tiri salvezza su Destrezza; chi ti attacca ha vantaggio.",
};

/* indebolimento: ogni livello si somma ai precedenti. La velocità a 0 (livello 5) sostituisce quella dimezzata (livello 2). */
export const LIVELLI_INDEB = [
  "svantaggio alle prove di caratteristica",
  "velocità dimezzata",
  "svantaggio ai tiri per colpire e ai tiri salvezza",
  "punti ferita massimi dimezzati",
  "velocità 0",
];
function indebolimento(n) {
  if (n >= 6) return "Al sesto livello si muore.";
  const voci = LIVELLI_INDEB.slice(0, n).filter((_, i) => !(i === 1 && n >= 5));
  const t = voci.join("; ");
  return t.charAt(0).toUpperCase() + t.slice(1) + ".";
}

/** Le spiegazioni da mostrare sulla scheda: [{ nome, testo }], le condizioni nell'ordine della scheda e l'indebolimento in fondo.
    S: { conds, exh }. */
export function spiega(S) {
  const hai = (S && S.conds) || [], n = Math.max(0, Math.min(6, (S && S.exh) || 0));
  const lista = CONDS.filter(c => hai.includes(c) && COSA_FA[c]).map(c => ({ nome: c, testo: COSA_FA[c] }));
  if (n) lista.push({ nome: `Indebolimento ${n}`, testo: indebolimento(n) });
  return lista;
}
