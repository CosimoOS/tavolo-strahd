/* Le scelte fatte: tutto quello che si è scelto salendo di livello, una riga per scelta, e come correggerlo dopo.
   Funzioni pure, provate da test/percorso.test.js. La scheda le usa attraverso C.percorso(S).

   Una riga: { classe, nomeClasse, livello (di quella classe), def (la scelta com'è scritta nella classe),
               valore (null se manca), etichetta (come si legge), indice (dove sta sulla scheda), sotto (viene dalla sottoclasse) }
   In fondo ci sono i talenti e gli aumenti dei punteggi (def.tipo "asi", livello del personaggio) e ciò che si è aggiunto a mano,
   oltre a quello che danno le classi (mano: true). */
import { calcola, clone, SK } from "./base.js";
import { opzioniDi, daSalvare, siChiede, aElenco } from "./scelte.js";
import { STILI, stiliPer } from "./stili.js";
import { cambiaAsi, etichettaAsi } from "./aumenti.js";
import { elencoNomi } from "./gruppo.js";

const STILE = { id: "stile", tipo: "stile", titolo: "Stile di combattimento" };
/* come si chiama UNA di queste cose, per chi ne aggiunge una a mano (la domanda della classe ne chiede tre, o due) */
const UNA = { totem: "Spirito totemico", "aspetto-bestia": "Aspetto della bestia", "sintonia-totem": "Sintonia totemica", "trucchetto-natura": "Trucchetto del Dominio della Natura", "trucchetto-morte": "Trucchetto del Dominio della Morte",
  territorio: "Terra del circolo", manovre: "Manovra", rune: "Runa", disciplina: "Disciplina elementale", "nemico-prescelto": "Nemico prescelto", terreno: "Terreno prescelto",
  preda: "Preda del cacciatore", tattiche: "Tattica difensiva", multiattacco: "Multiattacco", difesa: "Difesa superiore", compagno: "Compagno animale", "dono-fatato": "Dono della Selva Fatata",
  metamagia: "Metamagia", "antenato-draconico": "Antenato draconico", suppliche: "Supplica occulta", infusioni: "Infusione", "modello-armatura": "Modello di armatura", "dono-patto": "Dono del patto", "trucchetti-tomo": "Trucchetto del Libro delle ombre",
  "arcanum-6": "Arcanum mistico di 6°", "arcanum-7": "Arcanum mistico di 7°", "arcanum-8": "Arcanum mistico di 8°", "arcanum-9": "Arcanum mistico di 9°", "tipo-genio": "Genio patrono" };
const nomiDi = (def, v) => [].concat(v ?? []).map(id => ((def.opzioni || []).find(o => o.id === id) || { nome: id }).nome).join(", ");

/** Come si riconosce una riga: la usano la finestra e i pulsanti. */
export const chiaveRiga = r => r.def.tipo === "asi" ? `asi|${r.indice}` : r.mano ? `mano|${r.def.id}|${r.indice}` : [r.classe, r.livello, r.def.id].join("|");

/* le opzioni che le proprie classi danno a qualche livello, e che si possono avere in più: una voce per tipo, con tutte le sue
   opzioni. Fuori ciò che si scrive o si segna altrove (le abilità) e le alternative che ne sostituiscono un'altra */
export function opzioniDiClasse(parti, S, opz) {
  const tutte = new Map();
  for (const p of parti) for (let l = 1; l <= 20; l++) [p.cl, p.sub].forEach(da => (da.scelte ? da.scelte(l, S, opz) : []).forEach(d => {
    if (d.tipo || !d.opzioni || d.predefinita != null) return;
    const k = `${p.id}|${d.id}`, c = tutte.get(k) || { ...d, classe: p.id, nomeClasse: p.cl.nome, titolo: UNA[d.id] || d.titolo, opzioni: [] };
    c.opzioni = [...c.opzioni, ...d.opzioni.filter(o => !c.opzioni.some(x => x.id === o.id))]; tutte.set(k, c);
  }));
  return [...tutte.values()];
}

