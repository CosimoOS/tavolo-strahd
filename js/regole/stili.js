/* Stili di combattimento. classi: chi può sceglierli; sotto: chi li ha solo da una sottoclasse (il Collegio delle Spade). fonte "Tasha": opzionali, solo se il master li usa.
   conta: il suo bonus è già nei numeri della scheda (la CA in armature.js, gli attacchi qui sotto, in bonusStile).
   Funzioni pure, provate da test/stili.test.js. */
import { arma } from "./armi.js";

export const STILI = [
  { nome: "Difesa", testo: "+1 alla CA quando indossi un'armatura.", classi: ["guerriero", "paladino", "ranger"], fonte: "PHB", conta: true },
  { nome: "Tiro", testo: "+2 ai tiri per colpire con armi a distanza.", classi: ["guerriero", "ranger"], fonte: "PHB", conta: true },
  { nome: "Duellare", testo: "+2 ai danni con un'arma da mischia in una mano e nessun'altra arma.", classi: ["guerriero", "paladino", "ranger"], sotto: ["bardo"], fonte: "PHB", conta: true },
  { nome: "Combattere con armi grandi", testo: "Ritira 1 e 2 sui dadi del danno con armi a due mani o versatili impugnate a due mani.", classi: ["guerriero", "paladino"], fonte: "PHB" },
  { nome: "Protezione", testo: "Con uno scudo, reazione per dare svantaggio a un attacco contro un alleato entro 1,5 m.", classi: ["guerriero", "paladino"], fonte: "PHB" },
  { nome: "Combattere con due armi", testo: "Sommi il modificatore anche ai danni del secondo attacco, quello con l'azione bonus.", classi: ["guerriero", "ranger"], sotto: ["bardo"], fonte: "PHB" },
  { nome: "Combattere alla cieca", testo: "Vista cieca entro 3 m: vedi ciò che è invisibile o nascosto nel buio, se non si nasconde da te.", classi: ["guerriero", "paladino", "ranger"], fonte: "Tasha" },
  { nome: "Intercettare", testo: "Reazione: riduci di 1d10 + bonus di competenza i danni a una creatura entro 1,5 m (serve scudo o arma).", classi: ["guerriero", "paladino"], fonte: "Tasha" },
  { nome: "Tecnica superiore", testo: "Una manovra del Maestro di battaglia e un dado di superiorità d6 per riposo.", classi: ["guerriero"], fonte: "Tasha" },
  { nome: "Combattere con armi da lancio", testo: "Estrai un'arma da lancio come parte dell'attacco; +2 ai danni con le armi lanciate.", classi: ["guerriero", "ranger"], fonte: "Tasha", conta: true },
  { nome: "Combattere senz'armi", testo: "Colpi senz'armi 1d6 + For (1d8 a mani libere); 1d4 danni a chi afferri a inizio turno.", classi: ["guerriero"], fonte: "Tasha", conta: true },
  { nome: "Guerriero benedetto", testo: "Due trucchetti da chierico, che contano come incantesimi da paladino.", classi: ["paladino"], fonte: "Tasha" },
  { nome: "Guerriero druidico", testo: "Due trucchetti da druido, che contano come incantesimi da ranger.", classi: ["ranger"], fonte: "Tasha" },
];
export const STYLES = Object.fromEntries(STILI.map(s => [s.nome, s.testo]));
const diClasse = (s, classe) => s.classi.includes(classe) || (s.sotto || []).includes(classe);
/** Gli stili tra cui può scegliere una classe, esclusi quelli che ha già. */
export const stiliPer = (classe, gia = [], tasha = false) =>
  STILI.filter(s => diClasse(s, classe) && !gia.includes(s.nome) && (tasha || s.fonte !== "Tasha"));
/** Quella classe può avere quello stile? Uno scritto a mano, che non è nell'elenco, va bene per tutte. */
export const stileAdatto = (nome, classe) => { const s = STILI.find(x => x.nome === nome); return !s || diClasse(s, classe); };

/** Il pugno: non è un'arma, e ha regole sue (arti marziali, Combattere senz'armi). */
export const senzArmi = a => /^colpo senz.armi$/i.test(String((a && a.n) || "").trim());
const bassa = t => String(t || "").toLowerCase();
/** Un'arma vuole due mani? Se è scritto sull'arma (mani: 1, 2, o "coppia" se nell'altra mano ce n'è un'altra) vale quello, poi la
    nota, poi il nome. «versatile: 1d10 a due mani» è un'arma a una mano finché non si dice il contrario. */
export function dueMani(a) {
  if (a.mani) return a.mani === 2;
  const nota = bassa(a.note) || bassa((arma(bassa(a.n).replace(/\s*\+\s*\d+$/, "")) || {}).note);
  return nota.split(/[,;·]/).some(p => /\ba due mani\b/.test(p) && !/versatile/.test(p));
}
/* un'arma che si lancia: lo dice lei, la nota o il nome; un arco o una balestra no */
const daLancio = a => a.lancio === true || (/lancio/.test(bassa(a.note) || bassa((arma(a.n) || {}).note)) && !a.ammo);

/** Quello che gli stili aggiungono a un attacco: { colpire, danni, da: [[stile, quanto]] }, per dire da dove viene il numero. */
export function bonusStile(stili, a) {
  const out = { colpire: 0, danni: 0, da: [] }, ha = n => (stili || []).includes(n);
  const metti = (nome, dove, n) => { out[dove] += n; out.da.push([nome, n]); };
  if (ha("Tiro") && a.ranged) metti("Tiro", "colpire", 2);
  if (ha("Duellare") && !a.ranged && !senzArmi(a) && a.mani !== "coppia" && !dueMani(a)) metti("Duellare", "danni", 2);
  if (ha("Combattere con armi da lancio") && a.ranged && daLancio(a)) metti("Armi da lancio", "danni", 2);
  return out;
}
