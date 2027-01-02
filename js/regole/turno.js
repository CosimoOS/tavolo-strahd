/* Le azioni di un turno, secondo il Manuale del giocatore. Funzioni pure, provate da test/turno.test.js.

   Ogni turno: un'Azione, un'Azione bonus (se qualcosa te la dà) e una Reazione per round.
   - Attacco extra: l'azione "Attacca" vale più attacchi con le armi (perAzione).
   - Incantesimi e oggetti costano un'azione intera: non si lanciano a metà di un'azione d'attacco.
   - Incantesimi a raggi (Deflagrazione occulta dal 5° livello): un'azione sola, ma ogni raggio ha il suo tiro per colpire
     e il suo bersaglio; finché restano raggi si tirano quelli (dopoRaggio).
   - Incantesimo con l'azione bonus: nello stesso turno, con l'azione solo trucchetti (puoIncantesimo).
   - Azione impetuosa: un'azione in più, una volta per turno. L'app la propone solo quando l'azione è finita.
   L'app conta da sola ma non blocca le eccezioni: il gettone "Azione" si può girare a mano (il master concede).

   Sulla scheda (St.az) resta solo il conto del turno in corso:
     { chiave: "idScontro:round:chi gioca", azioni: azioni già cominciate o usate, restano: attacchi che restano
       dell'azione d'attacco in corso, extra: azioni in più (Azione impetuosa), bonus: azione bonus usata,
       raggi + raggiTot: l'incantesimo a raggi in corso e quanti raggi ha in tutto (restano = quelli ancora da tirare) }
   Un conto con una chiave diversa è di un turno passato: vale come turno nuovo.
   La reazione si ricorda a parte (St.reazione = { scontro, round, turno, torna }) e torna all'inizio del proprio turno. */

/** Il turno in corso, come stringa: cambia a ogni "Fine turno". Dice CHI gioca, non a che posto sta nella coda: quando un nemico cade
    (o arriva un rinforzo) i posti cambiano, ma il turno resta quello di chi lo sta giocando. */
export const chiaveTurno = SC => { const v = (SC.ordine || [])[SC.turno]; return `${SC.id}:${SC.round}:${v ? v.id : SC.turno}`; };

/** Chi di un gruppo del master ha già agito. Si tiene accanto alle creature (dm/campo, che i giocatori non leggono), gruppo per gruppo e con la chiave del
    suo turno: al round dopo si riparte da zero, e tornando indietro si ritrova com'era. */
export const haAgito = (agito, gruppo, chiave) => { const a = (agito || {})[gruppo]; return a && a.chiave === chiave ? a.ids : []; };
export const segnaAgito = (agito, gruppo, chiave, id, si) => ({ chiave, ids: [...haAgito(agito, gruppo, chiave).filter(x => x !== id), ...(si ? [id] : [])] });

/** Il conto del turno: se è di un altro turno (o di una versione vecchia dell'app) si riparte da zero. */
export function contoTurno(az, chiave) {
  return az && az.chiave === chiave && "restano" in az ? { extra: 0, bonus: false, ...az } : { chiave, azioni: 0, restano: 0, extra: 0, bonus: false };
}

/** Come sta il turno: quante azioni libere, se si può ancora attaccare, a che attacco si è. */
export function statoTurno(az, chiave, perAzione = 1) {
  const t = contoTurno(az, chiave), per = Math.max(1, perAzione), tot = 1 + (t.extra || 0);
  const libere = Math.max(0, tot - t.azioni);
  return {
    ...t, perAzione: per, totAzioni: tot, azioniLibere: libere,
    inAttacco: t.restano > 0,                       // un'azione d'attacco cominciata, con attacchi ancora da fare
    puoAttaccare: t.restano > 0 || libere > 0,      // un attacco con un'arma (o il prossimo raggio)
    /* l'incantesimo a raggi in corso: quale, a che raggio si è e quanti sono; null se non ce n'è */
    raggio: t.restano > 0 && t.raggi ? { nome: t.raggi, n: (t.raggiTot || t.restano + 1) - t.restano + 1, di: t.raggiTot || t.restano + 1 } : null,
    puoAzione: libere > 0,                          // un incantesimo, un oggetto: serve un'azione intera
    prossimoAttacco: t.restano > 0 ? per - t.restano + 1 : 1,
  };
}
/** L'Azione impetuosa si propone quando non resta più niente da fare con l'azione normale. */
export function impetuosaPronta(az, chiave, perAzione, usi) {
  const s = statoTurno(az, chiave, perAzione);
  return !!usi && usi.usate < usi.max && !s.extra && !s.puoAttaccare;
}

