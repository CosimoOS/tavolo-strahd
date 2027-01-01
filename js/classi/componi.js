/* Unisce un personaggio (chi è: nome, punteggi, equipaggiamento, storia) con la sua classe, o le sue classi
   se è un multiclasse (Petrus: Ranger 5 / Druido 1), e restituisce le "regole" che la scheda usa.
   Un personaggio nuovo è solo una riga di dati, non codice nuovo.

   Livelli: S.level è il livello totale; S.livelli = { ranger: 5, druido: 1 } quelli di ogni classe
   (per chi ha una sola classe può mancare: vale tutto per la prima).
   opzioni() dà le regole del tavolo, per ora { tasha: true/false } (opzioni del Calderone di Tasha). */
import { talento } from "../regole/talenti.js";
import { slotArtefice, slotMezzo, slotTerzo } from "./comune.js";
import { abilitaInPiu, armatureInPiu, classiPrendibili, competenzeInPiu } from "../regole/multiclasse.js";
import { elencoNomi } from "../regole/gruppo.js";
import { identita } from "../regole/identita.js";
import { conChi } from "../disegno/ritratti.js";
import { ELENCO, semprePronti, perNome, trucchettiDi } from "./incantesimi.js";
import { righe } from "../regole/percorso.js";
import { ABL } from "../regole/abilita.js";
import { STILI, STYLES, stileAdatto } from "../regole/stili.js";
import { conCorrezione, manoDi, privilegiConMano, chiaveVoce } from "../regole/aMano.js";
import { alLoroPosto, razzaOBackground, riconosci } from "../regole/privilegi.js";
import { altriIncantesimi } from "../regole/magieScelte.js";
import { definizione, risorseOggetti } from "../regole/oggetti.js";

