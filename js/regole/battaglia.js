/* Lo scontro a tutto schermo dei giocatori. Funzioni pure, provate da test/battaglia.test.js.
   Quando il master apre uno scontro, il telefono di chi partecipa mostra lo scontro e basta: niente barra delle
   sezioni, niente giri tra le pagine. La scheda si può sbirciare con un pulsante, e da lì si torna con un tocco. */

/** Cosa c'è sullo schermo. master: è il master · inScontro: c'è uno scontro e partecipo · vista: sto guardando lo scontro
    → barra: la barra delle sezioni · voceScontro: la voce "Scontro" nella barra · sbircia: il pulsante "Guarda la scheda"
    computer: c'è posto per tutto. La barra non sparisce mai, i vitali stanno accanto allo scontro (niente da sbirciare),
    e il master ha una voce sola, «Tavolo»: scontro e gruppo sono uno accanto all'altro. */
export function schermoBattaglia({ master, inScontro, vista, computer = false }) {
  if (computer) return { barra: true, voceScontro: !master && !!inScontro, sbircia: false };
  if (master) return { barra: true, voceScontro: true, sbircia: false };
  const dentro = !!(inScontro && vista);
  return { barra: !dentro, voceScontro: false, sbircia: dentro };
}

/** Appena comincia il mio turno, se sto guardando la scheda, si torna allo scontro (una volta sola per turno). */
export function tornaAlloScontro({ mioTurno, eraMioTurno, vista }) {
  return !!(mioTurno && !eraMioTurno && !vista);
}

/** Le parole della finestra "ti hanno colpito". nome: solo per chi gioca più personaggi (dice quale è stato colpito). */
export function testoColpito({ da, n, restano, massimo, nome, fallimenti = 0, totFallimenti = 0, morto = false }) {
  const aTerra = morto ? "Il colpo è mortale"
    : fallimenti ? `Eri a terra${fallimenti > 1 ? ", colpo critico: due fallimenti" : ": un fallimento"} contro la morte (${totFallimenti} su 3)`
    : "Sei a terra: 0 PF";
  return {
    numero: `−${n}`,
    frase: da ? (nome ? `${da} ha colpito ${nome}` : `${da} ti ha colpito`) : `${nome ? `${nome} ha` : "Hai"} perso ${n === 1 ? "un punto ferita" : `${n} punti ferita`}`,
    sotto: (da ? "" : "Li ha segnati il master. ") + (restano > 0 ? `Ti restano ${restano} PF su ${massimo}` : aTerra),
  };
}

/** Scontro leggero: l'app tiene solo iniziativa e ordine dei turni; dadi, attacchi e PF dei personaggi li fa ognuno
    per conto suo. Lo accende il master nelle regole del tavolo; se non dice niente lo scontro è completo. */
export const scontroLeggero = opz => !!(opz && opz.scontroLeggero);
/** Che cosa mostra la schermata dello scontro. I PF dei nemici il master li tiene sempre nell'app. */
export const partiScontro = ({ leggero }) => ({ azioni: !leggero, reazione: !leggero, attacchiMaster: !leggero, pfNemici: true });

/** I PF che il tabellone del master mostra per i personaggi in campo, in una riga sola: quando cambia, il tabellone si ridisegna.
    pfDi(id) dà { hp, max, temp } della scheda, o null per chi non ne ha una (i mostri tengono i PF nello scontro stesso).
    come(id): come sta, le voci di comeSta (a terra, condizioni, concentrazione), dove il tabellone le mostra. */
export const firmaPf = (partecipanti, pfDi, come = () => []) => (partecipanti || [])
  .map(p => { const f = pfDi(p.id); return f ? [`${p.id}:${f.hp}/${f.max}+${f.temp || 0}`, ...come(p.id).map(x => x.testo)].join(" ") : ""; }).filter(Boolean).join("|");

/** Chi del gruppo può combattere: i personaggi in gioco, compresi quelli che tiene il master (in fondo). Chi è congedato no.
    Una persona che non ha ancora nessun personaggio entra con il suo nome, "a mano": il totale d'iniziativa lo scrive il master.
    persone: i profili (js/personaggi/index.js) · nomePg(id): il nome della scheda, o niente se non si riesce a leggere. */
export function delGruppo(persone, nomePg) {
  const out = [], metti = v => { if (v.nome && !out.some(x => x.id === v.id)) out.push(v); };
  const ordine = [...persone.filter(p => !p.master), ...persone.filter(p => p.master)];
  for (const p of ordine) {
    if (p.personaggi.length) p.personaggi.forEach(k => metti({ id: k, nome: nomePg(k), tipo: "scheda" }));
    else if (!p.master && !(p.congedati || []).length) metti({ id: p.id, nome: p.nome, tipo: "manuale" });
  }
  return out;
}
