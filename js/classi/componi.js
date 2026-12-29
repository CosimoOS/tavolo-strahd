/* Unisce un personaggio (chi è: nome, punteggi, equipaggiamento, storia) con la sua classe, o le sue classi
   se è un multiclasse (Petrus: Ranger 5 / Druido 1), e restituisce le "regole" che la scheda usa.
   Un personaggio nuovo è solo una riga di dati, non codice nuovo.

   Livelli: S.level è il livello totale; S.livelli = { ranger: 5, druido: 1 } quelli di ogni classe
   (per chi ha una sola classe può mancare: vale tutto per la prima).
   opzioni() dà le regole del tavolo, per ora { tasha: true/false } (opzioni del Calderone di Tasha). */
import { talento } from "../regole/talenti.js";
import { slotMezzo, slotTerzo } from "./comune.js";
import { classiPrendibili } from "../regole/multiclasse.js";
import { identita } from "../regole/identita.js";
import { ELENCO, semprePronti, perNome, trucchettiDi } from "./incantesimi.js";
import { righe } from "../regole/percorso.js";

/* slot di un incantatore "pieno" per livello da incantatore (serve anche per sommare i multiclasse) */
const PIENO = [[], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
export const slotPieno = l => PIENO[Math.max(0, Math.min(20, l))];

/** Chi sa lanciare gli incantesimi: la classe, o la sottoclasse quando la classe da sola non ne lancia (Cavaliere Mistico,
    Mistificatore Arcano: le loro voci stanno in `lancia`, scritte come quelle di una classe). null se a quel livello nessuna delle due. */
const chiLancia = p => p.cl.magia(p.lv) ? p.cl : p.sub && p.sub.lancia && p.sub.lancia.magia(p.lv) ? p.sub.lancia : null;

/** Livello da incantatore per gli slot: le classi "piene" contano intere, le "mezze" (paladino, ranger) metà e chi lancia per un
    terzo un terzo, per difetto. Con una sola classe che lancia incantesimi si usa la sua tabella; con più di una, quella del multiclasse. */
const TABELLE = { pieno: [slotPieno, 1], mezzo: [slotMezzo, 2], terzo: [slotTerzo, 3] };
export function slotMulticlasse(parti) {
  const lancia = parti.filter(p => p.lv > 0).map(p => [p.lv, TABELLE[(chiLancia(p) || {}).incantatore]]).filter(([, t]) => t);
  if (lancia.length === 1) { const [lv, [tabella]] = lancia[0]; return tabella(lv); }
  return slotPieno(lancia.reduce((n, [lv, [, parte]]) => n + Math.floor(lv / parte), 0));
}

/* la sottoclasse con quel nome-chiave; se non è tra quelle scritte è un nome messo a mano: solo il nome */
const subDi = (cl, k) => (cl.sottoclassi || {})[k] || (k ? { nome: k } : {});

/* la domanda «quale sottoclasse?»: quelle scritte per la classe, più un'altra di cui si scrive solo il nome */
const domandaSub = cl => ({ id: "sottoclasse", tipo: "sottoclasse", titolo: cl.nomeSottoclasse || "Sottoclasse",
  opzioni: [...Object.entries(cl.sottoclassi || {}).map(([k, s]) => ({ id: k, nome: s.nome, testo: s.testo || "" })),
    { id: "altra", nome: "Un'altra", testo: "Scrivi il suo nome: i privilegi li aggiungi tu a mano dalla scheda." }] });

export function componi(P, CLASSI, opzioni = () => ({ tasha: false })) {
  const base = P.classi || [{ classe: P.classe, sottoclasse: P.sottoclasse }];
  const opz = () => opzioni() || {};
  const prima = CLASSI[base[0].classe];
  let St = P.def;                                          // ultimo stato visto (lo aggiorna calcola)
  const livelli = S => (S && S.livelli) || { [base[0].classe]: (S || St).level };
  /* la sottoclasse di una classe: quella scelta sulla scheda (S.sottoclassi), se no quella scritta nel personaggio.
     Una classe che non la fa scegliere (sottoclasseAl mancante) e ne ha una sola scritta usa quella.
     Una classe può leggerla anche da dove la salvava una versione vecchia dell'app (sottoclasseDa).
     Un nome scritto a mano resta un nome, senza privilegi. */
  const fissa = id => (base.find(v => v.classe === id) || {}).sottoclasse;
  const sceltaSub = (id, S) => ((S && S.sottoclassi) || {})[id] || (CLASSI[id].sottoclasseDa ? CLASSI[id].sottoclasseDa(S) : undefined);
  const sottoDi = (id, S) => { const cl = CLASSI[id], scritte = Object.keys(cl.sottoclassi || {}); return sceltaSub(id, S) || fissa(id) || (!cl.sottoclasseAl && scritte.length === 1 ? scritte[0] : undefined); };
  /* le classi del personaggio: quelle di partenza più quelle prese salendo di livello (stanno in S.livelli) */
  const vociDi = (S = St) => {
    const altre = Object.keys((S && S.livelli) || {}).filter(id => S.livelli[id] > 0 && CLASSI[id] && !base.some(v => v.classe === id));
    return [...base.map(v => v.classe), ...altre].map(id => ({ classe: id, sottoclasse: sottoDi(id, S) }));
  };
  /* le classi con il loro livello; L (se dato) vale per chi ha una sola classe, come nei calcoli "a quel livello" */
  const parti = (S = St, L = null) => { const voci = vociDi(S); return voci.map(v => {
    const cl = CLASSI[v.classe];
    return { id: v.classe, cl, sub: subDi(cl, v.sottoclasse), lv: L != null && voci.length === 1 ? L : (livelli(S)[v.classe] || 0) };
  }).filter(p => p.lv > 0); };
  const conSub = v => ({ id: v.classe, cl: CLASSI[v.classe], sub: subDi(CLASSI[v.classe], v.sottoclasse) });
  const tutte = (S = St) => vociDi(S).map(conSub);
  const elenco = (S, re) => ((S && S.scelte) || []).filter(x => re.test(x.id)).flatMap(x => [].concat(x.valore));
  const max = (f, d = 0, L = null) => parti(St, L).reduce((m, p) => Math.max(m, f(p) || 0), d);
  const prima1 = (f, L = null) => { for (const p of parti(St, L)) { const v = f(p); if (v) return v; } return null; };
  const talentiPresi = S => (S.asi || []).filter(a => a.feat).map(a => ({ a, t: talento(a.feat) }));
  const chiaveInc = (id, tipo) => id === "paladino" && tipo === "preparati" ? "preparati" : id === "ranger" && tipo === "conosciuti" ? "conosciuti" : `${tipo}_${id}`;

  /* un incantesimo dal suo nome: prima quelli scritti a mano sulla scheda, poi l'elenco della classe, poi tutti gli altri */
  const trovaInc = (S, n, tra) => {
    const mio = (S.incantesimiMiei || []).find(i => i.n === n); if (mio) return { ...mio, t: mio.t || "", mio: true };
    const suo = tra.find(i => i.n === n); if (suo) return suo;
    const altro = ELENCO.find(i => i.n === n); return altro ? { ...altro, fuori: true } : { n, liv: 1, t: "", fuori: true };
  };
  /* i trucchetti di una classe; paladino e ranger li hanno solo con uno stile di Tasha (Guerriero benedetto, Guerriero druidico) */
  const DA_STILE = { paladino: ["Guerriero benedetto", "chierico"], ranger: ["Guerriero druidico", "druido"] };
  const trucchettiDelle = (p, S) => {
    const chiave = `trucchetti_${p.id}`, da = chiLancia(p);
    if (da.trucchettiClasse) return { chiave, limite: da.quantiTrucchetti(p.lv) + (p.sub.trucchettiInPiu ? p.sub.trucchettiInPiu(p.lv) : 0), lista: da.trucchettiClasse(opz()) };
    const [stile, di] = DA_STILE[p.id] || [];
    return stile && (S.styles || []).includes(stile) ? { chiave, limite: 2, lista: trucchettiDi(di, opz()) } : null;
  };

  const C = {
    /* chi è */
    /* nome, tratti, competenze e abilità: vale ciò che è salvato sulla scheda (Modifica scheda), se no quello di partenza */
    id: P.id, get name() { return identita(P, St).name; }, stemma: P.stemma, femminile: !!P.femminile, get tags() { return identita(P, St).tags; }, get kv() { return identita(P, St).kv; }, magic: P.magic || /^$/,
    def: P.def,
    /* le abilità con competenza: quelle scritte sulla scheda (le sceglie chi crea il personaggio, si cambiano da Modifica) e quelle
       date da una scelta di livello, dalla classe o dalla sottoclasse, che ci sono finché c'è ciò che le dà */
    abilitaScritte: (S = St) => identita(P, S).skills,
    abilitaDate: (S = St) => [...new Set([...elenco(S, /^abilita/), ...parti(S).flatMap(p => [p.cl, p.sub].flatMap(da => da.abilita ? da.abilita(p.lv, S) : []))])],
    get skills() { return [...new Set([...C.abilitaScritte(), ...C.abilitaDate()])]; },
    /* maestria: abilità in cui la competenza vale doppio (scelte salendo di livello, o messe a mano da Modifica) */
    maestrie: (S = St) => [...new Set([...(((S && S.chi) || {}).maestrie || []), ...elenco(S, /^(maestria|abilita-doppia)/)])], correggi: P.correggi, png: !!P.png, incantesimiOggetto: P.incantesimiOggetto || [], resOggetto: P.resOggetto || [], armor: !!P.armor, insp: P.insp !== false,
    /* fin dove può salire da sola una scheda nata nell'app (js/regole/livelli.js: viaFino) */
    finoAl: P.finoAl || 0,
    classeId: base[0].classe, sottoclasseId: base[0].sottoclasse, get multiclasse() { return vociDi().length > 1; },
    vediStato(S) { St = S; },
    get classe() { const p = parti(); return p.length > 1 ? p.map(x => `${x.cl.nome} ${x.lv}`).join(" · ") : prima.nome; },
    get sub() { return parti().filter(p => p.lv >= (p.cl.sottoclasseAl || 1)).map(p => p.sub.nome).filter(Boolean).join(" · "); },
    /* numeri */
    hitDie: prima.dadoVita, hpAvg: prima.pfMedia, saves: prima.ts, asi: prima.asi,
    get armature() { return [...new Set(parti().flatMap(p => [...(p.cl.armature || []), ...(p.sub.armature || [])]))]; },
    styleAt: prima.stileAl || 0, stileExtraAl: 0,
    get roleHit() { return max(p => p.sub.bonusColpire); },
    get secondWind() { return parti().some(p => p.cl.secondWind); },
    get surge() { return parti().some(p => p.cl.surge); },
    attacks: L => max(p => Math.max(p.cl.attacchi(p.lv, St), p.sub.attacchi ? p.sub.attacchi(p.lv) : 0), 1, L),
    reUses: L => max(p => p.cl.recuperi && p.cl.recuperi(p.lv), 0, L),
    surges: L => max(p => p.cl.impetuose && p.cl.impetuose(p.lv), 0, L),
    indom: L => max(p => p.cl.indomito && p.cl.indomito(p.lv), 0, L),
    get indName() { return prima1(p => p.cl.nomeIndomito) || ""; },
    critMin: L => parti(St, L).reduce((m, p) => Math.min(m, (p.sub.critMin || p.cl.critMin || (() => 20))(p.lv)), 20),
    athlete: L => parti(St, L).some(p => p.sub.atleta && p.sub.atleta(p.lv)),
    ready: L => parti(St, L).some(p => p.cl.prontezza && p.cl.prontezza(p.lv)),
    caBonus: L => max(p => p.cl.bonusCa && p.cl.bonusCa(p.lv), 0, L),
    saveBonus: (L, M) => max(p => p.cl.bonusTs && p.cl.bonusTs(p.lv, M), 0, L),
    /* tiri salvezza in più dati da una classe salendo, metà competenza alle prove senza competenza (factotum),
       CA senza armatura (barbaro, monaco…), danni in più a un colpo (attacco furtivo…) */
    tsExtra: L => [...new Set(parti(St, L).flatMap(p => p.cl.tsExtra ? p.cl.tsExtra(p.lv) : []))],
    factotum: L => parti(St, L).some(p => p.cl.factotum && p.cl.factotum(p.lv)),
    caSenza: L => prima1(p => { const v = p.sub.caSenzaArmatura || p.cl.caSenzaArmatura; return typeof v === "function" ? v(p.lv) : v; }, L),
    /* arti marziali: il dado (e la caratteristica) del colpo senz'armi, per chi ce l'ha */
    senzArmi: L => prima1(p => p.cl.colpoSenzArmi && p.cl.colpoSenzArmi(p.lv), L),
    extraDanni: (L, X, S) => parti(S || St, L).flatMap(p => [p.cl, p.sub].flatMap(da => da.extraDanni ? da.extraDanni(p.lv, X, S || St, opz()) : [])),
    /* le armi che dà la sottoclasse (la lama psichica, gli artigli della Forma bestiale): stanno tra gli attacchi da sole */
    armiProprie: (L, S) => parti(S || St, L).flatMap(p => p.sub.armi ? p.sub.armi(p.lv, S || St) : []),
    /* un numero in più ai danni di un incantesimo d'attacco, dato da un privilegio (la Deflagrazione agonizzante del warlock) */
    bonusIncantesimo: (nome, X, S) => parti(S || St).flatMap(p => [p.cl, p.sub].map(da => da.bonusIncantesimo ? da.bonusIncantesimo(nome, X, S || St, p.lv, opz()) : 0)).reduce((a, b) => a + b, 0),
    /* ciò che una sottoclasse aggiunge ai numeri della scheda: resistenze che non se ne vanno, un tanto a tutte le prove di una
       caratteristica ({ car: 2 }), l'iniziativa */
    resistenze: (L, S) => [...new Set(parti(S || St, L).flatMap(p => p.sub.resiste ? p.sub.resiste(p.lv, S || St) : []))],
    bonusProve: (L, M) => parti(St, L).reduce((t, p) => { Object.entries(p.sub.bonusProve ? p.sub.bonusProve(p.lv, M) : {}).forEach(([k, n]) => { t[k] = (t[k] || 0) + n; }); return t; }, {}),
    bonusIni: (L, P, M) => parti(St, L).reduce((n, p) => n + (p.sub.bonusIni ? p.sub.bonusIni(p.lv, P, M) : 0), 0),
    magiaDa: L => parti(St, L).some(p => { const da = chiLancia(p); return !!da && !!(da.incantesimiClasse || da.trucchettiClasse); }),
    get punizione() { return parti().some(p => p.cl.punizione && p.lv >= 2); },

    /* risorse: gli slot (sommati se multiclasse), le risorse di ogni classe e della sua sottoclasse al loro livello,
       e quelle scritte nel personaggio (i tratti di razza con usi contati, dal livello che indicano) */
    risorse(L, X, S) {
      S = S || St; const pp = parti(S, L), liv = L != null ? L : S.level;
      const slot = slotMulticlasse(pp).map((n, i) => ({ k: "slot" + (i + 1), nome: `Slot di ${i + 1}° livello`, testo: `${C.punizione ? "Incantesimi e Punizione divina" : "Incantesimi"} · riposo lungo`, max: n, riposo: "lungo" }));
      const altre = pp.flatMap(p => [...(p.cl.risorse ? p.cl.risorse(p.lv, X, S, opz()) : []).filter(r => p.cl.incantatore === "patto" || !/^slot\d$/.test(r.k)),
        ...(p.sub.risorse ? p.sub.risorse(p.lv, X, S, opz()) : [])]);
      return [...slot, ...altre, ...(P.risorse || []).filter(r => (r.dal || 1) <= liv)];
    },
    /* le riserve (punti ki, imposizione delle mani, dadi del balsamo…): una per ogni classe o sottoclasse che ne ha.
       X, i numeri della scheda, serve a quelle che non dipendono solo dal livello (l'interdizione dell'abiuratore),
       S a quelle che dipendono da una scelta (i PF del compagno del ranger) */
    riserve: (L, X, S) => parti(S || St, L).flatMap(p => [p.cl, p.sub].map(da => da.riserva && da.riserva(p.lv, X, S || St, opz()))).filter(Boolean),
    riserva: L => C.riserve(L)[0] || null,
    /* le chiavi di ciò che torna con un riposo ("breve" o "lungo"); il lungo ricarica anche quello che torna con il breve */
    tornaCon: (riposo, L, X, S) => [...C.risorse(L, X, S), ...C.riserve(L, X, S)].filter(r => r.riposo === "breve" || (riposo === "lungo" && r.riposo === "lungo")).map(r => r.k),
    atkNota: L => prima1(p => p.cl.atkNota && p.cl.atkNota(p.lv), L) || "",

    /* incantesimi: una sezione per ogni classe che li lancia.
         lista   quelli tra cui scegliere (l'elenco della classe, senza quelli già sempre pronti)
         scelti  quelli che ha sulla scheda, anche se presi da un altro elenco (fuori: true) o scritti a mano (mio: true)
         fissi   quelli sempre pronti, che non contano
         regola  da dove vanno presi, se non basta l'elenco (le due scuole del Cavaliere Mistico e del Mistificatore Arcano) */
    magie(L, X, S) {
      S = S || St;
      return parti(S, L).filter(p => { const da = chiLancia(p); return da && (da.incantesimiClasse || da.trucchettiClasse); }).map(p => {
        const da = chiLancia(p), preparati = !!da.quantiPreparati, tipo = preparati ? "preparati" : "conosciuti", car = da.carMagia || "sag";
        /* la sottoclasse può allargare l'elenco (il patrono del warlock), dare incantesimi sempre pronti (il circolo del druido)
           o incantesimi e trucchetti in più da scegliere (il Collegio della Sapienza, il Circolo della Terra) */
        const sotto = vociDi(S).find(v => v.classe === p.id).sottoclasse, inPiu = p.sub.incantesimiInPiu ? p.sub.incantesimiInPiu(p.lv) : 0;
        const fissi = [...(da.incantesimiSottoclasse ? da.incantesimiSottoclasse(sotto, p.lv) : []), ...[p.cl, p.sub].flatMap(x => x.incantesimiPronti ? semprePronti(x.incantesimiPronti(p.lv, S, opz())) : [])];
        const eFisso = i => fissi.some(f => f.n === i.n);
        const dellaClasse = da.incantesimiClasse ? da.incantesimiClasse(opz(), sotto, p.lv) : [], dellaSotto = p.sub.elencoInPiu ? perNome(p.sub.elencoInPiu(p.lv, S)) : [];
        const lista = [...dellaClasse, ...dellaSotto.filter(i => !dellaClasse.some(c => c.n === i.n))].filter(i => !eFisso(i));
        const scelti = (chiave, tra) => ((S[chiave]) || []).filter(n => !fissi.some(f => f.n === n)).map(n => trovaInc(S, n, tra));
        const chiave = chiaveInc(p.id, tipo), tr = trucchettiDelle(p, S), presi = scelti(chiave, lista);
        return {
          id: p.id, nome: p.cl.nome, testo: da.magiaTesto(p.lv, X), preparati,
          colpire: X.P + X.M[car], cd: 8 + X.P + X.M[car],
          chiave, limite: (preparati ? da.quantiPreparati(p.lv, X) : da.quantiConosciuti(p.lv)) + inPiu,
          max: da.maxLivelloIncantesimi(p.lv), lista, fissi, scelti: presi, regola: da.regola ? da.regola(p.lv, presi) : "",
          trucchetti: tr && { ...tr, lista: tr.lista.filter(i => !eFisso(i)), scelti: scelti(tr.chiave, tr.lista) },
        };
      });
    },

    /* passaggio di livello: le classi tra cui scegliere e cosa porta un livello in più in quella scelta */
    classiPerLivello: S => tutte(S).map(t => ({ id: t.id, nome: t.cl.nome, livello: livelli(S)[t.id] || 0 })),
    /* multiclasse: le classi nuove che si possono prendere (requisiti del manuale); i seguaci non lo fanno */
    classiNuove: S => P.png ? [] : classiPrendibili(S.scores, vociDi(S).map(v => v.classe), Object.keys(CLASSI).filter(id => !CLASSI[id].seguace)),
    /* i livelli per classe dopo essere saliti in `id`; null per chi ha una classe sola e resta in quella */
    livelliDopo(S, id) {
      const lv = livelli(S);
      return !S.livelli && id === base[0].classe ? null : { ...lv, [id]: (lv[id] || 0) + 1 };
    },
    /* sotto: la sottoclasse che si sta scegliendo in questo passaggio (per vedere subito cosa porta) */
    passo(S, id, sotto) {
      const t = tutte(S).find(x => x.id === id) || (CLASSI[id] ? conSub({ classe: id, sottoclasse: sottoDi(id, S) }) : tutte(S)[0]), l = (livelli(S)[t.id] || 0) + 1;
      const daScegliere = !!t.cl.sottoclasseAl && l === t.cl.sottoclasseAl && !fissa(t.id) && !sceltaSub(t.id, S);
      const sub = daScegliere ? (sotto && (t.cl.sottoclassi || {})[sotto]) || {} : t.sub;
      const domanda = daScegliere ? [domandaSub(t.cl)] : [];
      return {
        id: t.id, nome: t.cl.nome, livello: l, dado: t.cl.dadoVita, pfMedia: t.cl.pfMedia,
        /* PF massimi in più a ogni livello: dalla razza (scritti nel personaggio) e dalla sottoclasse (Discendenza draconica) */
        pfExtra: (P.pfPerLivello || 0) + (sub.pfPerLivello || 0),
        asi: t.cl.asi.includes(l), stile: (t.cl.stileAl && l === t.cl.stileAl) || (sub.stileExtraAl && l === sub.stileExtraAl),
        novita: [...t.cl.novita(l, opz()), ...(sub.novita ? sub.novita(l, opz()) : [])],
        scelte: [...domanda, ...(t.cl.scelte ? t.cl.scelte(l, S, opz()) : []), ...(sub.scelte ? sub.scelte(l, S, opz()) : [])].filter(c => !c.dopo),
      };
    },
    /* tutto quello che si è scelto finora e ciò che manca, da rivedere e correggere (regole/percorso.js) */
    percorso: S => righe(parti(S || St).map(p => ({ ...p, sottoclasse: sottoDi(p.id, S || St), domanda: domandaSub(p.cl) })), S || St, opz()),
    /* cosa porta una sottoclasse, livello per livello: ora = quello che si avrebbe già (o a quel livello di classe), il resto arriva dopo */
    cosaPorta(S, id, chiave, lv = livelli(S)[id] || 0) {
      const sub = ((CLASSI[id] || {}).sottoclassi || {})[chiave];
      if (!sub || !sub.novita) return [];
      return Array.from({ length: 20 }, (_, i) => i + 1).flatMap(l => sub.novita(l, opz()).map(([nome, testo]) => ({ livello: l, nome, testo, ora: l <= lv })));
    },
    /* i PF massimi che le sottoclassi danno in tutto (un tanto a livello: la Discendenza draconica) */
    pfSottoclassi: S => parti(S).reduce((n, p) => n + (p.sub.pfPerLivello || 0) * p.lv, 0),
    /* compatibilità con il passaggio di livello a classe singola */
    featuresAt: L => { const t = tutte()[0]; return [...t.cl.novita(L, opz()), ...(t.sub.novita ? t.sub.novita(L, opz()) : [])]; },
    scelte: (L, S) => { const t = tutte()[0]; return [...(t.cl.scelte ? t.cl.scelte(L, S, opz()) : []), ...(t.sub.scelte ? t.sub.scelte(L, S, opz()) : [])]; },
    /* dadi vita: "5d10 + 1d8" per i multiclasse */
    dadiVita: S => parti(S).map(p => `${p.lv}d${p.cl.dadoVita}`).join(" + "),

    /* privilegi mostrati nella scheda, divisi per provenienza: [{ titolo, voci: [[nome, testo]] }], senza gruppi vuoti */
    gruppiPrivilegi(L, X, S) {
      S = S || St;
      return [
        ...parti(S, L).flatMap(p => [{ titolo: p.sub.nome, voci: p.sub.privilegi ? p.sub.privilegi(p.lv, X, S, opz()) : [] }, { titolo: p.cl.nome, voci: p.cl.privilegi(p.lv, X, S, opz()) }]),
        { titolo: "Talenti", talenti: true, voci: talentiPresi(S).map(({ a, t }) => t ? [t.nome, t.testo] : [`Dal livello ${a.level}`, a.feat]) },
        { titolo: "Razza e background", voci: P.privilegi || [] },
        { titolo: "Aggiunti a mano", voci: S.privilegi || [] },
      ].filter(g => g.voci.length);
    },
    /* gli stessi in un elenco di fila; i talenti si riconoscono dal nome */
    feats: (L, X, S) => C.gruppiPrivilegi(L, X, S).flatMap(g => g.talenti ? g.voci.map(([n, t]) => [`Talento: ${n}`, t]) : g.voci),
    opzioni: opz,
  };
  return C;
}
