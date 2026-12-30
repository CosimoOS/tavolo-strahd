/* Le losanghe: si tocca una e cambia solo quella. Quante sono piene lo dice il numero di sempre (S.slot1, S.re…), che cambia anche da solo
   quando si lancia, si attacca o si riposa; S.segni = { slot1: [0, 2] } ricorda quali. Funzioni pure, provate da test/losanghe.test.js. */

/** I posti pieni, in fila. segni: quelli toccati, nell'ordine in cui si sono segnati · n: quante sono piene. Se il numero è cambiato da solo
    si aggiungono dal fondo (o dall'inizio, con `davanti`) o si tolgono le ultime segnate. */
export function posti(segni, n, max, davanti = false) {
  return ordine(segni, n, max, davanti).sort((a, b) => a - b);
}
function ordine(segni, n, max, davanti) {
  const quante = Math.max(0, Math.min(max, n || 0));
  const v = [...new Set(Array.isArray(segni) ? segni : [])].filter(i => Number.isInteger(i) && i >= 0 && i < max).slice(0, quante);
  const liberi = Array.from({ length: max }, (_, i) => davanti ? i : max - 1 - i).filter(i => !v.includes(i));
  return [...v, ...liberi.slice(0, quante - v.length)];
}
/** I posti dopo aver toccato la losanga i. */
export function tocca(segni, n, max, i, davanti = false) {
  const v = ordine(segni, n, max, davanti);
  return v.includes(i) ? v.filter(x => x !== i) : [...v, i];
}
/** Che cosa cambia sulla scheda toccando la losanga i di k. */
export function toccaScheda(S, k, max, i, davanti = false) {
  const v = tocca((S.segni || {})[k], S[k], max, i, davanti), { [k]: _, ...altri } = S.segni || {};
  return { [k]: v.length, segni: v.length ? { ...altri, [k]: v } : altri };
}
/** S.segni senza i posti di ciò che nel frattempo è tornato; null se non c'è niente da cambiare. */
export function segniPuliti(S) {
  const era = S.segni || {}, ora = {}; let diverso = false;
  Object.keys(era).forEach(k => { const v = era[k].slice(0, S[k] || 0); if (v.length !== era[k].length) diverso = true; if (v.length) ora[k] = v; });
  return diverso ? ora : null;
}
