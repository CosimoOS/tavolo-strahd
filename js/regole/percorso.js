/* «Le tue scelte»: tutto quello che si è scelto salendo di livello, una riga per scelta, e come correggerlo dopo.
   Funzioni pure, provate da test/percorso.test.js. La scheda le usa attraverso C.percorso(S).

   Una riga: { classe, nomeClasse, livello (di quella classe), def (la scelta com'è scritta nella classe),
               valore (null se manca), etichetta (come si legge), indice (dove sta sulla scheda), sotto (viene dalla sottoclasse) } */
import { calcola, clone, SK } from "./base.js";
import { opzioniDi, daSalvare } from "./scelte.js";
import { STILI, stiliPer } from "./stili.js";

const STILE = { id: "stile", tipo: "stile", titolo: "Stile di combattimento" };

/** Le righe, classe per classe e livello per livello.
    parti: [{ id, cl, sub, lv, sottoclasse (chiave o nome), domanda (la scelta della sottoclasse) }] */
export function righe(parti, S, opz = {}) {
  const scelte = S.scelte || [], usate = new Set(), stili = new Set(), out = [];
  /* la voce salvata per questa scelta: quella segnata per questo livello (`al`), se no la prima libera in ordine di livello */
  const voce = (classe, livello, id) => {
    const libere = scelte.map((x, i) => ({ x, i })).filter(({ x, i }) => !usate.has(i) && x.id === id && (!x.classe || x.classe === classe));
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
    [[p.cl, false], [p.sub, true]].forEach(([da, sotto]) => (da.scelte ? da.scelte(l, S0, opz) : []).forEach(def => {
      if (def.tipo === "cambio-stile" || (def.senza && qui[def.senza[0]] === def.senza[1])) return;
      const v = voce(p.id, l, def.id), val = v ? v.x.valore : def.predefinita;
      qui[def.id] = val;
      const nomi = [].concat(val ?? []).map(id => ((def.opzioni || []).find(o => o.id === id) || { nome: id }).nome);
      metti(def, val, v ? v.i : null, nomi.join(", "), sotto);
    }));
  }
  return out;
}

/** Le scelte ancora da fare. */
export const mancanti = righe => righe.filter(r => r.valore == null || (Array.isArray(r.valore) && !r.valore.length));

/** Tra cosa si può scegliere per una riga: senza ciò che si è già preso altrove, ma con ciò che ha adesso. */
export function opzioniRiga(C, S, r) {
  const d = r.def, suoi = [].concat(r.valore ?? []);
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
