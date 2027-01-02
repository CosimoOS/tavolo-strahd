/* La pagina Azioni: che cosa può fare un personaggio, diviso per ciò che costa, una riga per ogni cosa. Le sezioni sono quelle del turno
   (js/regole/possibilita.js), nello stesso ordine dentro e fuori da uno scontro. Funzioni pure, provate da test/azioni.test.js.
     C: il personaggio · S: la sua scheda · X: i numeri · p: possibilita(datiTurno(…), …) */
import { ABL, sg } from "./base.js";
import { inUnaRiga } from "../classi/inUnaRiga.js";
import { definizione } from "./oggetti.js";
import { diTipo, dove, effetto } from "./magiaBreve.js";
import { prezzo } from "./possibilita.js";
import { figuraDi, figuraIncantesimo, figuraOggetto } from "./qualeFigura.js";
import { pagine, tabellaMagie, tabellaRisorse } from "./tabelle.js";

/* le parole che restano maiuscole anche in mezzo a una riga */
const SIGLA = /^([A-Z]{2,}|For|Des|Cos|Int|Sag|Car|Forza|Destrezza|Costituzione|Intelligenza|Saggezza|Carisma)\b/;
const minuscola = t => SIGLA.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
const VOLTE = "(?:una|due|tre|\\d+) volt[ae] per riposo(?: breve| lungo)?(?: o lungo)?", USI = new RegExp(`^${VOLTE}(?:[:.]\\s*|$)`, "i"), USI_FINE = new RegExp(`,? (?:${VOLTE}|per riposo (?:breve|lungo))$`, "i");
/** La prima frase di un testo, senza le parentesi e senza il punto, come se continuasse il nome che ha sopra. Quanti usi e quanto costa si leggono
    già accanto, dal titolo della sezione o dal prezzo («1 ki»): qui si tolgono. */
