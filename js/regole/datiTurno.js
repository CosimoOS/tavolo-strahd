/* Tutto quello che serve per giocare un turno, letto dalla scheda: armi e incantesimi con i loro numeri, slot e usi rimasti,
   privilegi, condizioni. Lo usano gli attacchi guidati (js/attacco.js) e la pagina «Tocca a te» (js/possibilita.js).
   Funzione pure, provata da test/possibilita.test.js. P: il personaggio (js/classi/componi.js); St: la sua scheda;
   opz: le regole del tavolo ({ munizioniInfinite }). */
import { calcola, attacchiOrdinati, STYLES } from "./base.js";
import { INCANTESIMI_ATTACCO, extraDisponibili, dadiIncantesimo, raggiIncantesimo, notaIncantesimo, usabileInCombattimento } from "./magia.js";
import { munizioneDi } from "./munizioni.js";
import { effettoAttivo, bonusColpire } from "./effetti.js";
import { statoMorte } from "./morte.js";
import { spiega } from "./condizioni.js";

export function datiTurno(P, St, opz = {}) {
  const X = calcola(P, St), L = X.L;
  const contate = P.risorse ? P.risorse(L, X, St) : [];
  const slot = contate.filter(r => /^slot\d$/.test(r.k)).map(r => ({ liv: +r.k.slice(4), max: r.max, liberi: Math.max(0, r.max - (St[r.k] || 0)) }));
  const liberi = liv => (slot.find(s => s.liv === liv) || {}).liberi || 0;
  /* 1. le armi */
  /* Arma magica attiva: +1 a colpire e ai danni con l'arma incantata */
  const eff = effettoAttivo(St), piu = a => bonusColpire(eff, a.id);
  const armi = attacchiOrdinati(X).map(a => ({ ...a, hit: a.hit + piu(a), mod: a.mod + piu(a) })).map(a => ({ n: a.n, tipo: "arma", wid: a.id, munizione: munizioneDi(St, a, opz.munizioniInfinite), hit: a.hit, t: (a.t || "").toLowerCase(), nota: a.note || "", distanza: !!a.ranged,
    parti: [{ n: a.dice[0], f: a.dice[1], mod: a.mod, t: (a.t || "").toLowerCase() }], dice: a.dice, mod: a.mod, magic: a.magic }));
  /* 2. gli incantesimi d'attacco che conosce o ha preparato (trucchetti compresi) */
  const magie = P.magie ? P.magie(L, X, St) : [], noti = new Set(), schede = {};
  const incantesimi = [];
  magie.forEach(m => {
    const suoi = [...m.scelti, ...m.fissi, ...(m.trucchetti ? m.trucchetti.scelti : [])];
    suoi.forEach(i => { schede[i.n] = i; });
    suoi.map(i => i.n).forEach(n => {
      noti.add(n);
      const e = INCANTESIMI_ATTACCO[n]; if (!e || incantesimi.some(i => i.n === n)) return;
      incantesimi.push({ n, tipo: e.tipo, hit: m.colpire + X.bonus.colpire, cd: m.cd, ts: e.ts, meta: !!e.meta, area: !!e.area, slot: e.slot || 0,
        parti: dadiIncantesimo(e, L, P.bonusIncantesimo ? P.bonusIncantesimo(n, X, St) : 0), raggi: raggiIncantesimo(e, L), nota: notaIncantesimo(e, L),
        etichetta: e.trucchetto ? "trucchetto" : "incantesimo", disponibile: !e.slot || liberi(e.slot) > 0 });
    });
  });
  /* 3. incantesimi di un oggetto (l'Armatura Cremesi), finché è in sintonia e ha usi */
  const oggetto = (P.incantesimiOggetto || []).filter(o => !o.richiede || St.attuned.some(a => o.richiede.test(a)))
    .map(o => ({ ...o, ...(o.hit != null ? { hit: o.hit + X.bonus.colpire } : {}), etichetta: "incantesimo", daOggetto: true, disponibile: !o.uso || (St[o.uso] || 0) < o.max, usiRimasti: o.uso ? o.max - (St[o.uso] || 0) : null }));
  /* 4. acqua santa da lanciare, se ce l'ha */
  const acqua = St.inv.some(t => /acqua santa/i.test(t)) ? [{ n: "Acqua santa", tipo: "attacco", hit: X.M.des + X.bonus.colpire, consuma: "Acqua santa", etichetta: "oggetto", armaImprovvisata: true,
    parti: [{ n: 2, f: 6, t: "radianti" }], nota: "lanciata a 6 m: solo contro non morti e immondi", disponibile: true }] : [];
  /* gli extra ai danni che può accendere quando colpisce con un'arma */
  const extra = extraDisponibili({ noti, scelte: St.scelte || [], liberi, diClasse: P.extraDanni ? P.extraDanni(L, X, St) : [] });
  /* le azioni del turno: quanti attacchi per azione (Attacco extra), Azione impetuosa, azioni bonus e reazioni */
  const lancio = (i, come) => ({ n: i.n, liv: i.liv || 0, conc: !!i.conc, testo: i.t, tipo: "incantesimo", come,
    slot: i.liv ? slot.filter(x => x.liv >= i.liv) : [], disponibile: !i.liv || slot.some(x => x.liv >= i.liv && x.liberi > 0) });
  const incTesti = Object.values(schede), privilegi = P.feats ? P.feats(L, X, St) : [];
  const volte = P.secondWind ? Math.max(1, P.reUses(L)) : 0;   // quante volte Recuperare energie tra un riposo e l'altro
  const bonus = [
    ...(volte ? [{ n: "Recuperare energie", tipo: "cura", testo: `Recuperi 1d10 + ${L} PF.`, dado: 10, piu: L, uso: "re",
      disponibile: (St.re || 0) < volte, usiRimasti: Math.max(0, volte - (St.re || 0)) }] : []),
    ...incTesti.filter(i => /^azione bonus/i.test(i.t || "")).map(i => lancio(i, "bonus")),
  ];
  const reazioni = [
    ...privilegi.filter(([, t]) => /\breazion/i.test(t || "")).map(([n, t]) => ({ n: n.replace(/^Talento: /, ""), testo: t, tipo: "privilegio" })),
    ...(St.styles || []).filter(n => /\breazion/i.test(STYLES[n] || "")).map(n => ({ n, testo: STYLES[n], tipo: "stile" })),
    ...incTesti.filter(i => /^reazione/i.test(i.t || "")).map(i => lancio(i, "reazione")),
  ];
  /* tutto ciò che ha usi contati, slot a parte: le risorse di classe, le riserve a punti (ki, imposizione delle mani) e quelle
     del guerriero, che la scheda tiene a parte. S[k] conta gli usi già spesi. una: come si chiama un uso solo («dado di
     superiorità»); poi: { k, costo } con che cosa si paga quando sono finiti; insieme: la chiave di un'altra risorsa di cui ogni
     uso ne spende uno (Imbrigliare il potere divino consuma anche Incanalare divinità), o { k, costo } se ne spende di più. */
  const usi = (k, nome, max, testo = "", { punti, una, poi, insieme } = {}) => ({ k, nome, testo, max, restano: Math.max(0, max - (St[k] || 0)), ...(punti ? { punti } : {}), ...(una ? { una } : {}), ...(poi ? { poi } : {}), ...(insieme ? { insieme } : {}) });
  const risorse = [
    ...contate.filter(r => !/^slot\d$/.test(r.k)).map(r => usi(r.k, r.nome, r.max, r.testo, r)),
    ...(P.riserve ? P.riserve(L, X, St) : []).map(r => usi(r.k, r.nome, r.max, r.testo, { punti: true })),
    ...(volte ? [usi("re", "Recuperare energie", volte)] : []),
    ...(P.indom && P.indom(L) ? [usi("ind", P.indName || "Indomito", P.indom(L))] : []),
  ];
  return { nome: P.name, femminile: !!P.femminile, livello: L, critMin: P.critMin(L), morte: { stato: statoMorte(St), s: St.deathS || 0, f: St.deathF || 0, turno: St.morteTurno || "" },
    attacchi: armi, opzioni: [...armi, ...incantesimi, ...oggetto, ...acqua], extra,
    punizione: !!P.punizione && L >= 2, slot, inv: St.inv.slice(), usabili: St.inv.filter(usabileInCombattimento),
    perAzione: P.attacks(L), impetuose: P.surge ? { max: P.surges(L), usate: St.ai || 0 } : null,
    az: St.az || null, reazione: St.reazione || null, bonus, reazioni, conc: St.conc || "", effetto: eff, insp: P.insp ? (St.insp || 0) : 0,
    /* per la pagina «Tocca a te» */
    privilegi, risorse, incantesimi: incTesti, stili: (St.styles || []).slice(), conds: (St.conds || []).slice(), exh: St.exh || 0, condizioni: spiega(St), vel: X.vel,
    magia: magie.map(m => ({ nome: m.nome, cd: m.cd, colpire: m.colpire + X.bonus.colpire })) };
}
