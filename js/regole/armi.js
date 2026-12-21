/* Le armi comuni delle regole libere (SRD 5.1): dadi, tipo di danno, proprietà. Funzioni pure, provate da test/equipaggiamento.test.js.
   Servono alla creazione del personaggio per riempire gli attacchi della scheda; poi ogni attacco si cambia a mano.
   ab: "for" Forza · "des" Destrezza (armi a distanza) · "fin" accurata (la migliore tra Forza e Destrezza).
   dist: arma a distanza · mun: usa munizioni (frecce, quadrelli…). */
const A = (n, dadi, t, ab, cat, note = "", extra = {}) => ({ n, dice: dadi, t, ab, cat, note, ...extra });
const T = "Taglienti", P = "Perforanti", C = "Contundenti", S = "semplice", G = "da guerra";

export const ARMI = [
  /* semplici da mischia */
  A("Ascia", [1, 6], T, "for", S, "leggera, lancio 6/18 m"),
  A("Bastone ferrato", [1, 6], C, "for", S, "versatile: 1d8 a due mani"),
  A("Falcetto", [1, 4], T, "for", S, "leggera"),
  A("Giavellotto", [1, 6], P, "for", S, "lancio 9/36 m"),
  A("Lancia", [1, 6], P, "for", S, "lancio 6/18 m, versatile: 1d8 a due mani"),
  A("Martello leggero", [1, 4], C, "for", S, "leggera, lancio 6/18 m"),
  A("Mazza", [1, 6], C, "for", S),
  A("Pugnale", [1, 4], P, "fin", S, "leggera, lancio 6/18 m"),
  A("Randello", [1, 4], C, "for", S, "leggera"),
  A("Randello pesante", [1, 8], C, "for", S, "a due mani"),
  A("Colpo senz'armi", [1, 1], C, "for", S, "1 danno + Forza"),
  /* semplici a distanza */
  A("Arco corto", [1, 6], P, "des", S, "gittata 24/96 m, a due mani", { dist: true, mun: true }),
  A("Balestra leggera", [1, 8], P, "des", S, "gittata 24/96 m, ricarica, a due mani", { dist: true, mun: true }),
  A("Dardo", [1, 4], P, "fin", S, "da lancio, gittata 6/18 m", { dist: true }),
  A("Fionda", [1, 4], C, "des", S, "gittata 9/36 m", { dist: true, mun: true }),
  /* da guerra da mischia */
  A("Alabarda", [1, 10], T, "for", G, "pesante, portata, a due mani"),
  A("Ascia bipenne", [1, 12], T, "for", G, "pesante, a due mani"),
  A("Ascia da battaglia", [1, 8], T, "for", G, "versatile: 1d10 a due mani"),
  A("Falcione", [1, 10], T, "for", G, "pesante, portata, a due mani"),
  A("Frusta", [1, 4], T, "fin", G, "portata"),
  A("Lancia da cavaliere", [1, 12], P, "for", G, "portata; svantaggio entro 1,5 m; a due mani se non si è in sella"),
  A("Maglio", [2, 6], C, "for", G, "pesante, a due mani"),
  A("Martello da guerra", [1, 8], C, "for", G, "versatile: 1d10 a due mani"),
  A("Mazzafrusto", [1, 8], C, "for", G),
  A("Morning star", [1, 8], P, "for", G),
  A("Picca", [1, 10], P, "for", G, "pesante, portata, a due mani"),
  A("Piccone da guerra", [1, 8], P, "for", G),
  A("Scimitarra", [1, 6], T, "fin", G, "leggera"),
  A("Spada corta", [1, 6], P, "fin", G, "leggera"),
  A("Spada lunga", [1, 8], T, "for", G, "versatile: 1d10 a due mani"),
  A("Spadone", [2, 6], T, "for", G, "pesante, a due mani"),
  A("Stocco", [1, 8], P, "fin", G),
  A("Tridente", [1, 6], P, "for", G, "lancio 6/18 m, versatile: 1d8 a due mani"),
  /* da guerra a distanza */
  A("Arco lungo", [1, 8], P, "des", G, "gittata 45/180 m, pesante, a due mani", { dist: true, mun: true }),
  A("Balestra a mano", [1, 6], P, "des", G, "gittata 9/36 m, leggera, ricarica", { dist: true, mun: true }),
  A("Balestra pesante", [1, 10], P, "des", G, "gittata 30/120 m, pesante, ricarica, a due mani", { dist: true, mun: true }),
  A("Cerbottana", [1, 1], P, "des", G, "gittata 7,5/30 m, ricarica: 1 danno", { dist: true, mun: true }),
];

const chiave = t => String(t || "").trim().toLowerCase();
/** L'arma con quel nome, o null. */
export const arma = nome => ARMI.find(a => chiave(a.n) === chiave(nome)) || null;
/** La riga per gli attacchi della scheda (S.weapons), con il suo nome-chiave. null se l'arma non è nell'elenco. */
export function voceArma(nome, id) {
  const a = arma(nome); if (!a) return null;
  return { id, n: a.n, t: a.t, note: a.note, ab: a.ab, dice: a.dice.slice(), magic: 0, ...(a.dist ? { ranged: true } : {}), ...(a.mun ? { ammo: true } : {}) };
}
