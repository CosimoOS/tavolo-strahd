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
  Incapacitato: "Niente azioni e niente reazioni, e perdi la concentrazione.",
  Invisibile: "Non ti si vede senza magia o sensi speciali. Vantaggio ai tuoi tiri per colpire; chi ti attacca ha svantaggio.",
  Paralizzato: "Incapacitato: non ti muovi e non parli. Fallisci i tiri salvezza su Forza e Destrezza. Chi ti attacca ha vantaggio, e da entro 1,5 m ogni colpo è un critico.",
  Pietrificato: "Sei di pietra: incapacitato, non ti muovi e non parli. Fallisci i tiri salvezza su Forza e Destrezza; chi ti attacca ha vantaggio. Resistenza a tutti i danni, immune a veleno e malattie.",
  Prono: "Puoi solo strisciare; rialzarti costa metà del movimento. Svantaggio ai tuoi tiri per colpire. Chi ti attacca ha vantaggio da entro 1,5 m, svantaggio da più lontano.",
  Spaventato: "Finché vedi la fonte della paura: svantaggio ai tiri per colpire e alle prove di caratteristica. Non puoi avvicinarti a lei di tua volontà.",
  Stordito: "Incapacitato: non ti muovi e parli a fatica. Fallisci i tiri salvezza su Forza e Destrezza. Chi ti attacca ha vantaggio.",
  Trattenuto: "Velocità 0. Svantaggio ai tuoi tiri per colpire e ai tiri salvezza su Destrezza; chi ti attacca ha vantaggio.",
};

/** Per quanto dura una condizione, tra tre scelte: [quanti round, come si legge]. Se ne sono già passati si legge quanti ne restano. */
export const vociDurata = n => [[0, "Senza durata"], [1, "1 round"], n > 1 && n !== 10 ? [n, `${n} round`] : [10, "1 minuto"]];
/** Chi ha una di queste non può fare niente, e la concentrazione finisce senza tirare. */
export const FERMO = ["Incapacitato", "Paralizzato", "Pietrificato", "Stordito"];
const INCHIODATO = ["Afferrato", "Trattenuto", ...FERMO];
/** Che cosa fa l'indebolimento alla velocità, a parole: vuoto se la lascia com'è. */
export const velIndeb = exh => exh >= 5 ? "Velocità 0" : exh >= 2 ? "Velocità a metà" : "";
/** La velocità di adesso, la stessa per la scheda, il turno e il Tavolo. vel è la base scritta sulla scheda, e resta com'è: qui si toglie
    ciò che la blocca o la dimezza. Torna { metri: "4,5 m", per: "Indebolimento 2", che: "Velocità a metà" }, con per e che vuoti se non cambia. */
export function velocitaOra({ vel, conds = [], exh = 0 }) {
  const c = INCHIODATO.find(x => conds.includes(x)), che = c ? "Velocità 0" : velIndeb(exh);
  const metri = c || exh >= 5 ? "0 m" : che ? `${String((parseFloat(String(vel).replace(",", ".")) || 0) / 2).replace(".", ",")} m` : vel;
  return { metri, per: c || (che && `Indebolimento ${exh}`), che };
}
/** Che cosa cambia nella scheda accendendo o spegnendo una condizione, e scegliendo per quanto (0: finché non la si toglie). */
export function conCondizione(S, c) {
  const conds = S.conds || [], { [c]: _, ...durate } = S.durate || {}, via = conds.includes(c);
  return { conds: via ? conds.filter(x => x !== c) : [...conds, c], durate, ...(!via && S.conc && FERMO.includes(c) ? { conc: "" } : {}) };
}
/** Da dire quando accendere c ha fatto finire la concentrazione: N è quello che cambia. Vuoto se non è finito niente. */
export const dettoConcentrazione = (S, N, c) => S.conc && N.conc === "" ? `${c}: finisce la concentrazione su ${S.conc}` : "";
export function conDurata(S, c, n) { const { [c]: _, ...durate } = S.durate || {}; return { durate: n ? { ...durate, [c]: n } : durate }; }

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
