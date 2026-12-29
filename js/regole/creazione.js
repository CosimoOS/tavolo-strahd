/* Creare un personaggio: razze e background delle regole libere (SRD 5.1), i punteggi, e la scheda che ne nasce.
   Funzioni pure, provate da test/creazione.test.js. I testi sono riassunti brevi, da correggere a mano dalla scheda se serve.
   La scheda che nasce è fatta di soli dati (niente codice): il master la salva nel gruppo (js/regole/gruppo.js)
   e l'app la unisce alla sua classe come fa con quelle scritte nel codice. */
import { AB, SK, mod, aggiungiOggetto, quantita } from "./base.js";
import { voceArma } from "./armi.js";
import { espandi } from "./equipaggiamento.js";
import { caCalcolata, chiave, riconosci } from "./armature.js";

const SCURO = ["Sensi", "Scurovisione 18 m"];
/* bonus: ai punteggi · liberi: quanti +1 a scelta su altri punteggi · abilita: competenze fisse · abilitaLibere: quante a scelta
   vel: metri · res: resistenze ai danni · pfPerLivello: PF massimi in più a ogni livello
   kv: righe per "Competenze" · privilegi: tratti che si leggono tra i privilegi (scritti dando del tu, come quelli di classe)
   risorse: i tratti con usi contati, da segnare sulla scheda come le risorse di classe (dal: livello da cui valgono)
   varianti: una scelta in più (il drago del dragonide) */
