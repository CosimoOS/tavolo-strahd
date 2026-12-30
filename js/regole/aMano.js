/* Quello che si corregge a mano sopra a ciò che la scheda sa da sola. Funzioni pure, provate da test/aMano.test.js.
   La regola è una: classi, talenti e oggetti danno i loro numeri; chi gioca può cambiarli tutti, e riportarli com'erano.
   S.mano tiene SOLO le differenze, divise per tipo:
     ts       { sag: true, for: false }        competenza nei tiri salvezza
     ab       { "Furtività": 0 | 0.5 | 1 | 2 }  competenza nelle abilità (niente, metà, sì, doppia)
     priv     { "<chiave>": { n, t, dove } | { via } }               un privilegio riscritto, spostato in un altro gruppo, o nascosto
     ris      { "<k>": { nome, testo, max, riposo } | { via } }      una risorsa con usi corretta, o nascosta (re, ai, ind, dv e slot1…9 compresi)
     inc      { "<nome>": { via } }             un incantesimo sempre pronto che non si vuole vedere
     atk      { "<nome>": { via } }             un attacco che dà la sottoclasse e che non si vuole vedere
     limiti   { "<chiave dell'elenco>": n }     quanti incantesimi o trucchetti si possono avere
     sintonia { max: n }                        quanti oggetti in sintonia
   Le cose del tutto nuove stanno invece nei loro elenchi: S.privilegi, S.risorseMie, S.styles, S.asi, S.weapons, S.incantesimiMiei. */
import { calcola } from "./base.js";
import { aggiungiEffetto } from "./modifiche.js";
import { massimo, seguiMassimo } from "./pf.js";

const pulito = (t, max) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Il nome con cui si ricorda una voce: minuscolo, senza ciò che cambia con il livello («Azione impetuosa (2 usi)», «Ira: 3 volte»). */
export const chiaveVoce = nome => pulito(nome, 80).toLowerCase().replace(/\s*\([^)]*\)\s*$/, "").replace(/:?\s*\+?\d.*$/, "").trim() || pulito(nome, 80).toLowerCase();

export const manoDi = (S, tipo, chiave) => (((S && S.mano) || {})[tipo] || {})[chiave];
/** Scrive una correzione; null la toglie, e la voce torna com'era. La scheda di partenza non si tocca. */
export function conMano(S, tipo, chiave, valore) {
  const mano = { ...(S.mano || {}) }, suoi = { ...(mano[tipo] || {}) };
  if (valore == null) delete suoi[chiave]; else suoi[chiave] = valore;
  if (Object.keys(suoi).length) mano[tipo] = suoi; else delete mano[tipo];
  return { ...S, mano };
}

/* ---------- competenze: si segna solo se è diverso da quello che la scheda sa da sola ---------- */
/** Il grado di un'abilità: 0 niente, 0.5 metà, 1 competenza, 2 doppia. */
export function conCompetenza(C, S, nome, grado) {
  const S0 = conMano(S, "ab", nome, null), auto = calcola(C, S0).skills.find(s => s.n === nome).auto;
  return grado === auto ? S0 : conMano(S0, "ab", nome, grado);
}
export function conTs(C, S, car, si) {
  const S0 = conMano(S, "ts", car, null);
  return calcola(C, S0).tsComp[car] === !!si ? S0 : conMano(S0, "ts", car, !!si);
}

/** Una resistenza accesa o spenta, da qualunque parte venga: quelle sue stanno in S.res; una data dalla classe, da un oggetto o da un
    effetto si spegne segnando che non c'è più (un effetto «Non resiste più»), e riaccendendola quel segno se ne va. */