/* slot di un incantatore "pieno" per livello da incantatore (serve anche per sommare i multiclasse) */
const PIENO = [[], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
export const slotPieno = l => PIENO[Math.max(0, Math.min(20, l))];

/** Chi sa lanciare gli incantesimi: la classe, o la sottoclasse quando la classe da sola non ne lancia (Cavaliere Mistico,
    Mistificatore Arcano: le loro voci stanno in `lancia`, scritte come quelle di una classe). null se a quel livello nessuna delle due. */
const chiLancia = p => p.cl.magia(p.lv) ? p.cl : p.sub && p.sub.lancia && p.sub.lancia.magia(p.lv) ? p.sub.lancia : null;

/* la voce «Incantesimi» del manuale, con i numeri di chi gioca, per le classi che non la raccontano già da sole (chierico, warlock) */
const LANCIA_COME = { bardo: "bardo", druido: "druido", mago: "mago", paladino: "paladino", ranger: "ranger", stregone: "stregone", guerriero: "mago", ladro: "mago" };
const RITUALI = { bardo: "Quelli con «rituale» che conosci li lanci anche come rituali.", druido: "Quelli con «rituale» li lanci come rituali se li hai preparati.", mago: "Quelli con «rituale» li lanci come rituali anche senza prepararli, se sono nel libro." };
function diMagia(p, X) {
  const da = chiLancia(p), nome = LANCIA_COME[p.id]; if (!da || !nome) return [];
  const car = da.carMagia, b = X.P + X.M[car], n = da.quantiPreparati ? da.quantiPreparati(p.lv, X) : da.quantiConosciuti(p.lv);
  const quanti = !da.quantiPreparati ? `Ne conosci ${n}: non si preparano, sono sempre pronti.` : `Ogni giorno, dopo un riposo lungo, ne prepari ${n} ${p.id === "mago" ? "tra quelli del tuo libro" : `tra tutti quelli da ${nome}`}.`;
  return [[`Incantesimi da ${nome}`, [`Li lanci con ${ABL[car]}: CD ${8 + b}, ${b >= 0 ? "+" : ""}${b} per colpire.`, quanti, RITUALI[p.id]].filter(Boolean).join(" ")]];
}

/** Livello da incantatore per gli slot: le classi "piene" contano intere, le "mezze" (paladino, ranger) metà e chi lancia per un
    terzo un terzo, per difetto. Con una sola classe che lancia incantesimi si usa la sua tabella; con più di una, quella del multiclasse. */
const TABELLE = { pieno: [slotPieno, 1], mezzo: [slotMezzo, 2], terzo: [slotTerzo, 3], artefice: [slotArtefice, 2, Math.ceil] };
export function slotMulticlasse(parti) {
  const lancia = parti.filter(p => p.lv > 0).map(p => [p.lv, TABELLE[(chiLancia(p) || {}).incantatore]]).filter(([, t]) => t);
  if (lancia.length === 1) { const [lv, [tabella]] = lancia[0]; return tabella(lv); }
  return slotPieno(lancia.reduce((n, [lv, [, parte, conta = Math.floor]]) => n + conta(lv / parte), 0));
}

/* la sottoclasse con quel nome-chiave; se non è tra quelle scritte è un nome messo a mano: solo il nome */
const subDi = (cl, k) => (cl.sottoclassi || {})[k] || (k ? { nome: k } : {});

/* la domanda «quale sottoclasse?»: quelle scritte per la classe, più un'altra di cui si scrive solo il nome */
const domandaSub = cl => ({ id: "sottoclasse", tipo: "sottoclasse", titolo: cl.nomeSottoclasse || "Sottoclasse",
  opzioni: [...Object.entries(cl.sottoclassi || {}).map(([k, s]) => ({ id: k, nome: s.nome, testo: s.testo || "" })),
    { id: "altra", nome: "Un'altra", testo: "Scrivi il suo nome: i privilegi li aggiungi tu a mano dalla scheda." }] });

/* le correzioni ai dati vecchi di un personaggio si fanno una volta per scheda: ciò che poi si toglie o si cambia a mano resta così */
const unaVolta = correggi => S => { if (S.corretta) return false; const cambiata = correggi(S); S.corretta = true; return cambiata; };

export function componi(P, CLASSI, opzioni = () => ({ tasha: false })) {
  const base = P.classi || [{ classe: P.classe, sottoclasse: P.sottoclasse }];
  const opz = () => opzioni() || {};
  /* un seguace tiene il dado vita e i tiri salvezza della creatura da cui è partito (regole/seguace.js) */
  if (P.dadoVita && CLASSI[base[0].classe].seguace) CLASSI = { ...CLASSI, [base[0].classe]: { ...CLASSI[base[0].classe], dadoVita: P.dadoVita, pfMedia: P.dadoVita / 2 + 1, ts: P.tiriSalvezza || CLASSI[base[0].classe].ts } };
  let St = P.def;                                          // ultimo stato visto (lo aggiorna calcola)
  const livelli = S => (S && S.livelli) || { [base[0].classe]: (S || St).level };
  /* la sottoclasse di una classe: quella scelta sulla scheda (S.sottoclassi), se no quella scritta nel personaggio.
     Una classe che non la fa scegliere (sottoclasseAl mancante) e ne ha una sola scritta usa quella.
     Una classe può leggerla anche da dove la salvava una versione vecchia dell'app (sottoclasseDa).
     Un nome scritto a mano resta un nome, senza privilegi. */
  const fissa = id => (base.find(v => v.classe === id) || {}).sottoclasse;
  const sceltaSub = (id, S) => ((S && S.sottoclassi) || {})[id] || (CLASSI[id].sottoclasseDa ? CLASSI[id].sottoclasseDa(S) : undefined);
  const sottoDi = (id, S) => { const cl = CLASSI[id], scritte = Object.keys(cl.sottoclassi || {}); return sceltaSub(id, S) || fissa(id) || (!cl.sottoclasseAl && scritte.length === 1 ? scritte[0] : undefined); };
  /* le classi del personaggio: quelle di partenza più quelle prese salendo di livello (stanno in S.livelli). Una classe di partenza
     cambiata a mano con un'altra non ha più livelli: non conta più */
  const vociDi = (S = St) => {
    const lv = (S && S.livelli) || null, sue = base.map(v => v.classe).filter(id => !lv || lv[id] > 0);
    const altre = Object.keys(lv || {}).filter(id => lv[id] > 0 && CLASSI[id] && !base.some(v => v.classe === id));
    return [...sue, ...altre].map(id => ({ classe: id, sottoclasse: sottoDi(id, S) }));
  };
  /* le classi con il loro livello; L (se dato) vale per chi ha una sola classe, come nei calcoli "a quel livello" */
  const parti = (S = St, L = null) => { const voci = vociDi(S); return voci.map(v => {
    const cl = CLASSI[v.classe];
    return { id: v.classe, cl, sub: subDi(cl, v.sottoclasse), lv: L != null && voci.length === 1 ? L : (livelli(S)[v.classe] || 0) };
  }).filter(p => p.lv > 0); };
  const conSub = v => ({ id: v.classe, cl: CLASSI[v.classe], sub: subDi(CLASSI[v.classe], v.sottoclasse) });
  const tutte = (S = St) => vociDi(S).map(conSub);
  /* la prima classe: dà il dado vita, i tiri salvezza e i primi aumenti dei punteggi */
  const primaCl = () => (parti()[0] || { cl: CLASSI[base[0].classe] }).cl;
  /* i dadi vita per tipo, [[10, 7], [6, 2]]: guerriero e paladino hanno lo stesso dado e fanno una riserva sola, come dice il manuale */
  const dadiUguali = (S = St, L = null) => { const m = new Map(); parti(S, L).forEach(p => m.set(p.cl.dadoVita, (m.get(p.cl.dadoVita) || 0) + p.lv)); return m.size ? [...m] : [[primaCl().dadoVita, L || 0]]; };
  /* il livello della classe che ha una certa cosa (l'1d10 di Recuperare energie aggiunge i livelli da guerriero, non tutti) */
  const livelloDi = (cosa, L = null) => parti(St, L).filter(p => p.cl[cosa]).reduce((m, p) => Math.max(m, p.lv), 0);
  /* quanti usi ha una risorsa: quelli della classe, o quelli scritti a mano; nessuno se è stata nascosta */
  const usiDi = (k, n) => { const c = manoDi(St, "ris", k); return !c ? n : c.via ? 0 : c.max ?? n; };
  /* ciò che dà una classe presa dopo la prima (regole/multiclasse.js): le competenze che ancora non si hanno, e un'abilità da alcune */
  const prime = (S, id) => { const v = vociDi(S).map(x => x.classe), i = v.indexOf(id); return i < 0 ? v : v.slice(0, i); };
  const competenzeDopo = (S, id) => { const p = prime(S, id), v = p.length ? competenzeInPiu(p, id) : [], t = elencoNomi(v); return t ? [["Competenze in più", `${t[0].toUpperCase()}${t.slice(1)}. I tiri salvezza restano quelli della prima classe.`]] : []; };
  const abilitaDopo = (S, id) => prime(S, id).length && abilitaInPiu(id) ? [{ id: "abilita-multiclasse", tipo: "abilita", titolo: `Un'abilità da ${CLASSI[id].nome.toLowerCase()}`, quante: abilitaInPiu(id), tra: CLASSI[id].creazione.abilita.tra }] : [];
  const elenco = (S, re) => ((S && S.scelte) || []).filter(x => re.test(x.id)).flatMap(x => [].concat(x.valore));
  const max = (f, d = 0, L = null) => parti(St, L).reduce((m, p) => Math.max(m, f(p) || 0), d);
  const prima1 = (f, L = null) => { for (const p of parti(St, L)) { const v = f(p); if (v) return v; } return null; };
  const chiaveInc = (id, tipo) => id === "paladino" && tipo === "preparati" ? "preparati" : id === "ranger" && tipo === "conosciuti" ? "conosciuti" : `${tipo}_${id}`;

  /* un incantesimo dal suo nome: prima quelli scritti a mano sulla scheda, poi l'elenco della classe, poi tutti gli altri */
  const trovaInc = (S, n, tra) => {
    const mio = (S.incantesimiMiei || []).find(i => !i.extra && i.n === n); if (mio) return { ...mio, t: mio.t || "", mio: true };
    const suo = tra.find(i => i.n === n); if (suo) return suo;
    const altro = ELENCO.find(i => i.n === n); return altro ? { ...altro, fuori: true } : { n, liv: 1, t: "", fuori: true };
  };
  /* i trucchetti di una classe; paladino e ranger li hanno solo con uno stile di Tasha (Guerriero benedetto, Guerriero druidico) */
  const DA_STILE = { paladino: ["Guerriero benedetto", "chierico"], ranger: ["Guerriero druidico", "druido"] };
  const conAltri = (lista, classe) => classe ? [...lista, ...trucchettiDi(classe, opz()).filter(t => !lista.some(x => x.n === t.n))] : lista;
  const trucchettiDelle = (p, S) => {
    const chiave = `trucchetti_${p.id}`, da = chiLancia(p);
    if (da.trucchettiClasse) return { chiave, limite: da.quantiTrucchetti(p.lv) + (p.sub.trucchettiInPiu ? p.sub.trucchettiInPiu(p.lv) : 0), lista: conAltri(da.trucchettiClasse(opz()), p.sub.trucchettiDalla) };
    const [stile, di] = DA_STILE[p.id] || [];
    return stile && (S.styles || []).includes(stile) ? { chiave, limite: 2, lista: trucchettiDi(di, opz()) } : null;
  };

  const C = {
    /* chi è */
    /* nome, tratti, competenze e abilità: vale ciò che è salvato sulla scheda (Modifica scheda), se no quello di partenza */
    id: P.id, get name() { return identita(P, St).name; }, get stemma() { return conChi(identita(P, St).stemma, P.id); }, femminile: !!P.femminile, get tags() { return identita(P, St).tags; }, get kv() { return identita(P, St).kv; }, magic: P.magic || /^$/,
    def: P.def,
    /* le abilità con competenza: quelle scritte sulla scheda (le sceglie chi crea il personaggio, si cambiano da Modifica) e quelle
       date da una scelta di livello, dalla classe o dalla sottoclasse, che ci sono finché c'è ciò che le dà */
    abilitaScritte: (S = St) => identita(P, S).skills,
    abilitaDate: (S = St) => [...new Set([...elenco(S, /^abilita/), ...parti(S).flatMap(p => [p.cl, p.sub].flatMap(da => da.abilita ? da.abilita(p.lv, S) : []))])],
    get skills() { return [...new Set([...C.abilitaScritte(), ...C.abilitaDate()])]; },
    /* maestria: abilità in cui la competenza vale doppio (scelte salendo di livello, o messe a mano da Modifica) */
    maestrie: (S = St) => [...new Set([...(((S && S.chi) || {}).maestrie || []), ...elenco(S, /^(maestria|abilita-doppia)/), ...parti(S).flatMap(p => p.sub.maestrie ? p.sub.maestrie(p.lv) : [])])], correggi: P.correggi && unaVolta(P.correggi), png: !!P.png, insp: P.insp !== false,
    /* fin dove può salire da sola una scheda nata nell'app (js/regole/livelli.js: viaFino) */
    finoAl: P.finoAl || 0,
    get classeId() { return (parti()[0] || { id: base[0].classe }).id; }, /* la classe con cui è nato, se era una sola: per lei S.livelli può mancare */ classeDiPartenza: base.length === 1 ? base[0].classe : null, get multiclasse() { return vociDi().length > 1; },
    vediStato(S) { St = S; },
    get classe() { const p = parti(); return p.length > 1 ? p.map(x => `${x.cl.nome} ${x.lv}`).join(" · ") : primaCl().nome; },
    get sub() { return parti().filter(p => p.lv >= (p.cl.sottoclasseAl || 1)).map(p => p.sub.nome).filter(Boolean).join(" · "); },
    /* numeri */
    get hitDie() { return primaCl().dadoVita; }, get hpAvg() { return primaCl().pfMedia; }, get saves() { return primaCl().ts; }, get asi() { return primaCl().asi; },
    pfMediaDi: id => (CLASSI[id] || {}).pfMedia || 0, pfRazza: P.pfPerLivello || 0,
    get armature() { return [...new Set(parti().flatMap((p, i) => [...(i ? armatureInPiu(p.id) : p.cl.armature || []), ...(p.sub.armature || [])]))]; },
    get roleHit() { return max(p => p.sub.bonusColpire); },
    get secondWind() { return parti().some(p => p.cl.secondWind) && usiDi("re", 1) > 0; },
    get surge() { return parti().some(p => p.cl.surge) && usiDi("ai", 1) > 0; },
    /* quanto si somma al dado di Recuperare energie: i livelli della classe che lo dà */
    energie: L => livelloDi("secondWind", L),
    attacks: L => max(p => Math.max(p.cl.attacchi(p.lv, St), p.sub.attacchi ? p.sub.attacchi(p.lv) : 0), 1, L),
    reUses: L => usiDi("re", max(p => p.cl.recuperi && p.cl.recuperi(p.lv), 0, L)),
    surges: L => usiDi("ai", max(p => p.cl.impetuose && p.cl.impetuose(p.lv), 0, L)),
    indom: L => { const n = max(p => p.cl.indomito && p.cl.indomito(p.lv), 0, L); return n ? usiDi("ind", n) : 0; },
    get indName() { return prima1(p => p.cl.nomeIndomito) || ""; },
    critMin: L => parti(St, L).reduce((m, p) => Math.min(m, (p.sub.critMin || p.cl.critMin || (() => 20))(p.lv)), 20),
    /* il nome di chi dà un numero, da leggere accanto al suo pezzo: la classe o la sottoclasse («Campione», per il critico) */
    daChi(cosa, L) {
      const pp = parti(St, L), nomi = f => pp.filter(p => f(p.sub)).map(p => p.sub.nome).join(", ");
      if (cosa === "ruolo") return nomi(s => s.bonusColpire) || "Ruolo";
      if (cosa === "prove") return nomi(s => s.bonusProve || s.bonusIni) || "Dalla sottoclasse";
      const vale = cosa === "critico" ? (da, lv) => da.critMin ? 20 - da.critMin(lv) : 0 : (da, lv) => da.attacchi ? da.attacchi(lv, St) - 1 : 0;
      const v = pp.flatMap(p => [[p.cl.nome, vale(p.cl, p.lv)], [p.sub.nome, vale(p.sub, p.lv)]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0];
      return v ? v[0] : "Per tutti";
    },
    athlete: L => parti(St, L).some(p => p.sub.atleta && p.sub.atleta(p.lv)),
    ready: L => parti(St, L).some(p => p.cl.prontezza && p.cl.prontezza(p.lv)),
    caBonus: L => max(p => p.cl.bonusCa && p.cl.bonusCa(p.lv), 0, L),
    saveBonus: (L, M) => max(p => p.cl.bonusTs && p.cl.bonusTs(p.lv, M, St), 0, L),
    nomeBonusTs: () => prima1(p => p.cl.bonusTs && p.cl.nomeBonusTs) || "Aura di protezione",
    /* quanti oggetti in sintonia: tre, o di più per chi ha una classe che lo permette (artefice) */
    sintonie: S => parti(S || St).reduce((m, p) => Math.max(m, p.cl.sintonie ? p.cl.sintonie(p.lv) : 0), 3),
    /* le caratteristiche con cui si può usare quell'arma al posto della sua, e i danni in più che le danno classe e sottoclasse */
    carArma: (a, L, S) => { const magica = +a.magic > 0 || !!(definizione(S || St, a.n || "") || {}).raro; return parti(S || St, L).map(p => p.sub.carArma && p.sub.carArma(p.lv, a, magica, S || St)).filter(Boolean); },
    danniArma: (a, L, M, S) => parti(S || St, L).flatMap(p => p.sub.danniArma ? p.sub.danniArma(p.lv, a, M, S || St) : []),
    /* tiri salvezza in più dati da una classe salendo, metà competenza alle prove senza competenza (factotum),
       CA senza armatura (barbaro, monaco…), danni in più a un colpo (attacco furtivo…) */
    tsExtra: L => [...new Set(parti(St, L).flatMap(p => [p.cl, p.sub].flatMap(da => da.tsExtra ? da.tsExtra(p.lv) : [])))],
    factotum: L => parti(St, L).some(p => p.cl.factotum && p.cl.factotum(p.lv)),
    caSenza: L => { const sua = prima1(p => { const v = p.sub.caSenzaArmatura || p.cl.caSenzaArmatura; return typeof v === "function" ? v(p.lv) : v; }, L); return P.caSenza ? [...(sua ? [sua] : []), P.caSenza] : sua; },
    /* arti marziali: il dado (e la caratteristica) del colpo senz'armi, per chi ce l'ha */
    senzArmi: L => prima1(p => p.cl.colpoSenzArmi && p.cl.colpoSenzArmi(p.lv), L),
    extraDanni: (L, X, S) => parti(S || St, L).flatMap(p => [p.cl, p.sub].flatMap(da => da.extraDanni ? da.extraDanni(p.lv, X, S || St, opz()) : [])),
    /* le armi che dà la sottoclasse (la lama psichica, gli artigli della Forma bestiale): stanno tra gli attacchi da sole */
    armiProprie: (L, S) => parti(S || St, L).flatMap(p => p.sub.armi ? p.sub.armi(p.lv, S || St) : []),
    /* un numero in più ai danni di un incantesimo d'attacco, dato da un privilegio (la Deflagrazione agonizzante del warlock) */
    bonusIncantesimo: (nome, X, S) => parti(S || St).flatMap(p => [p.cl, p.sub].map(da => da.bonusIncantesimo ? da.bonusIncantesimo(nome, X, S || St, p.lv, opz()) : 0)).reduce((a, b) => a + b, 0),
    /* i metri di velocità che danno classi e sottoclassi: [{ nome, metri, senza: "pesante" | "armatura" }] (regole/base.js guarda che cosa si porta) */
    velocita: (L, S) => parti(S || St, L).flatMap(p => [p.cl, p.sub].map(da => da.velocita ? da.velocita(p.lv, S || St, opz()) : null)).filter(Boolean),
    /* ciò che una sottoclasse aggiunge ai numeri della scheda: resistenze che non se ne vanno, un tanto a tutte le prove di una
       caratteristica ({ car: 2 }), l'iniziativa */
    resistenze: (L, S) => [...new Set(parti(S || St, L).flatMap(p => p.sub.resiste ? p.sub.resiste(p.lv, S || St) : []))],
    bonusProve: (L, M) => parti(St, L).reduce((t, p) => { Object.entries(p.sub.bonusProve ? p.sub.bonusProve(p.lv, M) : {}).forEach(([k, n]) => { t[k] = (t[k] || 0) + n; }); return t; }, {}),
    bonusIni: (L, P, M) => parti(St, L).reduce((n, p) => n + (p.sub.bonusIni ? p.sub.bonusIni(p.lv, P, M) : 0), 0),
    /* un tanto a una sola abilità ({ Persuasione: 2 }): [[abilità, chi lo dà, quanto]]; e la CA in più con una certa armatura addosso */
    abilitaPiu: (L, M) => parti(St, L).flatMap(p => Object.entries(p.sub.abilitaPiu ? p.sub.abilitaPiu(p.lv, M) || {} : {}).map(([n, v]) => [n, p.sub.nome, v])),
    caInPiu: L => parti(St, L).map(p => p.sub.caInPiu && p.sub.caInPiu(p.lv)).filter(Boolean),
    magiaDa: L => parti(St, L).some(p => { const da = chiLancia(p); return !!da && !!(da.incantesimiClasse || da.trucchettiClasse); }),
    get punizione() { return parti().some(p => p.cl.punizione && p.lv >= 2); },

    /* risorse: gli slot (sommati se multiclasse), le risorse di ogni classe e della sua sottoclasse al loro livello,
       e quelle scritte nel personaggio (i tratti di razza con usi contati, dal livello che indicano) */
    risorse(L, X, S) {
      S = S || St; const pp = parti(S, L), liv = L != null ? L : S.level;
      const slot = slotMulticlasse(pp).map((n, i) => ({ k: "slot" + (i + 1), nome: `Slot di ${i + 1}° livello`, testo: `${C.punizione ? "Incantesimi e Punizione divina" : "Incantesimi"} · riposo lungo`, max: n, riposo: "lungo" }));
      const altre = pp.flatMap(p => [...(p.cl.risorse ? p.cl.risorse(p.lv, X, S, opz()) : []).filter(r => p.cl.incantatore === "patto" || !/^slot\d$/.test(r.k)),
        ...(p.sub.risorse ? p.sub.risorse(p.lv, X, S, opz()) : [])]);
      /* le correzioni scritte a mano; gli slot di un livello che la classe non dà ci sono se qualcuno li ha scritti */
      const corr = (S.mano || {}).ris || {}, slotInPiu = Object.keys(corr).filter(k => /^slot[1-9]$/.test(k) && corr[k].max > 0 && !slot.some(x => x.k === k))
        .map(k => ({ k, nome: `Slot di ${k.slice(4)}° livello`, testo: "Incantesimi · riposo lungo", max: 0, riposo: "lungo" }));
      return [...[...slot, ...slotInPiu].sort((a, b) => a.k < b.k ? -1 : 1), ...altre, ...(P.risorse || []).filter(r => (r.dal || 1) <= liv).map(r => r.max === "competenza" ? { ...r, max: X && X.P || 2 + Math.floor((liv - 1) / 4) } : r)].map(r => conCorrezione(r, corr)).filter(Boolean)
        .concat((S.risorseMie || []).map(r => ({ ...r, testo: r.testo || "", mia: true })));
    },
    /* le riserve (punti ki, imposizione delle mani, dadi del balsamo…): una per ogni classe o sottoclasse che ne ha.
       X, i numeri della scheda, serve a quelle che non dipendono solo dal livello (l'interdizione dell'abiuratore),
       S a quelle che dipendono da una scelta (i PF del compagno del ranger) */
    riserve: (L, X, S) => parti(S || St, L).flatMap(p => [p.cl, p.sub].map(da => da.riserva && da.riserva(p.lv, X, S || St, opz()))).filter(Boolean).map(r => conCorrezione(r, ((S || St).mano || {}).ris)).filter(Boolean),
    riserva: L => C.riserve(L)[0] || null,
    /* tutto ciò che ha usi da segnare, in un elenco solo e nell'ordine in cui si legge: prima quelle del guerriero, poi le risorse e le
       riserve di classi e razza, quelle scritte a mano, le cariche degli oggetti magici che si portano, e i dadi vita. Gli slot no: stanno
       con gli incantesimi.
         [{ k, nome, testo, max, riposo: "breve" | "lungo" | "", punti?: si conta a numeri, mia?, cambiata?, ogg?: da quale oggetto }] */
    contate(L, X, S) {
      S = S || St; L = L ?? S.level; const corr = (S.mano || {}).ris || {}, con = r => conCorrezione(r, corr);
      const energie = parti(S, L).some(p => p.cl.secondWind), scatto = parti(S, L).some(p => p.cl.surge), indomito = C.indom(L);
      const dadi = dadiUguali(S, L), piu = X && X.M ? X.M.cos : 0, dado = dadi.length > 1 ? "ogni dado" : `1d${dadi[0][0]}`;
      return [
        energie && con({ k: "re", nome: "Recuperare energie", testo: `Azione bonus: 1d10 + ${C.energie(L)} PF`, max: Math.max(1, C.reUses(L)), riposo: "breve" }),
        scatto && con({ k: "ai", nome: "Azione impetuosa", testo: "Un'azione in più nel turno", max: Math.max(1, C.surges(L)), riposo: "breve" }),
        ...C.risorse(L, X, S).filter(r => !/^slot\d$/.test(r.k)),
        ...C.riserve(L, X, S).map(r => ({ ...r, punti: true })),
        (indomito || (corr.ind && !corr.ind.via && max(p => p.cl.indomito && p.cl.indomito(p.lv), 0, L))) && con({ k: "ind", nome: C.indName || "Indomito", testo: "Ripeti un tiro salvezza fallito", max: indomito, riposo: "lungo" }),
        ...risorseOggetti(S).filter(r => !r.comune).map(con),
        con({ k: "dv", nome: `Dadi vita ${dadi.length > 1 ? C.dadiVita(S) : `d${dadi[0][0]}`}`, testo: `Durante un riposo breve: ${dado}${piu ? ` ${piu < 0 ? "−" : "+"} ${Math.abs(piu)}` : ""} PF ciascuno`, max: L, riposo: "lungo" }),
      ].filter(r => r && r.max > 0);
    },
    /* le chiavi di ciò che torna con un riposo ("breve" o "lungo"); il lungo ricarica anche quello che torna con il breve.
       I dadi vita no: ne torna la metà, li conta la scheda. Le cose degli oggetti nemmeno: all'alba ne torna un tot (regole/oggetti.js) */
    tornaCon: (riposo, L, X, S) => [...new Set([...C.risorse(L, X, S), ...C.contate(L, X, S), ...altriIncantesimi(S || St).filter(i => i.k)].filter(r => r.k !== "dv" && !r.ogg && (r.riposo === "breve" || (riposo === "lungo" && r.riposo === "lungo"))).map(r => r.k))],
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
        /* uno sempre pronto si può nascondere, o riscrivere a mano come gli altri */
        const fissi = [...(da.incantesimiSottoclasse ? da.incantesimiSottoclasse(sotto, p.lv) : []), ...[p.cl, p.sub].flatMap(x => x.incantesimiPronti ? semprePronti(x.incantesimiPronti(p.lv, S, opz())) : [])]
          .filter(i => !(manoDi(S, "inc", i.n) || {}).via).map(i => { const mio = (S.incantesimiMiei || []).find(x => !x.extra && x.n === i.n); return mio ? { ...i, ...mio, t: mio.t || "", mio: true } : i; });
        const eFisso = i => fissi.some(f => f.n === i.n);
        const dellaClasse = da.incantesimiClasse ? da.incantesimiClasse(opz(), sotto, p.lv) : [], dellaSotto = p.sub.elencoInPiu ? perNome(p.sub.elencoInPiu(p.lv, S)) : [];
        const lista = [...dellaClasse, ...dellaSotto.filter(i => !dellaClasse.some(c => c.n === i.n))].filter(i => !eFisso(i));
        const scelti = (chiave, tra) => ((S[chiave]) || []).filter(n => !fissi.some(f => f.n === n)).map(n => trovaInc(S, n, tra));
        const chiave = chiaveInc(p.id, tipo), tr = trucchettiDelle(p, S), presi = scelti(chiave, lista);
        /* la CD e il bonus per colpire, con i loro pezzi: quelli della classe più gli effetti scritti a mano */
        const pezziDi = (cosa, primi) => { const v = primi.filter(x => x[1]); return [...v, ...(X.pezzi ? X.pezzi(cosa, v.reduce((t, x) => t + x[1], 0)) : [])]; }, somma = v => v.reduce((t, x) => t + x[1], 0);
        const daCar = [[ABL[car], X.M[car]], ["Competenza", X.P]], pCd = pezziDi("cd", [["Base", 8], ...daCar]), pColpire = pezziDi("magia", daCar);
        return {
          id: p.id, nome: p.cl.nome, testo: da.magiaTesto(p.lv, X), preparati, mod: X.M[car],
          colpire: somma(pColpire), cd: somma(pCd), da: { cd: pCd, colpire: pColpire },
          chiave, limite: manoDi(S, "limiti", chiave) ?? (preparati ? da.quantiPreparati(p.lv, X) : da.quantiConosciuti(p.lv)) + inPiu,
          limiteDaSolo: (preparati ? da.quantiPreparati(p.lv, X) : da.quantiConosciuti(p.lv)) + inPiu,
          max: da.maxLivelloIncantesimi(p.lv), lista, fissi, scelti: presi, regola: da.regola ? da.regola(p.lv, presi) : "",
          trucchetti: tr && { ...tr, limite: manoDi(S, "limiti", tr.chiave) ?? tr.limite, limiteDaSolo: tr.limite, lista: tr.lista.filter(i => !eFisso(i)), scelti: scelti(tr.chiave, tr.lista) },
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
      const domanda = daScegliere ? [domandaSub(t.cl)] : [], seconda = l === 1 && S.level > 0;
      return {
        id: t.id, nome: t.cl.nome, livello: l, dado: t.cl.dadoVita, pfMedia: t.cl.pfMedia,
        /* PF massimi in più a ogni livello: dalla razza (scritti nel personaggio) e dalla sottoclasse (Discendenza draconica) */
        pfExtra: (P.pfPerLivello || 0) + (sub.pfPerLivello || 0),
        asi: t.cl.asi.includes(l), stile: (t.cl.stileAl && l === t.cl.stileAl) || (sub.stileExtraAl && l === sub.stileExtraAl),
        /* uno stile messo a mano prima di arrivare al livello che lo dà: la finestra lo trova già scelto */
        get stilePronto() { const r = C.percorso(S).find(x => x.mano && x.def.tipo === "stile" && stileAdatto(x.valore, t.id)); return r ? r.valore : null; },
        novita: [...(seconda ? competenzeDopo(S, t.id) : []), ...t.cl.novita(l, opz()), ...(sub.novita ? sub.novita(l, opz()) : [])],
        scelte: [...(seconda ? abilitaDopo(S, t.id) : []), ...domanda, ...(t.cl.scelte ? t.cl.scelte(l, S, opz()) : []), ...(sub.scelte ? sub.scelte(l, S, opz()) : [])].filter(c => !c.dopo),
      };
    },
    /* tutto quello che si è scelto finora e ciò che manca, da rivedere e correggere (regole/percorso.js) */
    percorso: S => righe(C.partiDi(S), S || St, opz()),
    /* le classi con il loro livello, la sottoclasse e la domanda che la sceglie */
    partiDi: S => parti(S || St).map(p => ({ ...p, sottoclasse: sottoDi(p.id, S || St), domanda: domandaSub(p.cl), inPiu: abilitaDopo(S || St, p.id) })),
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
    /* dadi vita: "5d10 + 1d8" per i multiclasse; quelli uguali si contano insieme (guerriero 7 e paladino 1: "8d10") */
    dadi: S => dadiUguali(S),
    dadiVita: S => dadiUguali(S).map(([d, n]) => `${n}d${d}`).join(" + "),

    /* privilegi mostrati nella scheda, divisi per ciò a cui appartengono: [{ id, titolo, voci: [[nome, testo, info]] }], senza gruppi vuoti.
       Ognuno si può riscrivere, spostare o nascondere (regole/aMano.js, regole/privilegi.js). info: { chiave, da, i?, n0, t0, d0, dove, cambiata? }
         da: "scheda" (classe, sottoclasse, razza: togliendolo si nasconde) · "stile", "talento", "scelta" (i: il posto nel loro elenco)
             · "mano" (scritto da chi gioca, in S.privilegi) · d0: il suo gruppo, dove: quello in cui sta adesso */
    gruppiPrivilegi(L, X, S) {
      S = S || St; const voci = (da, v, extra) => privilegiConMano(S, da, v, extra), asi = (S.asi || []).map((a, i) => ({ a, i })).filter(x => x.a.feat);
      const tratti = voci("razza", P.privilegi || [], (i, n) => ({ d0: razzaOBackground(n) }));
      const gruppi = [
        ...parti(S, L).flatMap(p => { const sub = `${p.id}.${sottoDi(p.id, S)}`; return [{ id: sub, titolo: p.sub.nome, voci: voci(sub, p.sub.privilegi ? p.sub.privilegi(p.lv, X, S, opz()) : []) },
          { id: p.id, titolo: p.cl.nome, voci: voci(p.id, [...competenzeDopo(S, p.id), ...diMagia(p, X), ...p.cl.privilegi(p.lv, X, S, opz())]) }]; }),
        { id: "stile", titolo: "Stile di combattimento",
          voci: voci("stile", (S.styles || []).map(n => [n, `${STYLES[n] || ""}${(STILI.find(s => s.nome === n) || {}).conta ? " Già nei numeri della scheda." : ""}`.trim()]), i => ({ da: "stile", i })) },
        { id: "talento", titolo: "Talenti", voci: voci("talento", asi.map(({ a }) => { const t = talento(a.feat); return t ? [t.nome, t.testo] : [a.feat, a.testo || ""]; }), k => ({ da: "talento", i: asi[k].i })) },
        { id: "razza", titolo: "Razza", voci: tratti },
        { id: "background", titolo: "Background", voci: [] },
      ];
      /* le opzioni di classe aggiunte a mano (una manovra in più, un secondo totem) che la classe non racconta già da sola: stanno con la loro classe */
      const dette = new Set(gruppi.flatMap(g => g.voci).map(v => chiaveVoce(v[0].replace(/^[^:]+: /, "")))), testi = gruppi.flatMap(g => g.voci).map(v => v[1]).join(" ");
      const scelte = C.percorso(S).filter(r => r.mano && r.def.opzioni).flatMap(r => [].concat(r.valore).map(id => ({ r, o: r.def.opzioni.find(o => o.id === id) }))).filter(({ o }) => o && !dette.has(chiaveVoce(o.nome)) && !testi.includes(o.nome));
      /* quelli scritti a mano: dove si è detto, o dove dice il nome per quelli scritti prima che si potesse dire */
      const miei = (S.privilegi || []).map(([n, t, d], i) => { const dove = d || (riconosci(C, S, n) || {}).gruppo || "altro"; return [n, t, { chiave: `mano/${i}`, da: "mano", i, n0: n, t0: t, d0: dove, dove }]; });
      return alLoroPosto(gruppi, [...voci("scelta", scelte.map(({ o }) => [o.nome, o.testo || ""]), k => ({ da: "scelta", i: scelte[k].r.indice, d0: scelte[k].r.classe || "altro" })), ...miei])
        .map(g => g.id === "stile" && g.voci.length > 1 ? { ...g, titolo: "Stili di combattimento" } : g);
    },
    /* gli stessi in un elenco di fila; talenti e stili si riconoscono dal nome */
    feats: (L, X, S) => C.gruppiPrivilegi(L, X, S).flatMap(g => g.voci.map(([n, t, { da }]) => [da === "talento" ? `Talento: ${n}` : da === "stile" ? `Stile di combattimento: ${n}` : n, t])),
    opzioni: opz,
  };
  return C;
}