/** Le righe, classe per classe e livello per livello.
    parti: [{ id, cl, sub, lv, sottoclasse (chiave o nome), domanda (la scelta della sottoclasse), inPiu (ciò che chiede una seconda classe) }] */
export function righe(parti, S, opz = {}) {
  const scelte = S.scelte || [], usate = new Set(), stili = new Set(), out = [];
  /* la voce salvata per questa scelta: quella segnata per questo livello (`al`), se no la prima libera in ordine di livello */
  const voce = (classe, livello, id) => {
    const libere = scelte.map((x, i) => ({ x, i })).filter(({ x, i }) => !usate.has(i) && !x.mano && x.id === id && (!x.classe || x.classe === classe));
    const v = libere.find(({ x }) => x.al === livello) || libere.filter(({ x }) => x.al == null).sort((a, b) => (a.x.livello || 0) - (b.x.livello || 0))[0];
    if (v) usate.add(v.i);
    return v;
  };
  /* gli stili sono salvati solo per nome: il primo libero che quella classe può avere */
  const stileDi = classe => {
    const puo = n => { const s = STILI.find(x => x.nome === n); return !s || s.classi.includes(classe); };
    const i = (S.styles || []).findIndex((n, k) => !stili.has(k) && puo(n));
    if (i >= 0) stili.add(i);
    return i;
  };
  for (const p of parti) for (let l = 1; l <= p.lv; l++) {
    const metti = (def, valore, indice, etichetta, sotto = false) =>
      out.push({ classe: p.id, nomeClasse: p.cl.nome, livello: l, def, valore: valore ?? null, indice: indice ?? null, etichetta: etichetta || "", sotto });
    if (l === p.cl.sottoclasseAl) metti(p.domanda, p.sottoclasse, null, p.sub.nome);
    [[p.cl.stileAl, false], [p.sub.stileExtraAl, true]].filter(([al]) => al === l).forEach(([, sotto]) => {
      const i = stileDi(p.id), n = i < 0 ? null : S.styles[i];
      metti(sotto ? { ...STILE, titolo: "Stile di combattimento aggiuntivo" } : STILE, n, i < 0 ? null : i, n, sotto);
    });
    /* le scelte della classe e della sottoclasse vedono solo quelle dei livelli prima, come quando si è saliti */
    const S0 = { ...S, scelte: scelte.filter((_, i) => usate.has(i)) }, qui = {};
    [[{ scelte: () => (l === 1 && p.inPiu) || [] }, false], [p.cl, false], [p.sub, true]].forEach(([da, sotto]) => (da.scelte ? da.scelte(l, S0, opz) : []).forEach(def => {
      if (def.tipo === "cambio-stile" || !siChiede(def, qui)) return;
      const v = voce(p.id, l, def.id), val = v ? v.x.valore : def.predefinita;
      qui[def.id] = val;
      metti(def, val, v ? v.i : null, nomiDi(def, val), sotto);
    }));
  }
  /* talenti e aumenti dei punteggi, al livello del personaggio in cui si sono presi */
  (S.asi || []).forEach((a, i) => out.push({ classe: null, nomeClasse: "", livello: a.level, def: { id: "asi", tipo: "asi", titolo: a.feat ? "Talento" : "Aumento dei punteggi" },
    valore: a, indice: i, etichetta: etichettaAsi(a), sotto: false, ...(a.mano ? { mano: true } : {}) }));
  /* ciò che si è aggiunto a mano: gli stili che nessuna classe ha dato, e le opzioni di classe in più */
  const aMano = (def, valore, indice, classe = null, nomeClasse = "") => out.push({ classe, nomeClasse, livello: null, def, valore, indice, etichetta: nomiDi(def, valore), sotto: false, mano: true });
  (S.styles || []).forEach((n, i) => { if (!stili.has(i)) aMano(STILE, n, i); });
  if (scelte.some(x => x.mano)) {
    const defs = opzioniDiClasse(parti, S, opz);
    scelte.forEach((x, i) => {
      if (!x.mano) return;
      const d = defs.find(c => c.id === x.id && c.classe === x.classe) || { id: x.id, titolo: UNA[x.id] || "Opzione di classe", opzioni: [] };
      aMano({ ...d, ...(aElenco(d) ? { quante: 1 } : {}) }, x.valore, i, x.classe || null, d.nomeClasse || "");
    });
  }
  return out;
}