export function conResistenza(C, S, tipo, si) {
  const suo = r => String(r).toLowerCase() === tipo.toLowerCase(), ce = N => calcola(C, N).res.some(suo), eff = S.effetti || [];
  if (ce(S) === !!si) return S;
  if (!si) {
    const N = { ...S, res: (S.res || []).filter(r => !suo(r)) };
    return ce(N) ? { ...N, effetti: aggiungiEffetto(N, { nome: "", cosa: "nores", come: "piu", testo: tipo, dura: "sempre" }) } : N;
  }
  const N = eff.some(e => e.cosa === "nores" && suo(e.testo)) ? { ...S, effetti: eff.filter(e => !(e.cosa === "nores" && suo(e.testo))) } : S;
  return ce(N) ? N : { ...N, res: [...(S.res || []), tipo] };
}

/* ---------- risorse con usi ---------- */
const RIPOSI = ["breve", "lungo", ""];
/* solo ciò che è stato scritto, ripulito */
function pulisciRisorsa(v) {
  const out = {};
  if (v.nome != null && pulito(v.nome, 60)) out.nome = pulito(v.nome, 60);
  if (v.testo != null) out.testo = pulito(v.testo, 200);
  if (v.max != null && v.max !== "") { const n = parseInt(v.max, 10); if (Number.isFinite(n)) out.max = Math.max(1, Math.min(200, n)); }
  if (RIPOSI.includes(v.riposo)) out.riposo = v.riposo;
  return out;
}
/** Una risorsa scritta a mano (S.risorseMie), con la sua chiave: gli usi spesi stanno in S[k], come per le altre. null senza un nome. */
export function nuovaRisorsa(S, v) {
  const r = pulisciRisorsa(v), mie = S.risorseMie || []; if (!r.nome) return null;
  let i = 1; while (mie.some(x => x.k === "mia" + i)) i++;
  const k = "mia" + i;
  return { ...S, [k]: 0, risorseMie: [...mie, { k, testo: "", max: 1, riposo: "lungo", ...r }] };
}
/* tutte le risorse di una scheda, slot compresi */
const tutte = (C, S) => { const X = calcola(C, S); return [...C.contate(S.level, X, S), ...C.risorse(S.level, X, S).filter(r => /^slot\d$/.test(r.k))]; };
/** Corregge una risorsa: la mia si cambia al suo posto, le altre tengono solo le differenze. null riporta com'era. */
export function cambiaRisorsa(C, S, k, v) {
  if (v == null) return conMano(S, "ris", k, null);
  const mie = S.risorseMie || [];
  if (mie.some(r => r.k === k)) return { ...S, risorseMie: mie.map(r => r.k === k ? { ...r, ...pulisciRisorsa(v) } : r) };
  const S0 = conMano(S, "ris", k, null), base = tutte(C, S0).find(r => r.k === k) || {}, { via, ...prima } = manoDi(S, "ris", k) || {};
  const diverse = Object.fromEntries(Object.entries({ ...prima, ...pulisciRisorsa(v) }).filter(([c, x]) => !uguali(x, base[c])));
  return Object.keys(diverse).length ? conMano(S0, "ris", k, diverse) : S0;
}
/** Gli slot degli incantesimi, livello per livello: { 1: 4, 2: 0, … }. Si ricorda solo ciò che è diverso da quello che dà la classe. */
export function conSlot(C, S, quanti) {
  return Object.entries(quanti).reduce((N, [liv, n]) => {
    const k = "slot" + liv, S0 = conMano(N, "ris", k, null), suoi = (tutte(C, S0).find(r => r.k === k) || { max: 0 }).max, v = Math.max(0, Math.min(20, Math.round(+n) || 0));
    const dopo = v === suoi ? S0 : conMano(S0, "ris", k, v ? { max: v } : { via: true });
    return (dopo[k] || 0) > v ? { ...dopo, [k]: v } : dopo;
  }, S);
}
/** La toglie: la mia sparisce, quella di una classe si nasconde e si può rimettere. */
export function togliRisorsa(S, k) {
  const mie = S.risorseMie || [];
  return mie.some(r => r.k === k) ? { ...S, [k]: 0, risorseMie: mie.filter(r => r.k !== k) } : conMano(S, "ris", k, { via: true });
}
/** Una risorsa con la sua correzione; null se è nascosta. corr: S.mano.ris */
export function conCorrezione(r, corr) {
  const c = corr && corr[r.k]; if (!c) return r;
  return c.via ? null : { ...r, ...c, cambiata: true };
}
const CODA_RIPOSO = /\s*·\s*(?:riposo (breve|lungo)|una volta al giorno)[^·]*$/i;
/** Il testo senza «· riposo lungo» in fondo: serve dove il riposo ha già il suo posto (le tabelle del computer). */
export const senzaRiposo = testo => String(testo || "").trim().replace(CODA_RIPOSO, "");
const quanteTornano = r => String(r.torna || "").replace(/\s/g, "").replace("+", " + ");
/** Quando torna, da scrivere in una colonna: «riposo breve». Le cose degli oggetti tornano all'alba, e a volte solo in parte: «1d3 all'alba». */
export const quandoTorna = r => r.ogg && r.riposo === "lungo" ? `${quanteTornano(r)} all'alba`.trim() : r.riposo ? `riposo ${r.riposo}` : "";
/** La riga sotto il nome: che cosa fa e quando torna. I testi delle classi finiscono già con il riposo: se è stato cambiato a mano si
    legge quello nuovo. I dadi vita no: ne torna la metà, lo dice la loro pagina. */
