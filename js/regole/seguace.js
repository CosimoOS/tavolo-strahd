/* Un seguace: un compagno che viaggia con il gruppo e che qualcuno muove, anche in combattimento (Calderone omnicomprensivo di Tasha).
   Parte da una creatura debole del bestiario libero, prende una di tre classi semplici e sale di livello con il gruppo.
   Funzioni pure, provate da test/seguace.test.js. Nasce fatto di soli dati, come ogni personaggio nato nell'app (regole/creazione.js).
   Con png: true l'iniziativa la tira l'app, e non tiene ispirazioni. */
import { AB, SK, mod } from "./base.js";
import { voceArma } from "./armi.js";
import { caCalcolata, chiave, riconosci } from "./armature.js";
import { TIPI_DANNO } from "./modifiche.js";

export const SEGUACI = ["seguace-guerriero", "seguace-esperto", "seguace-incantatore"];
const NOMI = SK.map(s => s[0]), GS = ["0", "1/8", "1/4", "1/2"], unici = v => [...new Set(v)];
const frase = (m, nome) => ((m.tratti || []).find(t => t.nome === nome) || {}).testo || "";
const maiuscolo = t => t ? t[0].toUpperCase() + t.slice(1) : "";

/** Le creature da cui un seguace può partire: fino a grado di sfida 1/2, una alla volta (niente sciami). Prima le persone. */
export const basi = mostri => mostri.filter(m => GS.includes(m.gs) && !/^Sciame/.test(m.nome)).sort((a, b) => (b.categoria === "persona") - (a.categoria === "persona") || a.nome.localeCompare(b.nome, "it"));
export const umano = m => /^Umanoide/.test(m.genere || "");
/** Parla almeno una lingua? Esperto e Incantatore lo chiedono. */
export function parla(m) { const t = frase(m, "Sensi e linguaggi"); return /Linguaggi:/.test(t) && !/non parla|non è in grado di parlar|non può parlare|non possono parlare|\bcapisc/i.test(t); }

