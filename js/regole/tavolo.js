/* Il Tavolo del master sul computer: i numeri di tutto il gruppo in una tabella sola, come sta ognuno, la riga in testa alla pagina.
   Funzioni pure, provate da test/tavolo.test.js. Un personaggio qui è il suo riepilogo (riepilogoPg in js/scheda.js):
   { id, nome, livello, hp, max, temp, ca, ini, vel, passive, ts, conds, durate, conc, effetti, morte }. */
import { AB, ABL, ABN, sg } from "./base.js";
import { elencoNomi } from "./gruppo.js";

const metri = r => parseFloat(String(r.vel).replace(",", ".")) || 0;
const COLONNE = [
  { k: "ca", sigla: "CA", nome: "Classe armatura", insieme: "", v: r => r.ca },
  { k: "ini", sigla: "Iniz.", nome: "Iniziativa", insieme: "", v: r => r.ini, come: sg },
  { k: "vel", sigla: "Velocità", nome: "Velocità", insieme: "", v: metri, come: (_, r) => String(r.vel) },
  ...[["percezione", "Perc.", "Percezione passiva"], ["indagare", "Ind.", "Indagare passivo"], ["intuizione", "Intu.", "Intuizione passiva"]]
    .map(([k, sigla, nome]) => ({ k, sigla, nome, insieme: "Prove passive", v: r => r.passive[k] })),
  ...AB.map(k => ({ k: `ts-${k}`, sigla: ABN[k], nome: `Tiro salvezza su ${ABL[k]}`, insieme: "Tiri salvezza", v: r => r.ts[k], come: sg })),
];
/** Una colonna per numero: { k, sigla, nome, insieme, valori: [{ testo, meglio }] }, un valore per personaggio nello stesso ordine.
    Il migliore del gruppo si vede: il master non deve più chiedere «chi ha la Percezione passiva più alta?». Se sono tutti uguali, nessuno. */
export function numeriGruppo(gruppo) {
  if (!gruppo.length) return [];
  return COLONNE.map(({ v, come, ...c }) => {
    const n = gruppo.map(v), max = Math.max(...n), uguali = n.every(x => x === n[0]);
    return { ...c, valori: gruppo.map((r, i) => ({ testo: come ? come(n[i], r) : String(n[i]), meglio: !uguali && n[i] === max })) };
  });
}

/** I sei tiri salvezza di uno solo, nell'ordine della scheda: [{ sigla, nome, testo }]. */
export const salvezze = r => COLONNE.filter(c => c.insieme === "Tiri salvezza").map(({ k, sigla, nome, v, come }) => ({ sigla, nome, testo: come(v(r)), forte: !!(r.tsComp || {})[k.slice(3)] }));

const MORTE = { "a-terra": "a terra", stabile: "stabile, a 0 PF", morto: "morto" };
const quanto = n => n ? `, ${n === 1 ? "un round" : `${n} round`}` : "";
const conta = (n, uno, tanti) => n ? [`${n} ${n === 1 ? uno : tanti}`] : [];
/* a terra contano anche i tiri contro la morte già segnati: «a terra: 1 successo, 2 fallimenti» */
const aTerra = r => {
  const conti = r.morte === "a-terra" ? [...conta(r.successi, "successo", "successi"), ...conta(r.fallimenti, "fallimento", "fallimenti")] : [];
  return (MORTE[r.morte] || "a terra") + (conti.length ? `: ${conti.join(", ")}` : "");
};
/** Come sta, dal peggio in giù: [{ testo, tono }], tono "male", "conc" (concentrazione) o niente. A posto: nessuna voce. */
export const comeSta = r => [
  ...(r.hp === 0 ? [{ testo: aTerra(r), tono: "male" }] : []),
  ...(r.conds || []).map(c => ({ testo: c.toLowerCase() + quanto((r.durate || {})[c]), tono: "male" })),
  ...(r.conc ? [{ testo: `concentrazione: ${r.conc}`, tono: "conc" }] : []),
  ...(r.effetti || []).map(t => ({ testo: t, tono: "" })),
];

/** «livello 7» se è lo stesso per tutti, altrimenti «livelli 6–7». */
export function livelloInsieme(gruppo) {
  if (!gruppo.length) return "";
  const l = gruppo.map(r => r.livello), da = Math.min(...l), a = Math.max(...l);
  return da === a ? `livello ${a}` : `livelli ${da}–${a}`;
}
/** La riga sotto il titolo. scontro: null, o { stato: "tiri" | "turni", round, chi }. */
export function puntoTavolo(gruppo, scontro) {
  if (!gruppo.length) return "Ancora nessun personaggio";
  const ora = !scontro ? livelloInsieme(gruppo) : scontro.stato === "tiri" ? "si tira l'iniziativa" : `round ${scontro.round}${scontro.chi ? `, tocca a ${scontro.chi}` : ""}`;
  return `${gruppo.length === 1 ? "Un personaggio" : `${gruppo.length} personaggi`} in gioco · ${ora}`;
}

