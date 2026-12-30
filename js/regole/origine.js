/* «Da dove viene»: per ogni cosa della scheda chi la dà, da che livello, in quale manuale; e la spiegazione di una classe, di un
   archetipo, della razza, del background. Funzioni pure, provate da test/origine.test.js; le pagine stanno in js/cose/origine.js.

   Quello che non si sa non si inventa: allora il livello, il manuale o tutta la riga restano vuoti. */
import { ABL } from "./abilita.js";
import { chiaveVoce } from "./aMano.js";
import { BACKGROUND, RAZZE } from "./creazione.js";
import { elencoNomi } from "./gruppo.js";
import { inBreveClasse, requisitiClasse, saUsare } from "./multiclasse.js";
import { effettiSu } from "./modifiche.js";
import { STILI } from "./stili.js";
import { requisiti, talento } from "./talenti.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha", manuale = f => f === "Tasha" ? TASHA : f === "PHB" ? PHB : f || "";
const nudo = t => chiaveVoce(String(t || "").replace(/\s*\([^)]*\)/g, "").replace(/^[^:]+: /, "")).trim();
const minuscolo = t => String(t || "").toLowerCase();
/** «8° livello», con la sua preposizione: al 3°, all'8°, all'11°; dal 3°, dall'8°. */
const vocale = l => l === 8 || l === 11;
const al = l => vocale(l) ? `all'${l}°` : `al ${l}°`, dal = l => vocale(l) ? `dall'${l}°` : `dal ${l}°`, Dal = l => vocale(l) ? `Dall'${l}°` : `Dal ${l}°`;
const conArticolo = nome => `${/^(s[^aeiou]|z)/i.test(nome) ? "lo" : "il"} ${minuscolo(nome)}`;

/* le razze e i background del Manuale del Giocatore che la creazione guidata non ha: qui bastano per riconoscerli e spiegarli */
const ALTRE_RAZZE = [
  { nome: "Elfo dei boschi", testo: "+2 Destrezza, +1 Saggezza. Veloce e silenzioso: tra foglie, pioggia o nebbia si nasconde anche quando gli altri non potrebbero.", vel: 10.5, kv: [["Lingue", "Comune ed Elfico"]] },
  { nome: "Elfo oscuro", testo: "+2 Destrezza, +1 Carisma. Vede lontano nel buio e porta con sé un po' di magia, ma la luce del sole lo disturba.", vel: 9, kv: [["Lingue", "Comune ed Elfico"]] },
  { nome: "Nano delle montagne", testo: "+2 Costituzione, +2 Forza. Robusto come tutti i nani, e a suo agio nelle armature leggere e medie.", vel: 7.5, kv: [["Lingue", "Comune e Nanico"]] },
  { nome: "Halfling tozzo", testo: "+2 Destrezza, +1 Costituzione. Fortunato come tutti gli halfling, e duro da avvelenare.", vel: 7.5, kv: [["Lingue", "Comune e Halfling"]] },
  { nome: "Gnomo delle foreste", testo: "+2 Intelligenza, +1 Destrezza. Piccole illusioni e due parole con gli animali più piccoli.", vel: 7.5, kv: [["Lingue", "Comune e Gnomesco"]] },
];
const ALTRI_BACKGROUND = [
  ["Ciarlatano", "Una vita di inganni e identità false.", ["Inganno", "Rapidità di mano"], "trucchi per il camuffamento, arnesi da falsario", ""], ["Criminale", "Un passato fuori dalla legge, e qualcuno che ancora ne fa parte.", ["Furtività", "Inganno"], "un tipo di gioco, arnesi da scasso", ""],
  ["Intrattenitore", "Palcoscenici, taverne e un pubblico da conquistare.", ["Acrobazia", "Intrattenere"], "trucchi per il camuffamento, uno strumento musicale", ""], ["Eroe popolare", "Gente semplice che un giorno ha difeso i suoi, e che i suoi non dimenticano.", ["Addestrare animali", "Sopravvivenza"], "arnesi da un tipo di artigiano, veicoli di terra", ""],
  ["Artigiano di gilda", "Un mestiere, una bottega e una gilda alle spalle.", ["Intuizione", "Persuasione"], "arnesi da un tipo di artigiano", "una a scelta"], ["Eremita", "Anni lontano da tutti, e una scoperta fatta nel silenzio.", ["Medicina", "Religione"], "borsa da erborista", "una a scelta"],
  ["Nobile", "Un titolo, una famiglia, e la strada aperta tra chi conta.", ["Storia", "Persuasione"], "un tipo di gioco", "una a scelta"], ["Forestiero", "Cresciuto lontano dalle città, tra terre che gli altri non sanno attraversare.", ["Atletica", "Sopravvivenza"], "uno strumento musicale", "una a scelta"],
  ["Sapiente", "Anni passati sui libri: quello che non si sa, si sa dove cercarlo.", ["Arcano", "Storia"], "", "due a scelta"], ["Marinaio", "Il mare, una nave e un equipaggio.", ["Atletica", "Percezione"], "strumenti da navigatore, veicoli d'acqua", ""],
  ["Soldato", "Un esercito, un grado, e chi ancora lo riconosce.", ["Atletica", "Intimidire"], "un tipo di gioco, veicoli di terra", ""], ["Monello", "Cresciuto per strada, dove si impara in fretta.", ["Furtività", "Rapidità di mano"], "trucchi per il camuffamento, arnesi da scasso", ""],
].map(([nome, testo, abilita, strumenti, lingue]) => ({ nome, testo, abilita, kv: [["Strumenti", strumenti], ["Lingue", lingue]].filter(x => x[1]) }));