export const RAZZE = [
  { id: "umano", nome: "Umano", bonus: { for: 1, des: 1, cos: 1, int: 1, sag: 1, car: 1 }, vel: 9,
    testo: "+1 a tutte le caratteristiche. Versatile, senza tratti particolari.",
    kv: [["Lingue", "Comune e una a scelta"]], privilegi: [] },
  { id: "nano-colline", nome: "Nano delle colline", bonus: { cos: 2, sag: 1 }, vel: 7.5, res: ["Veleno"], pfPerLivello: 1,
    testo: "+2 Costituzione, +1 Saggezza. Robusto: un punto ferita in più a ogni livello, resiste al veleno.",
    kv: [SCURO, ["Lingue", "Comune e Nanico"], ["Armi", "Asce, asce da battaglia, martelli leggeri e martelli da guerra"], ["Strumenti", "Uno da artigiano: fabbro, mescitore o costruttore"]],
    privilegi: [["Resilienza nanica", "Vantaggio ai tiri salvezza contro il veleno e resistenza ai danni da veleno."],
      ["Robustezza nanica", "Un punto ferita massimo in più a ogni livello (già contato)."],
      ["Esperto minatore", "Alle prove di Storia sull'origine di un'opera in pietra aggiungi il doppio del bonus di competenza."],
      ["Velocità", "L'armatura pesante non riduce la tua velocità."]] },
  { id: "elfo-alto", nome: "Elfo alto", bonus: { des: 2, int: 1 }, vel: 9, abilita: ["Percezione"],
    testo: "+2 Destrezza, +1 Intelligenza. Sensi acuti, un trucchetto da mago e armi elfiche.",
    kv: [SCURO, ["Lingue", "Comune, Elfico e una a scelta"], ["Armi", "Spade lunghe, spade corte, archi corti e archi lunghi"]],
    privilegi: [["Retaggio fatato", "Vantaggio ai tiri salvezza contro l'essere affascinato; la magia non può farti addormentare."],
      ["Trance", "Non dormi: quattro ore di meditazione ti valgono come otto di sonno."],
      ["Trucchetto", "Conosci un trucchetto da mago a scelta, lanciato con l'Intelligenza (scrivilo qui a mano)."]] },
  { id: "halfling-piedelesto", nome: "Halfling piedelesto", bonus: { des: 2, car: 1 }, vel: 7.5,
    testo: "+2 Destrezza, +1 Carisma. Piccolo, fortunato e difficile da notare.",
    kv: [["Taglia", "Piccola"], ["Lingue", "Comune e Halfling"]],
    privilegi: [["Fortunato", "Quando esce 1 sul d20 di un tiro per colpire, di una prova o di un tiro salvezza, ritiri il dado e tieni il nuovo risultato."],
      ["Coraggioso", "Vantaggio ai tiri salvezza contro l'essere spaventato."],
      ["Agilità halfling", "Puoi attraversare lo spazio di una creatura più grande di te."],
      ["Furtività innata", "Puoi provare a nasconderti anche solo dietro una creatura più grande di te."]] },
  { id: "dragonide", nome: "Dragonide", bonus: { for: 2, car: 1 }, vel: 9,
    testo: "+2 Forza, +1 Carisma. Un soffio e una resistenza che dipendono dal drago da cui discende.",
    kv: [["Lingue", "Comune e Draconico"]],
    risorse: [{ k: "soffio", nome: "Soffio", testo: "Azione: il soffio del tuo drago · riposo breve", max: 1, riposo: "breve" }],
    privilegi: [["Soffio", "Azione: chi è nell'area fa un tiro salvezza (CD 8 + Costituzione + competenza) o subisce 2d6 danni, la metà se riesce; 3d6 dal 6° livello, 4d6 dall'11°, 5d6 dal 16°. Una volta per riposo breve o lungo."]],
    varianti: [["nero", "Nero", "Acido", "linea di 9 m, Destrezza"], ["blu", "Blu", "Fulmine", "linea di 9 m, Destrezza"], ["ottone", "Ottone", "Fuoco", "linea di 9 m, Destrezza"],
      ["bronzo", "Bronzo", "Fulmine", "linea di 9 m, Destrezza"], ["rame", "Rame", "Acido", "linea di 9 m, Destrezza"], ["oro", "Oro", "Fuoco", "cono di 4,5 m, Destrezza"],
      ["verde", "Verde", "Veleno", "cono di 4,5 m, Costituzione"], ["rosso", "Rosso", "Fuoco", "cono di 4,5 m, Destrezza"], ["argento", "Argento", "Freddo", "cono di 4,5 m, Costituzione"],
      ["bianco", "Bianco", "Freddo", "cono di 4,5 m, Costituzione"]].map(([id, nome, tipo, area]) => ({ id, nome: `Drago ${nome.toLowerCase()}`, res: [tipo],
      privilegio: ["Discendenza draconica", `Drago ${nome.toLowerCase()}: il soffio fa danni da ${tipo.toLowerCase()} (${area}) e resisti a quei danni.`] })),
    titoloVarianti: "Da quale drago discende?" },
  { id: "gnomo-rocce", nome: "Gnomo delle rocce", bonus: { int: 2, cos: 1 }, vel: 7.5,
    testo: "+2 Intelligenza, +1 Costituzione. Piccolo, ingegnoso, difficile da ingannare con la magia.",
    kv: [SCURO, ["Taglia", "Piccola"], ["Lingue", "Comune e Gnomesco"], ["Strumenti", "Strumenti da inventore"]],
    privilegi: [["Astuzia gnomesca", "Vantaggio ai tiri salvezza su Intelligenza, Saggezza e Carisma contro la magia."],
      ["Conoscenze dell'artefice", "Alle prove di Storia su oggetti magici, alchemici o congegni tecnologici aggiungi il doppio del bonus di competenza."],
      ["Inventore", "Con un'ora e 10 mo di materiali costruisci un congegno meccanico Minuscolo: un accendifuoco, un carillon o un giocattolo a molla. Dura 24 ore; non più di tre alla volta."]] },
  { id: "mezzelfo", nome: "Mezzelfo", bonus: { car: 2 }, liberi: 2, abilitaLibere: 2, vel: 9,
    testo: "+2 Carisma e +1 a due caratteristiche a scelta. Due abilità in più, a scelta.",
    kv: [SCURO, ["Lingue", "Comune, Elfico e una a scelta"]],
    privilegi: [["Retaggio fatato", "Vantaggio ai tiri salvezza contro l'essere affascinato; la magia non può farti addormentare."]] },
  { id: "mezzorco", nome: "Mezzorco", bonus: { for: 2, cos: 1 }, vel: 9, abilita: ["Intimidire"],
    testo: "+2 Forza, +1 Costituzione. Duro a morire, colpisce più forte con i critici.",
    kv: [SCURO, ["Lingue", "Comune e Orchesco"]],
    risorse: [{ k: "implacabile", nome: "Resistenza implacabile", testo: "Resti a 1 PF invece di scendere a 0 · riposo lungo", max: 1, riposo: "lungo" }],
    privilegi: [["Resistenza implacabile", "Quando scendi a 0 PF senza morire sul colpo, resti invece a 1 PF. Una volta per riposo lungo."],
      ["Attacchi selvaggi", "Con un critico in mischia tiri un dado di danno dell'arma in più."]] },
  { id: "tiefling", nome: "Tiefling", bonus: { int: 1, car: 2 }, vel: 9, res: ["Fuoco"],
    testo: "+2 Carisma, +1 Intelligenza. Resiste al fuoco e porta in sé un po' di magia infernale.",
    kv: [SCURO, ["Lingue", "Comune e Infernale"]],
    risorse: [{ k: "intimorire", nome: "Intimorire infernale", testo: "Come incantesimo di 2° livello, con il Carisma · riposo lungo", max: 1, riposo: "lungo", dal: 3 },
      { k: "oscurita", nome: "Oscurità", testo: "Dall'eredità infernale, con il Carisma · riposo lungo", max: 1, riposo: "lungo", dal: 5 }],
    privilegi: [["Resistenza infernale", "Resistenza ai danni da fuoco."],
      ["Eredità infernale", "Conosci il trucchetto Taumaturgia. Dal 3° livello lanci Intimorire infernale (come di 2° livello) e dal 5° Oscurità, ognuno una volta per riposo lungo, con il Carisma."]] },
  { id: "altra", nome: "Un'altra", bonus: {}, vel: 9, altra: true,
    testo: "Scrivi tu il nome e i bonus: i tratti li aggiungi poi dalla scheda.", kv: [], privilegi: [] },
];

