/* L'equipaggiamento che conta: armature e scudi. Funzioni pure, provate da test/armature.test.js.
   Un oggetto dello zaino resta un testo ("Cotta di maglia +1"): l'app lo riconosce dal nome, come farebbe un giocatore.
   S.indossati = i nomi (in minuscolo, senza quantità) di ciò che si porta addosso. Finché questo elenco non esiste
   la CA è quella scritta sulla scheda; da quando esiste la calcola l'app da ciò che si indossa.
   I valori sono quelli delle regole libere (SRD: js/oggetti/armature.js). Un oggetto della campagna o scritto a mano può averne di
   suoi: chi li conosce passa `leggi` (regole/oggetti.js: difesaDi), che dal testo dà i numeri; se no si guarda solo il nome. */
import { quantita } from "./base.js";
import { ARMATURE } from "../oggetti/armature.js";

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
    senza: la difesa senza armatura di una classe o di una razza { nome, base, bonus, di, scudo, des: false se la Destrezza non conta }: vale se non si porta un'armatura
    (e, per chi la perde con lo scudo, nemmeno lo scudo) e solo se dà più del normale 10 + Destrezza. */
export function caCalcolata({ indossati, des, stili, senza = null, leggi = riconosci }) {
  const pezzi = (indossati || []).map(t => leggi(t)).filter(Boolean);
  const arm = pezzi.find(p => p.tipo === "armatura"), scudo = pezzi.find(p => p.tipo === "scudo");
  const titolo = p => p.nome + (p.bonus ? ` +${p.bonus}` : ""), voci = [];
  if (arm) {
    voci.push([titolo(arm), arm.base + arm.bonus]);
    const d = arm.des === "si" ? des : arm.des === "max2" ? Math.min(des, 2) : 0;
    if (d) voci.push(["Destrezza", d]);
  } else if (senza && (senza.scudo || !scudo) && senza.base + senza.bonus > 10) {
    voci.push([senza.nome, senza.base]);
    if (des && senza.des !== false) voci.push(["Destrezza", des]);
    if (senza.bonus) voci.push([senza.di || "Caratteristica", senza.bonus]);
  } else {
    voci.push(["Senza armatura", 10]);
    if (des) voci.push(["Destrezza", des]);
  }
  if (scudo) voci.push([titolo(scudo), scudo.base + scudo.bonus]);
  if (arm && !arm.veste && (stili || []).includes("Difesa")) voci.push(["Stile Difesa", 1]);
  return { ca: voci.reduce((t, v) => t + v[1], 0), voci };
}

/** Il numero scritto a mano (S.ca) a cui si può tornare: null se vale già quello, se è già quello di ciò che si indossa (voci) o se non è
    una scelta di nessuno, perché l'app lo contava già (S.caContata, regole/numeri.js: conAddosso). */
export const caScritta = (S, voci) => voci && !S.caContata && voci.reduce((t, v) => t + v[1], 0) !== S.ca ? S.ca : null;

/** Indossa o toglie un oggetto. Un'armatura prende il posto dell'altra, uno scudo dell'altro; il resto si somma. */
export function indossa(indossati, oggetto, leggi = riconosci) {
  const k = chiave(oggetto), r = leggi(k);
  if (indossati.includes(k)) return indossati.filter(x => x !== k);
  const resto = r ? indossati.filter(x => { const y = leggi(x); return !y || y.tipo !== r.tipo; }) : indossati;
  return [...resto, k];
}

/** Ciò che si porta davvero: indossato (armature e scudi in S.indossati, il resto in S.addosso) o in sintonia, e ancora nello zaino. */
export function portati(S) {
  const zaino = new Set((S.inv || []).map(chiave));
  return [...new Set([...(S.indossati || []), ...(S.addosso || []), ...(S.attuned || []).map(chiave)])].filter(k => zaino.has(k));
}

/** Chi non ha mai usato «Indossa» ha la CA scritta a mano. Se quel numero è proprio quello di un'armatura e uno scudo che ha nello
    zaino, è ciò che porta addosso: il conto può passare all'app senza che cambi niente. null se il numero non torna. */
export function dedotti({ inv, ca, des, stili, senza = null, leggi = riconosci }) {
  const di = tipo => [...new Set((inv || []).map(chiave))].filter(k => (leggi(k) || {}).tipo === tipo);
  for (const a of [...di("armatura"), null]) for (const s of [...di("scudo"), null]) {
    const v = [a, s].filter(Boolean);
    if (v.length && caCalcolata({ indossati: v, des, stili, senza, leggi }).ca === ca) return v;
  }
  return null;
}