/* un'etichetta della scheda, senza guardare a maschile e femminile: «Umana» è «Umano» */
const neutro = t => minuscolo(t).trim().replace(/[ao]\b/g, "o");
const daEtichette = (C, elenco) => { for (const t of C.tags || []) { const x = elenco.find(x => !x.altra && !x.altro && neutro(x.nome) === neutro(t)); if (x) return { ...x, nome: t }; } return null; };
const razzaDi = C => daEtichette(C, [...RAZZE, ...ALTRE_RAZZE]), backgroundDi = C => daEtichette(C, [...BACKGROUND, ...ALTRI_BACKGROUND]);

/* ---------- classi e archetipi ---------- */
const chiaveSub = p => `${p.id}.${p.sottoclasse}`;
const lancia = p => [p.cl, (p.sub || {}).lancia].find(da => da && da.magia && Array.from({ length: 20 }, (_, i) => i + 1).some(l => da.magia(l)));
const primoLivello = f => { for (let l = 1; l <= 20; l++) if (f(l)) return l; return 0; };
/* i privilegi che la scheda chiama in un altro modo rispetto all'elenco dei livelli (o che lì stanno insieme a un altro) */
const ALTROVE = { druido: { "druidico": 1, "corpo senza tempo": 18 }, mago: { "libro degli incantesimi": 1 }, monaco: { "raffica di colpi": 2, "difesa paziente": 2, "passo del vento": 2 },
  paladino: { "punizione divina": 2, "voto di inimicizia": 3, "abiura nemico": 3 }, "seguace-guerriero": { "attaccante": 1, "difensore": 1, "recuperare energie": 2, "critico migliorato": 3 } };
const ARCANUM = { 6: 11, 7: 13, 8: 15, 9: 17 };
/* da che livello la classe (o la sua sottoclasse) dà quel privilegio; 0 se non si sa */
function livelloDi(C, p, da, nome) {
  const k = nudo(nome), arcanum = /^Arcanum mistico di (\d)°/.exec(nome); if (arcanum) return ARCANUM[arcanum[1]];
  if (/^Competenze in più$/.test(nome)) return 1;
  if ((ALTROVE[p.id] || {})[k]) return ALTROVE[p.id][k];
  if (/^Incantesimi da /.test(nome)) { const m = lancia(p); return m ? primoLivello(l => m.magia(l)) : 0; }
  return primoLivello(l => (da.novita ? da.novita(l, C.opzioni()) : []).some(v => nudo(v[0]) === k));
}
/* nell'elenco dei livelli le aggiunte del Calderone di Tasha lo dicono nel nome */
const diTasha = (C, da, l, nome) => /\(Tasha\)/.test(nome) || (da.novita ? da.novita(l, C.opzioni()) : []).some(([n]) => /\(Tasha\)/.test(n) && nudo(n) === nudo(nome));
/* i livelli di una classe senza le righe che contano solo slot e incantesimi: quelle stanno nella pagina Incantesimi */
const SOLO_CONTO = /^(un|uno|una|due)\b.*(in più|nel libro)$|^slot\b/i;
function livelliDi(C, p, da, lv) {
  const out = Array.from({ length: 20 }, (_, i) => i + 1).flatMap(l => {
    const v = (da.novita ? da.novita(l, C.opzioni()) : []).filter(([n]) => da !== p.cl || !SOLO_CONTO.test(n)), ha = n => v.some(x => nudo(x[0]) === nudo(n));
    if (da === p.cl && p.cl.stileAl === l && !ha("Stile di combattimento")) v.push(["Stile di combattimento", ""]);
    if (da === p.cl && p.cl.sottoclasseAl === l && !ha(p.cl.nomeSottoclasse)) v.push([p.cl.nomeSottoclasse, ""]);
    return v.map(([nome, testo]) => ({ livello: l, nome, testo, ora: l <= lv }));
  });
  return out;
}
const rigaSub = (C, S, p) => C.percorso(S).find(r => r.classe === p.id && r.def.tipo === "sottoclasse") || null;