/* abilita: competenze fisse · abilitaLibere: quante a scelta (il background scritto a mano) · oggetti, monete: ciò che porta */
export const BACKGROUND = [
  { id: "accolito", nome: "Accolito", abilita: ["Intuizione", "Religione"],
    testo: "Cresciuto al servizio di un tempio. Intuizione e Religione, due lingue.",
    kv: [["Lingue", "due a scelta (background)"]],
    privilegi: [["Rifugio dei fedeli", "Nei templi della tua fede tu e i compagni trovate cure e ospitalità gratuite, e i fedeli ti mantengono con uno stile di vita modesto."]],
    oggetti: ["Simbolo sacro", "Libro di preghiere", "Bastoncini d'incenso ×5", "Paramenti", "Abiti comuni"], monete: { mo: 15 } },
  { id: "altro", nome: "Un altro", abilitaLibere: 2, altro: true,
    testo: "Scrivi tu il nome e scegli due abilità qualsiasi: il resto lo aggiungi dalla scheda.",
    kv: [["Lingue o strumenti", "due a scelta (background)"]], privilegi: [], oggetti: ["Abiti comuni"], monete: { mo: 15 } },
];

const NOMI_ABILITA = SK.map(s => s[0]);
/** La razza scelta: una dell'elenco per nome-chiave, oppure «un'altra» con nome, bonus e velocità scritti a mano. */
export function razzaDi(v) {
  if (v && typeof v === "object") { const base = RAZZE.find(r => r.id === (v.id || "altra")) || RAZZE.at(-1); return { ...base, ...v, nome: String(v.nome || "").trim() || (base.altra ? "Altra razza" : base.nome) }; }
  return RAZZE.find(r => r.id === v) || null;
}
/** Il background scelto: uno dell'elenco, oppure «un altro» con nome e abilità scritti a mano. */
export function backgroundDi(v) {
  if (v && typeof v === "object") { const base = BACKGROUND.find(b => b.id === (v.id || "altro")) || BACKGROUND.at(-1); return { ...base, ...v, nome: String(v.nome || "").trim() || (base.altro ? "Altro background" : base.nome) }; }
  return BACKGROUND.find(b => b.id === v) || null;
}

/* ---------- punteggi ---------- */
export const SERIE = [15, 14, 13, 12, 10, 8], PUNTI = 27;
const COSTO = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
/** Quanti dei 27 punti costano quei punteggi (da 8 a 15); null se uno è fuori dai limiti. */
export function costoPunti(p) {
  let t = 0;
  for (const k of AB) { const c = COSTO[p[k]]; if (c == null) return null; t += c; }
  return t;
}
/** I punteggi rispettano il metodo scelto? "serie": i sei numeri fissi · "punti": entro i 27 · "mano": da 3 a 18. */
export function punteggiValidi(metodo, p) {
  const v = AB.map(k => p[k]);
  if (v.some(n => !Number.isInteger(n))) return false;
  if (metodo === "serie") return [...v].sort((a, b) => b - a).join() === SERIE.join();
  if (metodo === "punti") { const c = costoPunti(p); return c != null && c <= PUNTI; }
  return v.every(n => n >= 3 && n <= 18);
}

