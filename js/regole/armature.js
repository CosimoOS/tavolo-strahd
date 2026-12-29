/* L'equipaggiamento che conta: armature e scudi. Funzioni pure, provate da test/armature.test.js.
   Un oggetto dello zaino resta un testo ("Cotta di maglia +1"): l'app lo riconosce dal nome, come farebbe un giocatore.
   S.indossati = i nomi (in minuscolo, senza quantità) di ciò che si porta addosso. Finché questo elenco non esiste
   la CA è quella scritta sulla scheda; da quando esiste la calcola l'app da ciò che si indossa.
   I valori sono quelli delle regole libere (SRD). */
import { quantita } from "./base.js";

/* des: "si" tutta la Destrezza · "max2" al massimo +2 · "no" niente. L'ordine conta: prima i nomi più lunghi. */
const ARMATURE = [
  ["Cuoio borchiato", /cuoio\s+borchiato/, 12, "si"],
  ["Armatura di cuoio", /\bcuoio\b/, 11, "si"],
  ["Armatura imbottita", /\bimbottita\b/, 11, "si"],
  ["Armatura di pelle", /\bpelle\b/, 12, "max2"],
  ["Giaco di maglia", /giaco\s+di\s+maglia/, 13, "max2"],
  ["Corazza di scaglie", /corazza\s+(di|a)\s+scaglie/, 14, "max2"],
  ["Corazza di piastre", /corazza\s+di\s+piastre/, 14, "max2"],
  ["Mezza armatura", /mezza\s+armatura/, 15, "max2"],
  ["Corazza ad anelli", /corazza\s+ad\s+anelli/, 14, "no"],
  ["Cotta di maglia", /cotta\s+di\s+maglia/, 16, "no"],
  ["Corazza a strisce", /corazza\s+a\s+strisce/, 17, "no"],
  ["Armatura completa", /armatura\s+completa/, 18, "no"],
];

/** Il nome di un oggetto senza la quantità, in minuscolo: è così che lo si ricorda come indossato. */
export const chiave = t => quantita(t).nome.trim().toLowerCase();

/** Se il nome è quello di un'armatura o di uno scudo, i suoi numeri; altrimenti null. Il "+1" nel nome è il bonus magico. */
export function riconosci(t) {
  const k = chiave(t), m = k.match(/\+\s*(\d)\b/), bonus = m ? +m[1] : 0;
  const a = ARMATURE.find(x => x[1].test(k));
  if (a) return { tipo: "armatura", nome: a[0], base: a[2], des: a[3], bonus };
  if (/\bscudo\b/.test(k)) return { tipo: "scudo", nome: "Scudo", base: 2, des: "no", bonus };
  return null;
}

/** La CA da ciò che si indossa. des: il modificatore di Destrezza. voci: da dove viene ogni pezzo del numero.
    senza: la difesa senza armatura di una classe { nome, base, bonus, di, scudo }: vale se non si porta un'armatura
    (e, per chi la perde con lo scudo, nemmeno lo scudo) e solo se dà più del normale 10 + Destrezza. */
export function caCalcolata({ indossati, des, stili, senza = null }) {
  const pezzi = (indossati || []).map(riconosci).filter(Boolean);
  const arm = pezzi.find(p => p.tipo === "armatura"), scudo = pezzi.find(p => p.tipo === "scudo");
  const titolo = p => p.nome + (p.bonus ? ` +${p.bonus}` : ""), voci = [];
  if (arm) {
    voci.push([titolo(arm), arm.base + arm.bonus]);
    const d = arm.des === "si" ? des : arm.des === "max2" ? Math.min(des, 2) : 0;
    if (d) voci.push(["Destrezza", d]);
  } else if (senza && (senza.scudo || !scudo) && senza.base + senza.bonus > 10) {
    voci.push([senza.nome, senza.base]);
    if (des) voci.push(["Destrezza", des]);
    if (senza.bonus) voci.push([senza.di || "Caratteristica", senza.bonus]);
  } else {
    voci.push(["Senza armatura", 10]);
    if (des) voci.push(["Destrezza", des]);
  }
  if (scudo) voci.push([titolo(scudo), scudo.base + scudo.bonus]);
  if (arm && (stili || []).includes("Difesa")) voci.push(["Stile Difesa", 1]);
  return { ca: voci.reduce((t, v) => t + v[1], 0), voci };
}

/** Indossa o toglie un oggetto. Un'armatura prende il posto dell'altra, uno scudo dell'altro; il resto si somma. */
export function indossa(indossati, oggetto) {
  const k = chiave(oggetto), r = riconosci(k);
  if (indossati.includes(k)) return indossati.filter(x => x !== k);
  const resto = r ? indossati.filter(x => { const y = riconosci(x); return !y || y.tipo !== r.tipo; }) : indossati;
  return [...resto, k];
}

/** Ciò che si porta davvero: indossato o in sintonia, e ancora nello zaino. */
export function portati(S) {
  const zaino = new Set((S.inv || []).map(chiave));
  return [...new Set([...(S.indossati || []), ...(S.attuned || []).map(chiave)])].filter(k => zaino.has(k));
}

/** Chi non ha mai usato «Indossa» ha la CA scritta a mano. Se quel numero è proprio quello di un'armatura e uno scudo che ha nello
    zaino, è ciò che porta addosso: il conto può passare all'app senza che cambi niente. null se il numero non torna. */
export function dedotti({ inv, ca, des, stili, senza = null }) {
  const di = tipo => [...new Set((inv || []).map(chiave))].filter(k => (riconosci(k) || {}).tipo === tipo);
  for (const a of [...di("armatura"), null]) for (const s of [...di("scudo"), null]) {
    const v = [a, s].filter(Boolean);
    if (v.length && caCalcolata({ indossati: v, des, stili, senza }).ca === ca) return v;
  }
  return null;
}