export function sottoRisorsa(r) {
  if (r.ogg && r.riposo !== "breve") {
    const n = quanteTornano(r), piu = r.max > 1, quando = !r.riposo ? `non ${piu ? "tornano" : "torna"}` : n ? `ne ${n === "1" ? "torna" : "tornano"} ${n} all'alba` : `${piu ? "tornano" : "torna"} all'alba`;
    return [String(r.testo || "").trim(), quando].filter(Boolean).join(" · ");
  }
  const t = String(r.testo || "").trim(), coda = CODA_RIPOSO.exec(t);
  if (r.k === "dv" || (coda && (coda[1] || "lungo").toLowerCase() === r.riposo)) return t;
  return [coda ? t.slice(0, coda.index) : t, r.riposo && `riposo ${r.riposo}`].filter(Boolean).join(" · ");
}

/* ---------- privilegi ---------- */
/* il posto di un privilegio (regole/privilegi.js), ripulito; "" se non è detto */
const posto = d => /^t:/.test(d || "") ? (pulito(d.slice(2), 40) ? `t:${pulito(d.slice(2), 40)}` : "altro") : pulito(d, 80);
/** Riscrive un privilegio (dati: { n, t, dove? }) o lo toglie (null). info: il terzo pezzo della voce, da C.gruppiPrivilegi; senza, è uno
    nuovo. dove: a che cosa appartiene; se non è detto resta dov'è. */
export function cambiaPrivilegio(S, info, dati) {
  const miei = S.privilegi || [], suo = info && info.da === "mano" && (miei[info.i] || [])[2], dove = dati && (dati.dove != null ? posto(dati.dove) : info && info.da === "mano" ? suo : info && info.dove);
  const v = dati && [pulito(dati.n, 60), pulito(dati.t, 1200), ...(dove ? [dove] : [])];
  if (!info) return v && v[0] ? { ...S, privilegi: [...miei, v] } : S;
  if (info.da === "mano") return { ...S, privilegi: v ? miei.map((x, i) => i === info.i ? v : x) : miei.filter((_, i) => i !== info.i) };
  if (!v) return conMano(S, "priv", info.chiave, { via: true });
  const c = { ...(v[0] && v[0] !== info.n0 ? { n: v[0] } : {}), ...(v[1] !== info.t0 ? { t: v[1] } : {}), ...(dove && info.d0 && dove !== info.d0 ? { dove } : {}) };
  return conMano(S, "priv", info.chiave, Object.keys(c).length ? c : null);
}
/** Un privilegio nuovo con ciò che porta: gli usi da contare (max, riposo) e un numero della scheda che cambia (cosa, quanto). null senza un nome.
    base: la scheda che ha già il privilegio, se è uno del manuale (regole/privilegi.js). */