function diClasse(C, S, p, i, parti) {
  const nome = p.cl.nome, magia = lancia(p), dopo = i > 0, sa = saUsare(p.id, dopo), quale = p.sub && p.sub.nome;
  const base = { id: p.id, nome, livelli: livelliDi(C, p, p.cl, p.lv), riga: null };
  if (p.cl.seguace) return { ...base, che: `Seguace · ${p.lv}° livello`, fonte: TASHA, testo: "Un compagno che viaggia con il gruppo. Sale di livello con una classe tutta sua, più semplice di quelle dei personaggi.",
    note: [["Dado vita", `d${p.cl.dadoVita}`], ["Tiri salvezza", elencoNomi(p.cl.ts.map(k => ABL[k]))], ...(quale ? [["Ruolo marziale", quale]] : [])] };
  return { ...base, che: `Classe · ${p.lv}° livello`, fonte: PHB, testo: inBreveClasse(p.id), note: [
    ["Si sceglie", dopo ? `salendo di livello, dopo ${conArticolo(parti[0].cl.nome)}` : "creando il personaggio"], ["Dado vita", `d${p.cl.dadoVita}`],
    ["Tiri salvezza", dopo ? "restano quelli della prima classe" : elencoNomi(p.cl.ts.map(k => ABL[k]))],
    ...(sa.length ? [["Competenze", sa.join(", ")]] : []),
    ...(p.cl.nomeSottoclasse ? [[p.cl.nomeSottoclasse, quale ? `${quale}, ${dal(p.cl.sottoclasseAl)} livello` : `si sceglie ${al(p.cl.sottoclasseAl)} livello`]] : []),
    ...(magia ? [["Incantesimi", `con ${ABL[magia.carMagia]}, ${dal(primoLivello(l => magia.magia(l)))} livello`]] : []),
    ["Aumento dei punteggi", `ai livelli ${elencoNomi(p.cl.asi.map(l => `${l}°`))}`], ["Come seconda classe", `chiede ${requisitiClasse(p.id)}`]] };
}
function diSottoclasse(C, S, p) {
  const s = p.sub, seguace = p.cl.seguace, scritta = !(p.cl.sottoclassi || {})[p.sottoclasse];
  return { id: chiaveSub(p), nome: s.nome, che: `${p.cl.nomeSottoclasse || "Ruolo marziale"} · ${p.cl.nome}`, fonte: scritta ? "" : manuale(s.fonte) || (seguace ? TASHA : PHB),
    testo: scritta ? "Scritta a mano: i suoi privilegi li aggiungi tu." : s.testo || RUOLI[p.sottoclasse] || "",
    note: [["Si sceglie", `${al(p.cl.sottoclasseAl || 1)} livello da ${minuscolo(p.cl.nome)}`]], livelli: livelliDi(C, p, s, p.lv), riga: rigaSub(C, S, p) };
}
const RUOLI = { attaccante: "Il compagno che pensa a colpire: i suoi attacchi vanno a segno più spesso.", difensore: "Il compagno che protegge: disturba chi attacca gli altri." };

