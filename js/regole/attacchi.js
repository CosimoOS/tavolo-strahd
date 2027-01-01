/* Gli attacchi della scheda scritti e corretti a mano. Funzioni pure, provate da test/attacchi.test.js.
   Un'arma (una voce di S.weapons): { id, n: nome, t: tipo di danno, note, ab: da quale caratteristica ("fin": la migliore tra Forza e
   Destrezza, "": nessuna), dice: [quanti, facce], magic, adjHit, adjDmg: in più scritto a mano, comp: false se non c'è la competenza,
   riposta: true se l'interruttore «pronta» è spento, mani: 1 | 2 | "coppia", ranged: a distanza, ammo: munizioni comuni, mun: una scorta speciale, altri: [{ n, f, t }] dadi in più di un
   altro tipo, testo: la descrizione }. I numeri li fa base.js. */
import { ARMI, voceArma } from "./armi.js";
import { aggiungiScorta } from "./munizioni.js";
import { dueMani } from "./stili.js";
import { dado, danniDi } from "./base.js";
import { chiave } from "./armature.js";
import { armaDi, armiDi, definizione, nomeOggetto, radici, serve, usoDellOggetto } from "./oggetti.js";
import { cariche } from "./testo.js";
import { armiFuori, righeZaino } from "./zaino.js";

export const TIPI_ATTACCO = ["Taglienti", "Perforanti", "Contundenti", "Acido", "Forza", "Freddo", "Fulmine", "Fuoco", "Necrotici", "Psichici", "Radiosi", "Tuono", "Veleno"];
export const FACCE = [4, 6, 8, 10, 12, 20];
const riga = (t, max) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const VUOTA = { n: "", t: "Taglienti", note: "", ab: "for", dice: [1, 6], magic: 0 };

/** I valori del modulo: di un'arma della scheda, di una dell'elenco (basta il nome; null se non c'è), o di partenza. */
export function valoriArma(da = null) {
  const a = typeof da === "string" ? voceArma(da) : da || VUOTA; if (!a) return null;
  const x = (a.altri || [])[0] || { n: 0, f: 6, t: "Fuoco" };
  return { nome: a.n, quanti: a.dice[0], facce: a.dice[1], t: a.t || "Taglienti", ab: a.ab ?? "for", magic: +a.magic || 0, adjHit: +a.adjHit || 0, adjDmg: +a.adjDmg || 0,
    comp: a.comp !== false, mani: a.mani || (dueMani(a) ? 2 : 1), ranged: !!a.ranged, mun: a.mun || (a.ammo ? "comuni" : ""), munNome: "", munN: 20,
    altroN: x.n, altroF: x.f, altroT: x.t, note: a.note || "", testo: a.testo || "" };
}

/** Un attacco nuovo si mette anche nello zaino? Da solo soltanto se è un oggetto che l'app conosce e che non c'è già: un pugno o un
    morso non ci stanno. */
export const ancheNelloZaino = (S, nome) => !!definizione({}, nome.trim()) && !(S.inv || []).some(t => chiave(t) === chiave(nome));

/** I valori del modulo per un'arma che sta nello zaino: quelli dell'arma da cui viene, con ciò che ha di suo (la magia, i dadi in più).
    null se non è un'arma. */
export function valoriDaOggetto(S, t) {
  const a = armaDi(S, t); if (!a) return null;
  const v = valoriArma(a.da || null) || valoriArma(), x = (a.altri || [])[0];
  return { ...v, nome: nomeOggetto(t), magic: +a.magic || 0, ...(a.t ? { t: a.t } : {}), ...(a.ab ? { ab: a.ab } : {}), ...(x ? { altroN: x.n, altroF: x.f, altroT: x.t } : {}) };
}
/** La scheda con l'arma dello zaino anche tra gli attacchi. È la scheda com'è se non è un'arma dell'elenco, o se tra gli attacchi c'è già. */
export function conAttaccoDi(S, t) {
  const a = armaDi(S, t); if (!a || !a.da || (S.weapons || []).some(w => chiave(w.n) === chiave(t))) return S;
  return conArma(S, valoriDaOggetto(S, t)) || S;
}

/* le armi pronte stanno tra gli attacchi, le riposte no: restano scritte com'erano, con «riposta: true» */
/** Un'arma dell'inventario: { pronta, n: i suoi numeri (una voce di calcola), null se non è mai stata un attacco }. null se non è un'arma. */
export function armaDellInventario(S, X, t) {
  const ids = armiDi(S, t).map(w => w.id), di = l => (l || []).find(a => !a.propria && ids.includes(a.id)) || null, n = di(X.atk), via = n ? null : di(X.riposte);
  return n || via || armaDi(S, t) ? { pronta: !!n, n: n || via } : null;
}
/** Tutti gli attacchi che si fanno con quella cosa, pronti o riposti, nell'ordine della scheda: voci di calcola. */
export const attacchiDellInventario = (S, X, t) => armiDi(S, t).map(w => [...X.atk, ...(X.riposte || [])].find(a => !a.propria && a.id === w.id)).filter(Boolean);
/** La cosa con cui si fa quell'attacco, scritta come nell'inventario; null se non è una cosa (un pugno, un morso, un incantesimo). */
export function oggettoDellAttacco(S, id) {
  const r = [...righeZaino(S).filter(x => x.arma), ...armiFuori(S)].find(x => armiDi(S, x.t).some(w => w.id === id));
  return r ? r.t : null;
}
/** Pronta o riposta. Una mai usata si mette tra gli attacchi con i numeri del manuale; se l'app non li sa la scheda resta com'è. */
export function conPronta(S, t, si) {
  const sue = armiDi(S, t); if (!sue.length) return si ? conAttaccoDi(S, t) : S;
  return { ...S, weapons: S.weapons.map(w => { if (!sue.includes(w) || !!w.riposta === !si) return w; const { riposta, ...resto } = w; return si ? resto : { ...resto, riposta: true }; }) };
}

