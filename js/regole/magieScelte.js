/* Gli incantesimi che un personaggio si mette sulla scheda: contarli, metterli, toglierli, cercarli, scriverne di propri.
   Il numero previsto dalla classe avvisa ma non blocca: un oggetto, un talento o il master possono darne di più.
   Funzioni pure, provate da test/magie-scelte.test.js. */

const semplice = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const pulito = t => String(t || "").replace(/\s+/g, " ").trim();

/** Quanti ne ha e quanti ne prevede la classe. */
export const conto = (n, limite) => ({ n, limite, mancano: Math.max(0, limite - n), inPiu: Math.max(0, n - limite), testo: `${n} di ${limite}` });

/** La scheda con quell'incantesimo in più (o in meno) nell'elenco `chiave`. La scheda di partenza non si tocca. */
export const metti = (S, chiave, nome) => (S[chiave] || []).includes(nome) ? S : { ...S, [chiave]: [...(S[chiave] || []), nome] };
export const togli = (S, chiave, nome) => ({ ...S, [chiave]: (S[chiave] || []).filter(n => n !== nome) });

/** Cerca nel nome e nel testo, senza badare a maiuscole e accenti; prima chi ha la parola nel nome. */
export function cercaIncantesimi(lista, parola) {
  const p = semplice(pulito(parola)); if (!p) return lista;
  const nel = lista.filter(i => semplice(i.n).includes(p));
  return [...nel, ...lista.filter(i => !nel.includes(i) && semplice(i.t).includes(p))];
}

/** Un incantesimo scritto a mano (di un altro manuale, inventato dal master…): { n, liv, t, conc, rituale, tempo }.
    tempo: quando si lancia, se non è un'azione ("Azione bonus", "Reazione", "1 minuto"…).
    Se c'è già uno tuo con quel nome, lo aggiorna. */
export function mio(S, { n, liv, t, conc, rituale, tempo } = {}) {
  const nome = pulito(n); if (!nome) return S;
  const voce = { n: nome, liv: Math.max(0, Math.min(9, Math.trunc(+liv) || 0)), t: pulito(t), ...(conc ? { conc: true } : {}), ...(rituale ? { rituale: true } : {}),
    ...(tempo && tempo !== "Azione" ? { tempo } : {}) };
  return { ...S, incantesimiMiei: [...(S.incantesimiMiei || []).filter(i => i.n !== nome), voce] };
}
/** Lo cancella dai tuoi e da ovunque fosse scelto. */
export function togliMio(S, nome) {
  const N = { ...S, incantesimiMiei: (S.incantesimiMiei || []).filter(i => i.n !== nome) };
  for (const k of Object.keys(N)) if (/^(preparati|conosciuti|trucchetti)(_|$)/.test(k) && Array.isArray(N[k])) N[k] = N[k].filter(n => n !== nome);
  return N;
}

/** Che cosa resta da scegliere, classe per classe: [{ classe, nome, parte: "trucchetti" | "incantesimi", mancano }].
    magie: C.magie(…), una voce per ogni classe che lancia incantesimi. */
export const daScegliere = magie => magie.flatMap(m => [
  m.trucchetti && { classe: m.id, nome: m.nome, parte: "trucchetti", mancano: conto(m.trucchetti.scelti.length, m.trucchetti.limite).mancano },
  { classe: m.id, nome: m.nome, parte: "incantesimi", mancano: conto(m.scelti.length, m.limite).mancano },
]).filter(x => x && x.mancano > 0);

/** Come si dice in una riga: "1 trucchetto e 3 incantesimi". */
export function fraseMancanti(voci) {
  const quanti = parte => voci.filter(v => v.parte === parte).reduce((n, v) => n + v.mancano, 0), t = quanti("trucchetti"), i = quanti("incantesimi");
  return [t && `${t} ${t === 1 ? "trucchetto" : "trucchetti"}`, i && `${i} ${i === 1 ? "incantesimo" : "incantesimi"}`].filter(Boolean).join(" e ");
}