/* ---------- gli altri gruppi della pagina «Privilegi» ---------- */
const senzaBackground = v => v.replace(" (background)", ""), righeKv = x => ((x && x.kv) || []).map(([k, v]) => [k, senzaBackground(v)]);
const metri = n => `${String(n).replace(".", ",")} m`;
function diRazza(C) {
  const r = razzaDi(C);
  return { id: "razza", nome: r ? r.nome : "Razza", che: r ? "Razza" : "", fonte: r ? PHB : "", testo: r ? r.testo : "Il popolo da cui viene il personaggio: dà un aumento ai punteggi, la velocità, le lingue e qualche tratto.",
    note: [["Si sceglie", "creando il personaggio"], ...(r ? [["Velocità", metri(r.vel)], ...righeKv(r).filter(([k]) => k === "Lingue")] : [])], livelli: [], riga: null };
}
function diBackground(C) {
  const b = backgroundDi(C);
  return { id: "background", nome: b ? b.nome : "Background", che: b ? "Background" : "", fonte: b ? PHB : "", testo: b ? b.testo : "Che cosa faceva il personaggio prima dell'avventura: dà due abilità, qualche lingua o strumento e un privilegio.",
    note: [["Si sceglie", "creando il personaggio"], ...(b ? [["Abilità", elencoNomi(b.abilita)], ...righeKv(b)] : [])], livelli: [], riga: null };
}
function diStile(C, parti) {
  const chi = parti.flatMap(p => [[p.cl.nome, p.cl.stileAl], [p.sub.nome, p.sub.stileExtraAl]]).filter(x => x[1]);
  return { id: "stile", nome: "Stile di combattimento", che: "", fonte: "", testo: "Il modo di combattere in cui ci si specializza. Lo stesso stile non si prende due volte, nemmeno quando si può sceglierne un altro.",
    note: chi.map(([n, l]) => [n, `${al(l)} livello`]), livelli: [], riga: null };
}
function diTalenti(C, parti) {
  return { id: "talento", nome: "Talenti", che: "", fonte: "", testo: "Qualcosa di speciale che si impara al posto di un aumento dei punteggi, se il master usa i talenti.",
    note: parti.map(p => [p.cl.nome, `ai livelli ${elencoNomi(p.cl.asi.map(l => `${l}°`))}`]), livelli: [], riga: null };
}

/** A che gruppo porta un'etichetta in cima alla scheda («Umano», «Nobile», «Vendetta»): il suo nome-chiave, "" se non si riconosce. */
export function origineTag(C, S, tag) {
  const e = x => x && x.nome === tag, fine = n => neutro(n) === neutro(tag) || neutro(n).endsWith(` ${neutro(tag)}`);
  if (e(razzaDi(C))) return "razza"; if (e(backgroundDi(C))) return "background";
  for (const p of C.partiDi(S)) { if (p.sub.nome && fine(p.sub.nome)) return chiaveSub(p); if (fine(p.cl.nome)) return p.id; }
  return "";
}

/** La spiegazione di un gruppo della pagina «Privilegi», dal suo nome-chiave (regole/privilegi.js):
      { id, nome, che: che genere di cosa è, testo, note: [[nome, quale]], fonte: il manuale,
        livelli: [{ livello, nome, testo, ora: ce l'ha già }], riga: la scelta da cui si cambia (regole/percorso.js), se c'è }
    null se il personaggio non ce l'ha. */
export function origineGruppo(C, S, id) {
  const parti = C.partiDi(S), scritto = (nome, testo) => ({ id, nome, che: "", testo, note: [], fonte: "", livelli: [], riga: null });
  if (id === "razza") return diRazza(C);
  if (id === "background") return diBackground(C);
  if (id === "stile") return diStile(C, parti);
  if (id === "talento") return diTalenti(C, parti);
  if (id === "altro") return scritto("Altro", "Quello che non viene dalla classe, dalla razza o dal background: i doni e le ricompense dell'avventura, per esempio.");
  if (id.startsWith("t:")) return scritto(id.slice(2), "Un titolo scritto a mano, con sotto i privilegi che gli appartengono.");
  const i = parti.findIndex(p => p.id === id || (p.sub.nome && chiaveSub(p) === id)); if (i < 0) return null;
  return parti[i].id === id ? diClasse(C, S, parti[i], i, parti) : diSottoclasse(C, S, parti[i]);
}

/* ---------- le cose della scheda ---------- */
const parteDi = (C, S, gruppo) => { const p = C.partiDi(S).find(p => p.id === gruppo.split(".")[0]); return p && { p, da: gruppo.includes(".") ? p.sub : p.cl }; };
const daLivello = (p, l) => l ? `${Dal(l)} livello da ${minuscolo(p.cl.nome)}` : "";