export function nuovoPrivilegio(S, { n, t, dove, max, riposo, cosa, quanto }, base) {
  const nome = pulito(n, 60); if (!nome) return null;
  let N = base || cambiaPrivilegio(S, null, { n, t, dove });
  if (max) N = nuovaRisorsa(N, { nome, max, riposo });
  if (cosa && quanto) { const E = { ...N, effetti: aggiungiEffetto(N, { nome, cosa, come: "piu", n: quanto, dura: "sempre" }) }; N = massimo(E) === massimo(N) ? E : { ...E, hp: seguiMassimo(N, E) }; }
  return N;
}
/** Le voci di un gruppo con le correzioni: [[nome, testo, info]]. da: da dove vengono, serve anche a distinguere due privilegi con lo stesso nome.
    extra(i, voce): che altro si sa della voce; d0: il gruppo in cui sta da sola, se non è `da`. */
export function privilegiConMano(S, da, voci, extra = () => ({})) {
  const corr = (S.mano || {}).priv || {};
  return voci.map(([n, t], i) => {
    const chiave = `${da}/${chiaveVoce(n)}`, c = corr[chiave] || {};
    return c.via ? null : [c.n ?? n, c.t ?? t, { chiave, da: "scheda", n0: n, t0: t, d0: da, ...(c.n != null || c.t != null || c.dove ? { cambiata: true } : {}), ...extra(i, n) }];
  }).filter(Boolean).map(([n, t, info]) => [n, t, { ...info, dove: (corr[info.chiave] || {}).dove || info.d0 }]);
}

/* ---------- incantesimi ---------- */
/** Quanti incantesimi (o trucchetti) si possono avere in un elenco; null riporta il conto della classe. */
export const conLimite = (S, chiave, n) => conMano(S, "limiti", chiave, n == null ? null : Math.max(0, Math.min(99, Math.round(+n) || 0)));

/** Quante ispirazioni si possono tenere: quattro, la regola di questo tavolo; nessuna per un seguace. */
export const maxIspirazione = (C, S) => manoDi(S, "limiti", "insp") ?? (C.insp ? 4 : 0);

/** Ciò che è nascosto e si può rimettere: [{ tipo, chiave, nome }]. Quello che oggi la classe non darebbe comunque non si elenca. */
export function nascosti(C, S, X) {
  const mano = S.mano || {}, via = tipo => Object.entries(mano[tipo] || {}).filter(([, v]) => v && v.via).map(([k]) => k);
  const ris = via("ris"), priv = via("priv"), inc = via("inc"), atk = via("atk"); if (![...ris, ...priv, ...inc, ...atk].length) return [];
  const senza = tipo => Object.fromEntries(Object.entries(mano[tipo] || {}).filter(([, v]) => !(v && v.via)));
  const S0 = { ...S, mano: { ...mano, ris: senza("ris"), priv: senza("priv"), inc: senza("inc") } };
  const X0 = X || calcola(C, S0), tutteRis = tutte(C, S0), voci = C.gruppiPrivilegi(null, X0, S0).flatMap(g => g.voci);
  C.vediStato(S);                                                // le regole tornano a guardare la scheda vera
  return [...ris.map(k => ({ tipo: "ris", chiave: k, nome: (tutteRis.find(r => r.k === k) || {}).nome })),
    ...priv.map(k => ({ tipo: "priv", chiave: k, nome: (voci.find(v => v[2].chiave === k) || [])[0] })),
    ...inc.map(k => ({ tipo: "inc", chiave: k, nome: k })), ...atk.map(k => ({ tipo: "atk", chiave: k, nome: k }))].filter(v => v.nome);
}