const unici = v => [...new Set(v)];
/* dopo le due caratteristiche che contano per la classe, i numeri vanno prima a ciò che tiene in vita */
const ORDINE = ["cos", "des", "sag", "int", "car", "for"];
/** La serie fissa già distribuita: il 15 e il 14 alle caratteristiche che contano per la classe, il resto a scalare. */
export function serieIniziale(principali = []) {
  const ordine = unici([...principali.filter(k => AB.includes(k)), ...ORDINE]), p = {};
  AB.forEach(k => { p[k] = SERIE[ordine.indexOf(k)]; });
  return p;
}
/** Cambia un punteggio rispettando il metodo: con la serie fissa i due numeri si scambiano, con i 27 punti si resta nei limiti.
    Se il cambio non si può fare restituisce gli stessi punteggi di prima. */
export function conPunteggio(metodo, p, k, v) {
  if (!AB.includes(k) || !Number.isInteger(v) || p[k] === v) return p;
  if (metodo === "serie") {
    const altro = AB.find(x => p[x] === v);
    return altro ? { ...p, [k]: v, [altro]: p[k] } : p;
  }
  const n = { ...p, [k]: v };
  return punteggiValidi(metodo, n) ? n : p;
}
/** I punteggi da cui partire quando si cambia metodo: quelli di prima se valgono ancora, altrimenti quelli di partenza del metodo. */
export function conMetodo(metodo, p, principali = []) {
  if (p && punteggiValidi(metodo, p)) return p;
  if (metodo === "serie") return serieIniziale(principali);
  return Object.fromEntries(AB.map(k => [k, metodo === "punti" ? 8 : 10]));
}

/* ---------- abilità ---------- */
/** Le abilità che arrivano senza sceglierle tra quelle della classe: dal background e dalla razza. */
export function abilitaFisse(s) {
  const r = razzaDi(s.razza) || {}, b = backgroundDi(s.background) || {};
  return unici([...(b.abilita || []), ...(r.abilita || []), ...(r.abilitaLibere ? s.abilitaRazza || [] : [])]).filter(n => NOMI_ABILITA.includes(n));
}

/** Cosa manca o non torna prima di creare: un elenco di frasi, vuoto se è tutto a posto. */
export function problemi(s, CLASSI) {
  const out = [], cl = CLASSI[s.classe], r = razzaDi(s.razza), b = backgroundDi(s.background);
  if (!String(s.nome || "").trim()) out.push("Manca il nome.");
  if (!r) out.push("Scegli una razza.");
  if (r && r.varianti && !r.varianti.some(v => v.id === s.variante)) out.push(`Razza: ${(r.titoloVarianti || "manca una scelta").toLowerCase()}`);
  if (!cl || !cl.creazione) out.push("Scegli una classe.");
  if (!b) out.push("Scegli un background.");
  const p = s.punteggi || {};
  if (!AB.every(k => Number.isInteger(p[k]) && p[k] >= 3 && p[k] <= 18)) out.push("Punteggi: ogni caratteristica va da 3 a 18.");
  if (r && r.liberi) {
    const l = unici(s.liberi || []).filter(k => AB.includes(k) && !(k in r.bonus));
    if (l.length !== r.liberi) out.push(`Punteggi: scegli ${r.liberi} caratteristiche a cui dare +1.`);
  }
  if (r && r.abilitaLibere && unici(s.abilitaRazza || []).filter(n => NOMI_ABILITA.includes(n)).length !== r.abilitaLibere) out.push(`Abilità: la razza ne dà ${r.abilitaLibere} a scelta.`);
  if (b && b.abilitaLibere && unici(b.abilita || []).filter(n => NOMI_ABILITA.includes(n)).length !== b.abilitaLibere) out.push(`Abilità: il background ne dà ${b.abilitaLibere} a scelta.`);
  if (cl && cl.creazione) {
    const { quante, tra } = cl.creazione.abilita, scelte = unici(s.abilita || []), fisse = abilitaFisse(s);
    if (scelte.length !== quante || scelte.some(n => !tra.includes(n))) out.push(`Abilità: scegline ${quante} tra quelle della classe.`);
    const doppie = scelte.filter(n => fisse.includes(n));
    if (doppie.length) out.push(`Abilità: ${doppie.join(", ")} c'è già (background o razza): scegline un'altra.`);
  }
  return out;
}