/** Da dove viene un privilegio. g: il suo gruppo, v: la voce, come le dà C.gruppiPrivilegi. { gruppo, nome, sotto, fonte } */
export function origineVoce(C, S, g, [n, , info]) {
  const suo = { gruppo: g.id, nome: g.titolo, sotto: "", fonte: "" }, vero = info.n0 || n;
  if (info.da === "mano") return { ...suo, sotto: "Scritto a mano" };
  if (info.da === "stile") {
    const r = C.percorso(S).find(r => r.def.tipo === "stile" && r.indice === info.i), s = STILI.find(x => x.nome === vero);
    return { ...suo, gruppo: "stile", nome: "Stile di combattimento", sotto: r && !r.mano ? `Scelto ${al(r.livello)} livello da ${minuscolo(r.nomeClasse)}` : "Aggiunto a mano", fonte: s ? manuale(s.fonte) : "" };
  }
  if (info.da === "talento") {
    const a = (S.asi || [])[info.i] || {}, t = talento(a.feat), chiede = t ? requisiti(t) : "";
    return { ...suo, gruppo: "talento", nome: "Talenti", sotto: [a.mano || !a.level ? "Aggiunto a mano" : `Preso ${al(a.level)} livello`, chiede && `chiede ${chiede}`].filter(Boolean).join(" · "), fonte: t ? manuale(t.fonte) : "" };
  }
  const d0 = info.d0 || g.id, x = parteDi(C, S, d0);
  if (info.da === "scelta") return { ...suo, gruppo: d0, nome: x ? x.p.cl.nome : g.titolo, sotto: "In più, aggiunto a mano" };
  if (!x) { const o = origineGruppo(C, S, d0) || {}; return { ...suo, gruppo: d0, nome: o.nome || g.titolo, sotto: o.che || "", fonte: o.fonte || "" }; }
  const l = livelloDi(C, x.p, x.da, vero), o = origineGruppo(C, S, d0);
  /* un'opzione scelta dentro la classe o l'archetipo (la Preda del cacciatore, una supplica): conta quando si è scelta */
  const r = l ? null : C.percorso(S).find(r => r.classe === x.p.id && !r.mano && nudo(r.etichetta) === nudo(vero));
  if (r) return { gruppo: d0, nome: o ? o.nome : g.titolo, sotto: `Scelto ${al(r.livello)} livello da ${minuscolo(x.p.cl.nome)}`, fonte: o ? o.fonte : "" };
  return { gruppo: d0, nome: o ? o.nome : g.titolo, sotto: l ? daLivello(x.p, l) : "", fonte: !l ? "" : diTasha(C, x.da, l, vero) ? TASHA : o ? o.fonte : "" };
}

/** Da dove viene una risorsa (una di C.contate). { gruppo?, nome, sotto } o null */
export function origineRisorsa(C, S, X, r) {
  if (r.mia) return { nome: "Scritta a mano", sotto: "" };
  const parti = C.partiDi(S), di = (gruppo, nome, l, p) => ({ gruppo, nome, sotto: daLivello(p, l) });
  if (r.k === "dv") return { nome: "I tuoi livelli", sotto: parti.length > 1 ? `Uno per ogni livello: ${parti.map(p => `d${p.cl.dadoVita} da ${minuscolo(p.cl.nome)}`).join(", ")}` : `Uno per ogni livello: d${parti[0].cl.dadoVita}` };
  if (r.ogg) return { nome: r.nome, sotto: "Un oggetto dello zaino" };
  const guerriero = { re: "secondWind", ai: "surge", ind: "indomito" }[r.k];
  if (guerriero) { const p = parti.find(p => p.cl[guerriero]); return p ? di(p.id, p.cl.nome, livelloDi(C, p, p.cl, { re: "Recuperare energie", ai: "Azione impetuosa", ind: p.cl.nomeIndomito || "Indomito" }[r.k]), p) : null; }
  for (const p of parti) for (const da of [p.sub, p.cl]) {
    const sue = l => [...(da.risorse ? da.risorse(l, X, S, C.opzioni()) : []), ...[da.riserva && da.riserva(l, X, S, C.opzioni())].filter(Boolean)];
    if (sue(p.lv).some(x => x.k === r.k)) return di(da === p.sub ? chiaveSub(p) : p.id, da.nome, primoLivello(l => (da === p.cl || l >= (p.cl.sottoclasseAl || 1)) && sue(l).some(x => x.k === r.k && x.max !== 0)), p);
  }
  const z = razzaDi(C); return { gruppo: "razza", nome: z ? z.nome : "Razza", sotto: "Un tratto della razza" };
}