/** Le cariche della cosa con cui si attacca (la Mazza del terrore): { k, max, restano, d: che cos'è, posto: dov'è nello zaino, -1 se non c'è,
    manca: "zaino", "sintonia" o "addosso" se ancora non contano, "" se si possono spendere }. null se non ne ha. L'attacco e l'oggetto si
    riconoscono dal nome, anche se nello zaino è scritto un po' diverso. */
export function caricheDi(S, nome) {
  const inv = S.inv || [], r = radici(nome), uguale = inv.findIndex(t => chiave(t) === chiave(nome)), posto = uguale < 0 && r ? inv.findIndex(t => radici(nomeOggetto(t)) === r) : uguale;
  const t = posto < 0 ? nome : inv[posto], uso = usoDellOggetto(S, t);
  return uso && { ...uso, d: definizione(S, t), posto, manca: posto < 0 ? "zaino" : serve(S, t) };
}
/** Le cariche in poche parole, accanto all'attacco: «2 cariche su 3», o che cosa manca per usarle: «3 cariche, ma non è nell'inventario». */
export const diciCariche = c => c.manca ? `${cariche(c.max)}, ma non è ${{ zaino: "nell'inventario", sintonia: "in sintonia", addosso: "addosso" }[c.manca]}` : cariche(c.restano, c.max);

/** Il bonus magico da scrivere accanto al nome di un attacco; 0 se il nome lo dice già («Pugnale +1»). */
export const segnoMagico = a => { const m = +a.magic || 0; return m && !new RegExp(`\\+${m}(?!\\d)`).test(a.n || "") ? m : 0; };

/** La scheda con quell'attacco in più, o corretto (id: quale). null senza un nome. La scheda di partenza non si tocca. */
export function conArma(S, v, id = null) {
  const nome = riga(v.nome, 60); if (!nome) return null;
  const armi = S.weapons || [], era = armi.find(w => w.id === id), resto = { ...(era || {}) };
  ["adjHit", "adjDmg", "comp", "mani", "ranged", "ammo", "mun", "altri", "testo"].forEach(k => { delete resto[k]; });
  let N = { ...S }, mun = v.ranged ? v.mun : "";
  if (mun === "+") {                              // munizioni nuove, scritte insieme all'arma
    const s = riga(v.munNome, 40) ? aggiungiScorta(S, riga(v.munNome, 40), +v.munN || 0) : null;
    if (s) N.munizioni = s.munizioni;
    mun = s ? s.id : "comuni";
  }
  /* «Spada lunga +1»: il bonus scritto nel nome conta, se nel modulo non ce n'è un altro e il nome è appena cambiato */
  const dalNome = era && era.n === nome ? 0 : +(nome.match(/ \+([1-5])$/) || [])[1] || 0;
  /* le mani si scrivono solo se la nota e il nome non lo dicono già */
  const w = { ...resto, id: era ? era.id : nuovaChiave(armi), n: nome, t: v.t, note: riga(v.note, 80), ab: v.ab, dice: [Math.max(0, +v.quanti || 0), +v.facce || 6], magic: +v.magic || dalNome };
  if (String(v.mani) !== String(dueMani(w) ? 2 : 1)) w.mani = v.mani === "coppia" ? "coppia" : +v.mani;
  if (+v.adjHit) w.adjHit = +v.adjHit;
  if (+v.adjDmg) w.adjDmg = +v.adjDmg;
  if (!v.comp) w.comp = false;
  if (v.ranged) w.ranged = true;
  if (mun === "comuni") w.ammo = true; else if (mun) w.mun = mun;
  const altri = [...(+v.altroN > 0 ? [{ n: +v.altroN, f: +v.altroF || 6, t: v.altroT }] : []), ...((era && era.altri) || []).slice(1)];
  if (altri.length) w.altri = altri;
  if (String(v.testo || "").trim()) w.testo = String(v.testo).trim().slice(0, 1200);
  N.weapons = era ? armi.map(x => x.id === era.id ? w : x) : [...armi, w];
  return N;
}
function nuovaChiave(armi) { const prese = new Set(armi.map(w => w.id)); let i = armi.length + 1; while (prese.has("w" + i)) i++; return "w" + i; }
export const togliArma = (S, id) => ({ ...S, weapons: (S.weapons || []).filter(w => w.id !== id) });

/** I danni come si leggono: "1d8+5", "2d6", "6" se non si tirano, "nessuno" se non ne fa. a: un attacco di calcola(…).atk */
export const danniScritti = a => { const [p] = danniDi(a); return p ? dado(p) : "nessuno"; };
/** Tutti, con il loro tipo: "1d8+5 taglienti + 2d6 fuoco", o "nessun danno". */
export const danniDetti = a => danniDi(a).map(p => [dado(p), p.t].filter(Boolean).join(" ")).join(" + ") || "nessun danno";
/** I nomi delle armi dell'elenco, per suggerirli mentre si scrive. */
export const NOMI_ARMI = ARMI.map(a => a.n).sort((a, b) => a.localeCompare(b, "it"));