/** Che cosa manca per farlo nascere; "" se niente. */
export function mancaSeguace({ base, classe, ruolo, ts }, CLASSI) {
  if (!base) return "Scegli da chi parte.";
  const cl = CLASSI[classe], n = cl && cl.nascita; if (!n) return "Scegli che cosa sa fare.";
  if (n.parla && !parla(base)) return `Per essere ${cl.nome.toLowerCase()} deve parlare almeno una lingua: ${base.nome.toLowerCase()} non ne parla.`;
  if (n.ruoli && !n.ruoli.includes(ruolo)) return "Scegli il suo ruolo.";
  return ts !== undefined && !n.ts.includes(ts) ? "Scegli il tiro salvezza." : "";
}
/** I valori di partenza di una creatura: punteggi, PF al 1° livello, il suo dado. */
export function partenza(m) { const d = /d(\d+)/.exec(m.dadiPf || ""); return { punteggi: { ...m.car }, pf: m.pf, dado: d ? +d[1] : 8 }; }
/** I PF a un livello: quelli della creatura più, per ogni livello dopo il primo, la media del suo dado e la Costituzione (almeno 1). */
export const pfAl = (livello, pf, dado, cos) => pf + (livello - 1) * Math.max(1, dado / 2 + 1 + mod(cos));
/** Le abilità che la creatura ha già: { competenze, maestrie } (competenza doppia, quando il numero lo dice). */
export function abilitaDi(m) {
  const v = [...String(m.abilita || "").matchAll(/([A-Za-zÀ-ú' ]+?)\s*\+(\d+)/g)].map(([, n, b]) => [n.trim(), +b]).filter(([n]) => NOMI.includes(n));
  return { competenze: v.map(x => x[0]), maestrie: v.filter(([n, b]) => b - mod(m.car[SK.find(s => s[0] === n)[1]]) >= 4).map(x => x[0]) };
}

/* un attacco della creatura come riga degli attacchi: «1d6+2 perforanti + 1d4 fuoco». Il modificatore non si scrive: lo conta la scheda */
function attacco(a, car) {
  const d = /^(\d+)(?:d(\d+))?([+-]\d+)?\s+([a-zà-ú]+)(.*)$/i.exec(a.danni || ""); if (!d) return null;
  const nota = d[5].replace(/^\s*\+\s*/, "più ").trim(), lontano = /\//.test(a.portata || ""), vera = voceArma(a.nome, "");
  if (vera) return nota ? { ...vera, note: [vera.note, nota].filter(Boolean).join(", ") } : vera;
  const bonus = +(d[3] || 0), va = k => mod(car[k]) === bonus || mod(car[k]) + 2 === a.colpire, ab = (lontano ? ["des", "for"] : ["for", "des"]).find(va) || (lontano ? "des" : mod(car.des) > mod(car.for) ? "des" : "for");
  const tipo = TIPI_ATT.find(t => t.slice(0, 5).toLowerCase() === d[4].slice(0, 5).toLowerCase()) || maiuscolo(d[4]);
  return { n: a.nome, t: tipo, note: [a.portata && a.portata !== "1,5 m" ? a.portata : "", nota].filter(Boolean).join(", "), ab, dice: [+d[1], +(d[2] || 1)], magic: 0, ...(lontano ? { ranged: true } : {}) };
}
const TIPI_ATT = ["Taglienti", "Perforanti", "Contundenti", "Acido", "Forza", "Freddo", "Fulmine", "Fuoco", "Necrotici", "Psichici", "Radiosi", "Tuono", "Veleno"];

/** La scheda di un seguace nuovo. s = { id, nome, stemma, femminile, base (la creatura), classe, ruolo, ts, abilita, livello, punteggi?, pf? } */
export function creaSeguace(s, CLASSI) {
  const m = s.base, cl = CLASSI[s.classe], n = cl.nascita, p = partenza(m), scores = Object.fromEntries(AB.map(k => [k, +(s.punteggi || p.punteggi)[k] || 10]));
  const livello = Math.max(1, Math.min(20, Math.floor(+s.livello) || 1)), des = mod(scores.des), maxhp = pfAl(livello, +s.pf || p.pf, p.dado, scores.cos);
  const colpi = (m.azioni || []).filter(a => a.colpire != null), weapons = colpi.map(a => attacco(a, m.car)).filter(Boolean).filter((w, i, v) => v.findIndex(x => x.n === w.n) === i).map((w, i) => ({ ...w, id: "w" + (i + 1) }));
  /* la difesa: un'armatura vera si indossa e si può togliere; una pelle dura resta un numero suo */
  const difese = frase(m, "Difese"), scritta = (/Armatura: ([^.]+)\./.exec(difese) || [])[1] || "", pezzi = scritta.split(",").map(t => maiuscolo(t.trim())).filter(t => !/naturale|frammenti/i.test(t) && riconosci(t));
  const conta = des0 => caCalcolata({ indossati: pezzi.map(chiave), des: des0, stili: [] }).ca, torna = pezzi.length && conta(mod(m.car.des)) === m.ca;
  const addosso = torna ? pezzi : [], sua = !torna && m.ca !== 10 + mod(m.car.des) ? { nome: "Difesa naturale", base: m.ca - mod(m.car.des), bonus: 0, scudo: true } : null;
  const armi = weapons.filter(w => voceArma(w.n, "")).map(w => w.n), frecce = weapons.some(w => w.ammo) ? [/balestra/i.test(armi.join()) ? "20 quadrelli" : "20 frecce"] : [], indossati = addosso.map(chiave);
  const ab = abilitaDi(m), skills = unici([...ab.competenze, ...(s.abilita || [])]).filter(x => NOMI.includes(x));
  const colpiti = (/Resistenze ai danni: ([^.;]+)/.exec(difese) || [])[1] || "", res = /non magici/.test(colpiti) ? [] : TIPI_DANNO.filter(t => colpiti.toLowerCase().includes(t.slice(0, 5).toLowerCase()));
  const altro = difese.replace(/Armatura: [^.]+\.\s*/, "").trim(), sensi = frase(m, "Sensi e linguaggi"), via = ["Difese", "Sensi e linguaggi", ...(cl.id === "seguace-incantatore" ? ["Incantesimi"] : [])];
  const P = {
    id: s.id, name: String(s.nome).trim().slice(0, 30), classe: s.classe, ...(s.ruolo ? { sottoclasse: s.ruolo } : {}), stemma: s.stemma || "", femminile: !!s.femminile, png: true, insp: false,
    dadoVita: p.dado, tiriSalvezza: unici([s.ts || n.ts[0], ...Object.keys(m.ts && typeof m.ts === "object" ? m.ts : {})]).filter(k => AB.includes(k)),
    tags: [m.nome], skills,
    kv: [...(umano(m) || armi.length ? n.kv : n.kvBestia).map(r => r.slice()), ...(sensi ? [["Sensi e lingue", sensi]] : []), ...(/,/.test(m.vel || "") && !/^\d+,\d+ m$/.test(m.vel) ? [["Si muove", m.vel]] : []), ...(altro ? [["Difese", altro]] : []), ["Parte da", `${m.nome}, grado di sfida ${m.gs}`]],
    privilegi: [...(m.tratti || []).filter(t => !via.includes(t.nome)).map(t => [t.nome, t.testo || ""]), ...(m.azioni || []).filter(a => a.nota).map(a => [a.nome, a.nota]), ...(m.reazioni || []).map(a => [a.nome, `Reazione. ${a.nota || a.testo || ""}`.trim()])],
    ...(sua ? { caSenza: sua } : {}),
    def: {
      level: livello, maxhp, hp: maxhp, ca: 10, speed: (/^[\d,]+ m/.exec(m.vel || "") || ["9 m"])[0], scores, styles: [], asi: [], history: [], scelte: [], weapons, indossati,
      ...(ab.maestrie.length ? { chi: { maestrie: ab.maestrie } } : {}),
      temp: 0, re: 0, ai: 0, dv: 0, ind: 0, insp: 0, ammo: frecce.length ? 20 : 0, deathS: 0, deathF: 0, exh: 0, conds: [], coins: { mr: 0, ma: 0, me: 0, mo: 0, mp: 0 }, res, attuned: [], inv: [...armi, ...frecce, ...addosso], notes: "", daCompletare: true,
    },
  };
  P.def.ca = caCalcolata({ indossati, des, stili: [], senza: sua }).ca;
  return P;
}