/** Da dove viene un incantesimo. i: com'è in C.magie (o tra gli altri: di un oggetto, di un dono); m: la sua sezione, null se non è di una classe. */
export function origineIncantesimo(C, S, i, m) {
  if (!m) return i.ogg ? { nome: i.di || "Un oggetto", sotto: "Un oggetto dello zaino" } : { nome: "Aggiunto a mano", sotto: "Un dono, un talento, un oggetto: non viene da una classe" };
  const p = C.partiDi(S).find(p => p.id === m.id); if (!p) return null;
  if (m.fissi.some(f => f.n === i.n)) {
    /* sempre pronto: di suo lo dà la classe a tutti, o la sottoclasse */
    const pronti = p.cl.incantesimiPronti ? p.cl.incantesimiPronti(p.lv, S, C.opzioni()) : [], classe = (Array.isArray(pronti) ? pronti : []).some(x => (x.n || x) === i.n || (Array.isArray(x) && x[0] === i.n));
    return classe || !p.sub.nome ? { gruppo: p.id, nome: p.cl.nome, sotto: "Sempre pronto" } : { gruppo: chiaveSub(p), nome: p.sub.nome, sotto: "Sempre pronto" };
  }
  const trucco = !i.liv, come = trucco ? "Un trucchetto scelto" : m.preparati ? "Preparato" : "Imparato";
  return { gruppo: p.id, nome: p.cl.nome, sotto: i.fuori ? `${come} fuori dall'elenco della classe` : `${come} tra quelli della classe` };
}

const ARMATURE = /armatur|scud/, STRUMENTI = /strument|arnesi/;
/** Chi dà quella riga di «Competenze»: [[chi, che cosa]]. Vuoto se è una nota del personaggio (l'aspetto, la fazione). */
export function origineKv(C, S, titolo) {
  const t = minuscolo(titolo), r = razzaDi(C), b = backgroundDi(C), quale = /armatur/.test(t) ? x => ARMATURE.test(x) : /^armi/.test(t) ? x => !ARMATURE.test(x) && !STRUMENTI.test(x) : /strument/.test(t) ? x => STRUMENTI.test(x) : null;
  const classi = quale ? C.partiDi(S).flatMap((p, i) => p.cl.seguace ? [] : [[p.cl.nome, saUsare(p.id, i > 0).filter(quale).join(", ")]]).filter(x => x[1]) : [];
  const altri = [r, b].filter(Boolean).flatMap(x => righeKv(x).filter(([k]) => minuscolo(k) === t).map(([, v]) => [x.nome, v]));
  return [...classi, ...altri];
}

/** Da dove viene la competenza in un'abilità, da leggere dopo «Competenza»: «dal background Nobile». Vuoto se non si sa. */
export function origineAbilita(C, S, nome) {
  const asi = (S.asi || []).find(a => (a.abilita || []).includes(nome)), t = asi && talento(asi.feat); if (t) return `dal talento ${t.nome}`;
  const r = C.percorso(S).find(r => r.def.tipo === "abilita" && [].concat(r.valore ?? []).includes(nome)); if (r) return `scelta ${al(r.livello)} livello da ${minuscolo(r.nomeClasse)}`;
  for (const p of C.partiDi(S)) for (const da of [p.cl, p.sub]) if (da.abilita && da.abilita(p.lv, S).includes(nome)) return `da ${da.nome}`;
  if (!C.skills.includes(nome)) return "";
  const b = backgroundDi(C), z = razzaDi(C);
  return b && (b.abilita || []).includes(nome) ? `dal background ${b.nome}` : z && (z.abilita || []).includes(nome) ? `dalla razza, ${z.nome}` : "";
}

/** Le resistenze che si hanno adesso, e chi le dà: [[tipo, chi]]. */
export function origineResistenze(C, S, X) {
  const uguale = (a, b) => minuscolo(a) === minuscolo(b), eff = effettiSu(S).eff.filter(e => e.cosa === "res");
  return X.res.map(r => {
    const e = eff.find(e => uguale(e.testo, r)), z = razzaDi(C), p = C.partiDi(S).find(p => p.sub.resiste && p.sub.resiste(p.lv, S).some(x => uguale(x, r)));
    return [r, e ? e.nome || "Un effetto in corso" : p ? p.sub.nome : z && (z.res || []).some(x => uguale(x, r)) ? z.nome : "Scritta sulla scheda"];
  });
}