export function breve(testo, costo = "") {
  let t = String(testo || "").replace(/\s*\([^)]*\)/g, "").trim().replace(USI, "").split(/[.;](?:\s|$)/)[0].trim();
  if (costo) t = t.replace(new RegExp(`^${costo}(?:[,:] |$)`, "i"), "").replace(new RegExp(`, ${costo}(?=[,:]|$)`, "i"), "");
  t = t.replace(/^(?:azione bonus|reazione|azione)(?:[,:] | (?=quando|subito|dopo))/i, "").replace(/^e (?=l[aeo']|il|i )/i, "").replace(USI_FINE, "");
  return minuscola(t.replace(/[.;:,]+$/, ""));
}

/* le azioni che può fare chiunque: la figura e, dove il testo intero è lungo, una riga */
const COMUNI = { opportunita: ["spade", "quando un nemico esce dalla tua portata"], "seconda-arma": ["pugnale", "dopo un colpo con un'arma leggera"], afferrare: ["pugno", "al posto di un attacco"],
  scatto: ["fulmine", "il doppio del movimento"], disimpegno: ["stivale", "ti allontani senza attacchi di opportunità"], schivata: ["scudo", "chi ti attacca ha svantaggio"], aiutare: ["mano", "dai vantaggio a un compagno"],
  nascondersi: ["maschera", "una prova di Furtività"], prepararsi: ["clessidra", "decidi adesso, agisci più tardi"], ispirazione: ["stella", "vantaggio a un tiro, se lo dici prima"] };
/* la punizione è una voce dell'app, non un privilegio con il suo testo: qui la riga è nostra */
const PAROLE_MIE = { "punizione-divina": "danni radianti in più, in mischia" };
const POCHI = 4;                                   // fino a quattro incantesimi un oggetto li mostra uno per uno; di più stanno in un gruppo

/** Quanto si conta: { k, max, restano, numeri }. numeri: sono troppi per le losanghe, o una volta ne costa più d'uno. */
const usoDi = u => u ? { k: u.k, max: u.max, restano: u.restano, numeri: !!u.punti || (u.costo || 1) > 1 || u.max > 4 } : null;
/** I numeri di un attacco con incantesimo, a parole: si dicono dove nessun'altra riga dice quanto colpisce. */
export const colpisce = n => [n.ts ? `TS ${ABL[n.ts]} con CD ${n.cd}` : `${sg(n.colpire)} per colpire`, n.raggi > 1 ? `${n.raggi} raggi` : "", n.danni ? `${n.danni} ${n.tipoDanni ? diTipo(n.tipoDanni) : "danni"}` : ""];

/* un trucchetto che attacca si usa come un'arma: sta con loro, con i numeri in colonna. Sotto di che danni sono, da quanto lontano e quanti raggi */
const comeArma = v => !v.di && v.tipo === "incantesimo" && !!v.num && !v.liv && !v.uso;
const inColonna = n => ({ colpire: n.ts ? `CD ${n.cd}` : sg(n.colpire), danni: n.danni });
const sottoArma = v => [v.num.ts ? `TS ${ABL[v.num.ts]}` : "", v.num.tipoDanni ? diTipo(v.num.tipoDanni) : "", dove({ n: v.nome, t: v.testo }), v.num.raggi > 1 ? `${v.num.raggi} raggi` : ""].filter(Boolean).join(", ");

/** Una voce del turno detta in una riga. x: { L, mod, testo } per gli incantesimi (testo: quello intero, se la voce non lo porta con sé). */
export function dice(v, x = {}) {
  if (v.cura && v.dado) return `ti ridà 1d${v.dado} + ${v.piu} PF`;
  if (COMUNI[v.id] || PAROLE_MIE[v.id]) return PAROLE_MIE[v.id] || COMUNI[v.id][1];
  if (v.apre === "oggetto") return v.testo.split(/\.(?:\s|$)/)[0];
  const i = { n: v.nome, t: v.testo || x.testo }, inc = v.tipo === "incantesimo" || (v.tipo === "oggetto" && !!v.num), unTesto = i.t || v.nota || "";
  const costo = prezzo(v.uso), nostra = inUnaRiga(v.nome, unTesto), fa = nostra ? [nostra] : !inc ? [breve(unTesto, costo)] : v.tipo === "oggetto" ? [v.consuma ? "6 m" : dove(i), ...colpisce(v.num)] : effetto(i, x) ? [dove(i), effetto(i, x)] : [breve(unTesto) || dove(i)];
  return [costo, ...fa].filter(Boolean).join(", ");
}

/** { slot: [{ k, liv, max, restano }], sezioni: [{ k, titolo, voci, gruppi }] }, senza le sezioni vuote.
    Una voce: { id, nome, breve, testo, num, figura, apri, vai, comune, liv, conc, slot, uso, spenta, poi }. num: i numeri in colonna, come un'arma ({ colpire, danni });
    apri: la sua pagina (apriCosa); vai: la parte dell'app dove andare; spenta: perché adesso non si può; poi: dal prossimo turno si potrà di nuovo.
    Un gruppo: { id, titolo, nomi, voci, vai }: chiuso mostra i nomi; si apre lì, oppure porta alla sua parte dell'app.
    Le armi le disegna la pagina, da tabellaAttacchi: in «attacchi» c'è ciò che sta con loro. lotta: durante uno scontro c'è anche l'Ispirazione, che fuori sta sulla Scheda. */
export function azioni(C, S, X, p, { lotta = false } = {}) {
  const pagina = pagine(C, S, X), t = tabellaMagie(C, S, X), gruppi = C.gruppiPrivilegi(X.L, X, S), sue = new Map(t.livelli.flatMap(l => l.voci).map(v => [v.nome, v]));
  const altre = new Map([...t.doni.map(v => [v.nome, v]), ...t.oggetti.flatMap(g => g.voci.map(v => [`${g.nome}|${v.nome}`, v]))]), sua = v => (v.di ? altre.get(`${v.di}|${v.nome}`) : sue.get(v.nome) || altre.get(v.nome)) || {};
  const figura = (v, apri) => { if (COMUNI[v.id]) return COMUNI[v.id][0]; if (v.apre === "oggetto") return "ampolla";
    if (v.tipo === "privilegio") { const g = /^priv:(\d+)\./.exec(apri); return figuraDi(v.nome, g ? gruppi[+g[1]].id : "altro"); }
    const d = v.tipo === "oggetto" && !v.num && definizione(S, v.nome); if (d) return figuraOggetto(v.nome, d);
    return figuraIncantesimo({ n: v.nome, t: v.testo || sua(v).testo || (v.num ? diTipo(v.num.tipoDanni) : "") }); };
  const riga = (v, davanti = "") => { const apri = pagina(v), { mod = null, testo = "" } = sua(v);
    return { id: v.id, nome: v.nome, breve: [davanti, dice(v, { L: X.L, mod, testo })].filter(Boolean).join(", "), testo: v.testo || testo || v.nota || "", figura: figura(v, apri), apri, vai: v.apre === "oggetto" ? "zaino" : "",
      num: null, comune: v.tipo === "comune", liv: v.uso ? 0 : v.liv || 0, conc: !!v.conc, slot: !!v.slot, uso: usoDi(v.uso), spenta: v.disponibile ? "" : minuscola(v.perche), poi: !!v.poi }; };
  /* le cose sue prima, quelle di tutti in fondo */
  const inOrdine = l => [...l.filter(v => v.tipo !== "comune"), ...l.filter(v => v.tipo === "comune")];

  const lanci = [...p.incantesimi, ...p.altri], suoi = v => !v.di && v.tipo === "incantesimo" && sue.has(v.nome), degli = new Map();
  lanci.filter(v => v.di).forEach(v => degli.set(v.di, [...(degli.get(v.di) || []), v]));
  const tanti = [...degli].filter(([, l]) => l.length > POCHI), pochi = [...degli].filter(([, l]) => l.length <= POCHI).flatMap(([, l]) => l);
  const diClasse = lanci.filter(v => suoi(v) && !comeArma(v)).sort((a, b) => a.liv - b.liv), tutti = p.azioni.filter(v => v.tipo === "comune"), impetuosa = tabellaRisorse(C, S, X).find(r => r.k === "ai");
  const gruppo = (id, titolo, l, x = {}) => ({ id, titolo, nomi: l.map(v => v.nome), voci: l.map(v => riga(v)), vai: "", ...x });
  const azione = p.azioni.filter(v => v.tipo !== "comune" && v.apre !== "oggetto"), usare = p.azioni.filter(v => v.apre === "oggetto");

  const sezioni = [
    { k: "prima", titolo: "Prima di attaccare", voci: p.prima.map(v => riga(v, v.costo === "bonus" ? lotta ? "azione bonus" : "bonus" : v.costo === "azione" ? "azione" : "")) },
    { k: "attacchi", titolo: "Attacchi", voci: [...lanci.filter(comeArma).map(v => ({ ...riga(v), breve: sottoArma(v), num: inColonna(v.num) })), ...p.manovre.map(v => riga(v))] },
    { k: "colpisci", titolo: "Quando colpisci", voci: p.colpisci.map(v => riga(v)) },
    { k: "bonus", titolo: "Azione bonus", voci: inOrdine(p.bonus).map(v => riga(v)) },
    { k: "azione", titolo: "Azione", voci: [...azione, ...pochi, ...lanci.filter(v => !v.di && !suoi(v) && !comeArma(v)), ...usare].map(v => riga(v)),
      gruppi: [...tanti.map(([di, l]) => gruppo(`di-${di}`, di, l)), ...(diClasse.length ? [gruppo("magie", "Incantesimi", diClasse, { vai: "magia" })] : []), gruppo("tutti", "Le azioni di tutti", tutti)] },
    { k: "reazione", titolo: "Reazione", voci: inOrdine(p.reazioni).map(v => riga(v)) },
    { k: "quando", titolo: "Quando vuoi", voci: [...(impetuosa ? [{ id: "impetuosa", nome: impetuosa.nome, breve: breve(impetuosa.testo), testo: impetuosa.testo, num: null, poi: false, figura: figuraDi(impetuosa.nome, "altro"), apri: "ris:ai", vai: "", comune: false, liv: 0, conc: false, slot: false,
      uso: usoDi({ k: "ai", max: impetuosa.max, restano: impetuosa.restano }), spenta: impetuosa.restano ? "" : "usi finiti" }] : []), ...p.sempre.filter(v => lotta || v.id !== "ispirazione").map(v => riga(v))] },
  ].map(s => ({ gruppi: [], ...s })).filter(s => s.voci.length || s.gruppi.length);
  return { slot: t.livelli.map(l => l.slot).filter(Boolean), sezioni };
}

/** Le parti della pagina di chi aspetta il suo turno: l'Azione impetuosa si fa solo nel proprio, quindi passa da «Quando vuoi» alle azioni di dopo. */
export function aspettando(sezioni) {
  const sua = v => v.id === "impetuosa", q = sezioni.find(s => s.k === "quando"), v = q && q.voci.find(sua); if (!v) return sezioni;
  return sezioni.map(s => s === q ? { ...s, voci: s.voci.filter(x => !sua(x)) } : s.k === "azione" ? { ...s, voci: [v, ...s.voci] } : s).filter(s => s.voci.length || s.gruppi.length);
}

/** Mentre si gioca un turno, che cosa dire accanto al titolo di una parte della pagina che per questo turno non serve più. Vuoto se serve ancora. */
export function nota(k, p) {
  const { azione, azioni: libere, inAttacco, bonus, reazione } = p.stato;
  if (k === "prima") return !azione ? "vale dal prossimo turno" : bonus ? "" : "azione bonus già usata";
  if (k === "azione") return libere ? "" : inAttacco ? "stai attaccando" : "già usata";
  return (k === "bonus" && !bonus) || (k === "reazione" && !reazione) ? "già usata" : "";
}