/** Come si racconta una scelta appena fatta, nella carta di fine livello: di un'abilità il nome da solo non dice che cosa si è avuto. */
export const comeNovita = r => { const [prima] = [["abilita", "Competenza in "], ["maestria", "Maestria in "]].filter(([t]) => t === r.def.tipo).map(x => x[1]); return prima ? prima + elencoNomi([].concat(r.valore)) : r.etichetta; };

/** Le scelte ancora da fare. */
export const mancanti = righe => righe.filter(r => r.valore == null || (Array.isArray(r.valore) && !r.valore.length));

/** Tra cosa si può scegliere per una riga: senza ciò che si è già preso altrove, ma con ciò che ha adesso. */
export function opzioniRiga(C, S, r) {
  const d = r.def, suoi = [].concat(r.valore ?? []);
  if (d.tipo === "stile" && r.mano) return stiliTutti(C, S, r.indice);
  if (d.tipo === "stile") return stiliPer(r.classe, (S.styles || []).filter((_, i) => i !== r.indice), C.opzioni().tasha)
    .map(s => ({ id: s.nome, nome: s.nome, testo: s.testo }));
  if (d.tipo === "maestria" || d.tipo === "abilita") {
    const senzaSuoi = a => a.filter(n => !suoi.includes(n));
    return opzioniDi(d, { abilita: SK.map(s => s[0]), maestrie: senzaSuoi(C.maestrie(S)),
      competenti: (d.tipo === "abilita" ? senzaSuoi : a => a)(calcola(C, S).skills.filter(x => x.p).map(x => x.n)) });
  }
  const altrove = (S.scelte || []).filter((x, i) => i !== r.indice && x.id === d.id && (!x.classe || x.classe === r.classe)).flatMap(x => [].concat(x.valore));
  return (d.opzioni || []).filter(o => d.tipo === "sottoclasse" || suoi.includes(o.id) || !altrove.includes(o.id));
}

/** La scheda con la scelta di una riga fatta o cambiata (quella di partenza non si tocca).
    valore: come lo dà la finestra; testo: ciò che si è scritto a mano (tipo "testo", o la sottoclasse «altra»). */
export function applica(C, S, r, valore, testo) {
  if (r.def.tipo === "asi") return valore ? cambiaAsi(S, r.indice, valore) : clone(S);
  const N = clone(S), d = r.def, v = d.tipo === "stile" ? valore : daSalvare(d, valore, testo);
  if (v == null) return N;
  if (d.tipo === "stile") {
    N.styles = N.styles || [];
    if (r.indice == null) N.styles.push(v); else N.styles[r.indice] = v;
    return N;
  }
  if (d.tipo === "sottoclasse") {
    if (v === r.valore) return N;
    /* ciò che si era scelto per la sottoclasse di prima se ne va con lei; i PF in più a ogni livello si contano da capo */
    const via = C.percorso(S).filter(x => x.sotto && x.classe === r.classe && x.indice != null);
    const tolte = tipo => via.filter(x => (x.def.tipo === "stile") === tipo).map(x => x.indice);
    N.scelte = (N.scelte || []).filter((_, i) => !tolte(false).includes(i));
    N.styles = (N.styles || []).filter((_, i) => !tolte(true).includes(i));
    N.sottoclassi = { ...(N.sottoclassi || {}), [r.classe]: v };
    const pf = C.pfSottoclassi(N) - C.pfSottoclassi(S);
    if (pf) { N.maxhp += pf; N.hp = pf > 0 ? N.hp + pf : Math.min(N.hp, N.maxhp); }
    return N;
  }
  N.scelte = N.scelte || [];
  if (r.indice != null) N.scelte[r.indice].valore = v;
  /* `al`: il livello di classe a cui appartiene, così una scelta fatta dopo torna sempre alla sua riga */
  else N.scelte.push({ livello: S.livelli ? S.level : r.livello, classe: r.classe, id: d.id, valore: v, al: r.livello });
  return N;
}

