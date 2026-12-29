/* Le regole del tavolo, decise dal master e uguali per tutti (nell'archivio: campagna/impostazioni).
   { tasha }            privilegi opzionali e aggiunte del Calderone di Tasha: accesa (il manuale ce l'abbiamo), il master può spegnerla
   { pozioniBonus }     bere una pozione da soli costa l'azione bonus
   { salitaLibera, salite } i livelli li concede il master (vedi regole/livelli.js): spenta, è la regola del nostro tavolo
   { scontroLeggero }   nello scontro l'app tiene solo iniziativa e turni (vedi regole/battaglia.js): spenta
   { munizioniInfinite } le munizioni comuni non si contano, solo quelle speciali: accesa (è la regola del nostro tavolo) */
const BASE = { tasha: true, munizioniInfinite: true, salitaLibera: false };
let OPZ = { ...BASE };
const ascoltatori = new Set();
export const opzioni = () => OPZ;
export function impostaOpzioni(v) { OPZ = { ...BASE, ...(v || {}) }; ascoltatori.forEach(f => f(OPZ)); }
export const suOpzioni = f => { ascoltatori.add(f); return () => ascoltatori.delete(f); };