/** Un attacco con un'arma: continua l'azione d'attacco in corso, oppure ne comincia una (Attacco extra). */
export function dopoAttacco(az, chiave, perAzione = 1) {
  const { raggi, raggiTot, ...t } = contoTurno(az, chiave), per = Math.max(1, perAzione);
  if (t.restano > 0) return { ...t, restano: t.restano - 1, ...(raggi ? { raggi, raggiTot } : {}) };
  return { ...t, azioni: t.azioni + 1, restano: per - 1 };   // un'azione nuova: i raggi di prima sono finiti
}
/** Un incantesimo a raggi: il primo raggio spende l'azione, gli altri la continuano. Con un raggio solo è un'azione come le altre. */
export function dopoRaggio(az, chiave, raggi = 1, nome = "") {
  const t = contoTurno(az, chiave), tot = Math.max(1, raggi);
  if (t.raggi === nome && t.restano > 0) return { ...t, restano: t.restano - 1 };
  const { raggi: _r, raggiTot: _t, ...resto } = t;
  return { ...resto, azioni: t.azioni + 1, restano: tot - 1, ...(tot > 1 ? { raggi: nome, raggiTot: tot } : {}) };
}
/** Un incantesimo o un oggetto: un'azione intera. */
export const dopoAzione = (az, chiave, { livello = null } = {}) => { const t = contoTurno(az, chiave); return { ...t, azioni: t.azioni + 1, ...(livello > 0 ? { incAzione: true } : {}) }; };
export const dopoBonus = (az, chiave, { incantesimo = false } = {}) => ({ ...contoTurno(az, chiave), bonus: true, ...(incantesimo ? { incBonus: true } : {}) });
/** Si può lanciare questo incantesimo adesso? Regola del manuale: se in un turno lanci un incantesimo con l'azione bonus,
    con l'azione puoi lanciare solo trucchetti; e dopo un incantesimo di livello con l'azione, niente incantesimi bonus. */
export function puoIncantesimo(az, chiave, { come, livello }) {
  const t = contoTurno(az, chiave);
  return come === "bonus" ? !t.incAzione : !(t.incBonus && livello > 0);
}
/** Azione impetuosa: un'azione in più in questo turno. */
export const conImpetuosa = (az, chiave) => { const t = contoTurno(az, chiave); return { ...t, extra: (t.extra || 0) + 1 }; };

/** Il gettone "Azione" toccato a mano: se resta qualcosa lo chiude, altrimenti ridà un'azione (eccezione concessa dal master). */
export function giraAzione(az, chiave) {
  const t = contoTurno(az, chiave), tot = 1 + (t.extra || 0);
  return t.restano > 0 || t.azioni < tot ? { ...t, azioni: tot, restano: 0 } : { ...t, azioni: Math.max(0, t.azioni - 1), restano: 0 };
}
export const giraBonus = (az, chiave) => { const t = contoTurno(az, chiave); return { ...t, bonus: !t.bonus }; };

/** Il segno della reazione usata adesso da chi sta alla voce idVoce. «torna» è il round in cui gli ritorna, e si decide subito:
    questo round se deve ancora giocare, altrimenti il prossimo. Dopo, con la coda che si accorcia, i posti non lo direbbero più. */
export function segnoReazione(SC, idVoce) {
  const i = (SC.ordine || []).findIndex(v => v.id === idVoce);
  return { scontro: SC.id, round: SC.round, turno: SC.turno, torna: i > SC.turno ? SC.round : SC.round + 1 };
}
/** La reazione usata al momento `usata` ({ round, turno, torna }) è tornata? Torna quando ricomincia il turno di chi l'ha usata,
    che adesso sta in posizione `i` nell'ordine. Fuori dall'ordine (i < 0) torna al round dopo. */
export function reazioneTornata(usata, ora, i) {
  if (!usata) return true;
  if (i < 0) return ora.round > usata.round;
  const round = usata.torna ?? (i > usata.turno ? usata.round : usata.round + 1);   // i segni di prima non avevano «torna»
  return ora.round > round || (ora.round === round && ora.turno >= i);
}
/** La reazione di un personaggio o di una creatura nello scontro SC: true se può ancora reagire. */
export function reazioneLibera(usata, SC, idVoce) {
  if (!usata || !SC || usata.scontro !== SC.id) return true;
  const i = (SC.ordine || []).findIndex(v => v.id === idVoce);
  return reazioneTornata(usata, { round: SC.round, turno: SC.turno }, i);
}