/* ---------- la scheda ---------- */
/* righe con lo stesso titolo (le lingue della razza e del background) diventano una riga sola */
function unisciRighe(righe) {
  const out = [];
  righe.forEach(([a, b]) => { const r = out.find(x => x[0] === a); if (r) r[1] += `; ${b}`; else out.push([a, b]); });
  return out;
}

/** La scheda di un personaggio nuovo al 1° livello, dalle scelte fatte.
    s = { id, nome, stemma, femminile, razza, variante, liberi, abilitaRazza, classe, punteggi, background, abilita, equip, finoAl }
    finoAl: il livello a cui parte davvero. La scheda nasce al 1° e può salire da sola fin lì, scegliendo a ogni livello. */
export function creaPersonaggio(s, CLASSI) {
  const cl = CLASSI[s.classe], r = razzaDi(s.razza), b = backgroundDi(s.background);
  const variante = (r.varianti || []).find(v => v.id === s.variante) || null;
  const scores = {};
  AB.forEach(k => { scores[k] = (s.punteggi[k] || 10) + (r.bonus[k] || 0) + (r.liberi && (s.liberi || []).includes(k) && !(k in r.bonus) ? 1 : 0); });
  const pfPL = r.pfPerLivello || 0, maxhp = Math.max(1, cl.dadoVita + mod(scores.cos) + pfPL);
  /* equipaggiamento: gli attacchi dalle armi, lo zaino con armi, dotazione aperta e oggetti del background */
  const equip = s.equip || cl.creazione.equip;
  const weapons = (equip.armi || []).map(n => voceArma(n, "")).filter(Boolean).map((w, i) => ({ ...w, id: "w" + (i + 1) }));
  let inv = [];
  [...weapons.map(w => w.n), ...espandi(equip.oggetti), ...(b.oggetti || [])].forEach(o => { inv = aggiungiOggetto(inv, o); });
  const nelloZaino = new Set(inv.map(chiave));
  const indossati = unici((equip.indossa || []).map(chiave)).filter(k => nelloZaino.has(k) && riconosci(k));
  const scorta = inv.map(quantita).find(q => /frecc|quadrell|proiettil|aghi/i.test(q.nome));
  const skills = unici([...(s.abilita || []), ...abilitaFisse(s)]).filter(n => NOMI_ABILITA.includes(n));
  const vel = Number.isFinite(+r.vel) && +r.vel > 0 ? +r.vel : 9;
  return {
    id: s.id, name: String(s.nome).trim().slice(0, 30), classe: s.classe, stemma: s.stemma || "", femminile: !!s.femminile,
    tags: [r.nome, b.nome], skills,
    kv: unisciRighe([...cl.creazione.competenze, ...r.kv, ...(b.kv || [])]),
    privilegi: [...r.privilegi, ...(variante ? [variante.privilegio] : []), ...(b.privilegi || [])],
    ...(pfPL ? { pfPerLivello: pfPL } : {}),
    ...(+s.finoAl > 1 ? { finoAl: Math.min(20, Math.floor(+s.finoAl)) } : {}),
    ...(r.risorse ? { risorse: r.risorse.map(x => ({ ...x })) } : {}),
    def: {
      level: 1, maxhp, hp: maxhp, ca: caCalcolata({ indossati, des: mod(scores.des), stili: [] }).ca, speed: `${String(vel).replace(".", ",")} m`, scores,
      styles: [], asi: [], history: [], scelte: [], weapons, indossati,
      temp: 0, re: 0, ai: 0, dv: 0, ind: 0, insp: 0, ammo: weapons.some(w => w.ammo) ? (scorta ? scorta.n : 20) : 0, deathS: 0, deathF: 0, exh: 0, conds: [],
      coins: { mr: 0, ma: 0, me: 0, mo: 0, mp: 0, ...(b.monete || {}) }, res: unici([...(r.res || []), ...(variante ? variante.res : [])]), attuned: [], inv, notes: "",
      /* le scelte di classe del 1° livello (stile, sottoclasse, maestria…) si fanno alla prima apertura della scheda */
      daCompletare: true,
    },
  };
}