/** Chi gioca dopo nell'ordine dei turni, e se con lui comincia un round nuovo: { voce, nuovo }. voce è null se nell'ordine c'è una voce sola. */
export function dopoDi({ ordine: tutti = [], turno: ora = 0 }, fuori = () => false) {
  const ordine = tutti.filter((v, i) => i === ora || !fuori(v)), turno = ordine.indexOf(tutti[ora]);
  const n = ordine.length, ultimo = turno === n - 1;
  return n > 1 ? { voce: ordine[ultimo ? 0 : turno + 1], nuovo: ultimo } : { voce: null, nuovo: false };
}
/** La riga sotto «Turno di…» nello scontro del master. poi: il nome di chi gioca dopo · nuovo: con lui comincia un round nuovo
    · branco: { n, tot, prossimo } quando un gruppo di creature gioca una alla volta (js/regole/nemici.js, passoBranco). */
export function puntoTurno({ round, poi = "", nuovo = false, branco = null, nascosto = false }) {
  const dopo = branco && branco.prossimo ? `poi ${branco.prossimo}` : poi ? (nuovo ? `poi comincia il round ${round + 1}, con ${poi}` : `poi ${poi}`) : "";
  const parti = [branco && `${branco.n} di ${branco.tot}`, dopo].filter(Boolean).join(", ");
  return `Round ${round}${nascosto ? " · nascosto ai giocatori" : ""}${parti ? ` · ${parti}` : ""}`;
}

/** La CD del tiro salvezza su Costituzione per non perdere la concentrazione dopo n danni. */
export const cdConcentrazione = n => Math.max(10, Math.floor(n / 2));
/** Che cosa deve uscire sul d20, contato il bonus: { serve, detto }. In un tiro salvezza l'1 e il 20 non decidono da soli: conta solo la somma. */
export function serveSulDado(cd, bonus) {
  const serve = Math.max(1, cd - bonus);
  return { serve, detto: serve === 1 ? "Basta qualunque tiro" : serve > 20 ? "Non basta nemmeno un 20" : `Serve ${serve}${serve < 20 ? " o più" : ""} sul d20` };
}
/** L'avviso dopo i PF segnati dal master a qualcuno. modo: "danno", "cura" o "temp" · prima e dopo: { hp, temp, deathF } della scheda
    · conc: l'incantesimo su cui si concentrava · fallimenti e morto: come li dà regole/morte.js. */
export function dettoPf({ nome, modo, n, prima, dopo, conc = "", fallimenti = 0, morto = false }) {
  if (modo === "temp") return `${nome}: ${n ? `${n} PF temporanei` : "PF temporanei tolti"}`;
  if (modo === "cura") return dopo.hp === prima.hp ? `${nome} è già al massimo: ${dopo.hp} PF`
    : `${nome}: +${n} PF, ${prima.hp === 0 ? "si rialza" : dopo.hp - prima.hp < n ? `torna al massimo: ${dopo.hp}` : `adesso ne ha ${dopo.hp}`}`;
  if (morto) return `${nome}: danni mortali`;
  if (fallimenti) return `${nome}: ${fallimenti > 1 ? "due fallimenti" : "un fallimento"} contro la morte (${dopo.deathF} su 3)`;
  const giu = dopo.hp === 0 && prima.hp > 0, tiene = conc && !giu;
  return `${nome}: −${n} PF, ${giu ? "a terra" : dopo.hp === prima.hp ? "li assorbono i temporanei" : `ne restano ${dopo.hp}`}` +
    (tiene ? ` · concentrazione su ${conc}: tiro su Costituzione, CD ${cdConcentrazione(n)}` : conc && giu ? ` · concentrazione su ${conc} persa` : "");
}

/** Gli avvisi in cima al Tavolo: ciò che aspetta il master, dal più urgente: [{ fa, k, titolo, sotto }]. fa dice che cosa apre il tocco,
    k di chi è lo stemma. consegne: i file mandati dai giocatori ancora da aprire · attesa: chi ha il via e non è ancora salito, [{ id, nome }] · proposte: quante note per il Diario da leggere.
    Un avviso nuovo (il diario, il bottino…) si aggiunge qui, e la pagina lo mostra da sola. */
export const avvisiMaster = ({ consegne = [], attesa = [], caduti = [], proposte = 0 }) => [
  ...caduti.map(c => ({ fa: "caduto", k: c.id, titolo: `${c.nome}: tre fallimenti contro la morte`, sotto: "Torna in vita, o ditegli addio" })),
  ...consegne.map(c => ({ fa: "consegna", k: c.k, titolo: c.titolo, sotto: c.quando })),
  ...(proposte ? [{ fa: "diario", k: "", titolo: proposte === 1 ? "Una proposta per il Diario" : `${proposte} proposte per il Diario`, sotto: "Leggi e scegli che cosa pubblicare" }] : []),
  ...(attesa.length ? [{ fa: "livelli", k: attesa[0].id, titolo: `${elencoNomi(attesa.map(a => a.nome))} ${attesa.length === 1 ? "deve" : "devono"} ancora salire di livello`,
    sotto: `${attesa.length === 1 ? "ha" : "hanno"} già il tuo via` }] : []),
];
/** Quali si vedono subito: fino a tre tutti; oltre, i primi due e il numero degli altri, così gli stendardi restano a portata. */
export const inVista = (avvisi, tutti = false) => tutti || avvisi.length <= 3 ? { ora: avvisi, altri: 0 } : { ora: avvisi.slice(0, 2), altri: avvisi.length - 2 };