/** Una riga si può togliere? La sottoclasse no: si cambia. Ciò che dà la classe torna «da scegliere». */
export const siToglie = r => r.indice != null && r.def.tipo !== "sottoclasse";
/** La scheda senza quella scelta (quella di partenza non si tocca). */
export function togliRiga(C, S, r) {
  if (r.def.tipo === "asi") return cambiaAsi(S, r.indice, null);
  const N = clone(S), via = (lista, i) => (lista || []).filter((_, k) => k !== i);
  if (r.def.tipo === "stile") N.styles = via(N.styles, r.indice); else N.scelte = via(N.scelte, r.indice);
  return N;
}

/* tutti gli stili che ancora non si hanno, prima quelli delle proprie classi; degli altri si dice di chi sono. L'app avverte, non vieta */
function stiliTutti(C, S, tranne = null) {
  const gia = (S.styles || []).filter((_, i) => i !== tranne), mie = C.partiDi(S).map(p => p.id), tasha = C.opzioni().tasha;
  const nota = s => [!s.classi.some(c => mie.includes(c)) && `Nel manuale è ${elencoNomi(s.classi.map(c => `del ${c}`))}`, s.fonte === "Tasha" && !tasha && "È tra le opzioni di Tasha"].filter(Boolean).join(". ");
  return STILI.filter(s => !gia.includes(s.nome)).map(s => ({ id: s.nome, nome: s.nome, testo: s.testo, ...(nota(s) ? { nota: nota(s) } : {}) }))
    .sort((a, b) => (/^Nel/.test(a.nota || "") ? 1 : 0) - (/^Nel/.test(b.nota || "") ? 1 : 0));
}
/** Che cosa si può aggiungere a mano: [{ id, classe?, titolo, opzioni: [{ id, nome, testo, nota? }] }].
    Gli stili di combattimento per tutti, poi le opzioni delle proprie classi (una manovra, una supplica, un totem in più). */
export function aggiunte(C, S) {
  const altre = opzioniDiClasse(C.partiDi(S), S, C.opzioni()).map(d => {
    const gia = (S.scelte || []).filter(x => x.id === d.id && (!x.classe || x.classe === d.classe)).flatMap(x => [].concat(x.valore));
    return { id: d.id, classe: d.classe, nomeClasse: d.nomeClasse, titolo: d.titolo, opzioni: d.opzioni.filter(o => !gia.includes(o.id)) };
  });
  return [{ id: "stile", titolo: STILE.titolo, opzioni: stiliTutti(C, S) }, ...altre].filter(a => a.opzioni.length);
}
/** La scheda con quella cosa in più. classe: serve quando due classi hanno un'opzione con la stessa chiave. */
export function conAggiunta(C, S, id, valore, classe) {
  const N = clone(S); if (valore == null) return N;
  if (id === "stile") { N.styles = [...(N.styles || []), valore]; return N; }
  const d = opzioniDiClasse(C.partiDi(S), S, C.opzioni()).find(x => x.id === id && (!classe || x.classe === classe)); if (!d) return N;
  N.scelte = [...(N.scelte || []), { livello: S.level, classe: d.classe, id, valore: aElenco(d) ? [valore] : valore, mano: true }];
  return N;
}
