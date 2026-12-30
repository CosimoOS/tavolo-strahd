/* I nomi cambiati. Fino alla versione 51 gli incantesimi della Guida di Xanathar avevano nomi italiani scelti da noi; dalla 52 hanno
   quelli del manuale tradotto. Una scheda salvata prima li ha ancora scritti nel modo vecchio: qui diventano quelli nuovi, quando si legge.
   Solo i nomi scelti da un elenco: quello che uno ha scritto a mano (note, oggetti) non si tocca. Provato da test/xanathar-nomi.test.js. */
export const NOMI_NUOVI = {
  "Modellare l'acqua": "Modellare acqua", "Modellare la terra": "Modellare terra", "Colpo di zefiro": "Colpo dello zefiro", "Dardo del caos": "Dardo di caos",
  "Incutere paura": "Incuti paura", "Legame con la bestia": "Legame con le bestie", "Tremito della terra": "Scossa tellurica",
  "Diavolo di polvere": "Diavoletto di polvere", "Presa della terra": "Stretta della terra di Maximilian",
  "Sciame di palle di neve": "Sciame di palle di neve di Snilloc", "Scrittura nel cielo": "Scritta celeste", "Stiletto mentale": "Aculeo mentale",
  "Vento protettivo": "Vento di interdizione", "Vincolo terreno": "Vincolo della terra", "Eruzione di terra": "Eruzione terrestre",
  "Meteore minute di Melf": "Minuscole meteore di Melf", "Nemici ovunque": "Nemici in abbondanza", "Passo tonante": "Passo del tuono",
  "Trasferire vita": "Trasferimento di vita", "Bagliore nauseante": "Fulgore nauseante", "Sfera acquatica": "Sfera acquea", "Sfera tempestosa": "Sfera della tempesta",
  "Controllare i venti": "Controllare venti", "Passo lontano": "Passo remoto", "Snervare": "Debilitazione", "Statica sinaptica": "Scossa sinaptica",
  "Trasmutare la roccia": "Trasmutare roccia", "Bosco del druido": "Boschetto druidico", "Creare homunculus": "Creare omuncolo", "Dispersione": "Disperdere",
  "Investitura del fuoco": "Investitura della fiamma", "Protezione primordiale": "Interdizione primordiale", "Tempio degli dei": "Tempio degli dèi",
  "Oscurità esasperante": "Oscurità della follia", "Punizione ardente": "Punizione incandescente", "Punizione iraconda": "Punizione collerica",
  "Punizione sbilanciante": "Punizione demoralizzante",
};

const nuovo = n => typeof n === "string" && Object.hasOwn(NOMI_NUOVI, n) ? NOMI_NUOVI[n] : n;
const tutti = v => Array.isArray(v) ? v.map(nuovo) : nuovo(v);
const ELENCHI = /^(preparati|conosciuti|trucchetti)(_|$)/;

/** La stessa scheda con i nomi di adesso; cambia S e lo restituisce. */
export function nomiDiAdesso(S) {
  for (const k of Object.keys(S)) if (ELENCHI.test(k) && Array.isArray(S[k])) S[k] = [...new Set(tutti(S[k]))];
  if (S.conc) S.conc = nuovo(S.conc);
  if (Array.isArray(S.scelte)) S.scelte = S.scelte.map(s => s && s.valore ? { ...s, valore: tutti(s.valore) } : s);
  if (Array.isArray(S.incantesimiMiei)) S.incantesimiMiei = S.incantesimiMiei.map(i => i && !i.extra ? { ...i, n: nuovo(i.n) } : i);
  return S;
}
