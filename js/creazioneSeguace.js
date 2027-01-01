/* I passi per far nascere un seguace (un compagno che qualcuno muove, anche in combattimento) dentro la creazione guidata (js/creazioneGuidata.js):
   da chi parte, i suoi numeri, che cosa sa fare, le abilità, il riepilogo. I conti stanno in js/regole/seguace.js, provati dai test.
   Lo stato sta in z.seg: { base, cerca, punteggi, pf, classe, ruolo, ts, abilita }. Il bestiario libero si carica solo quando serve. */
import { CLASSI } from "./classi/index.js";
import { componi } from "./classi/componi.js";
import { opzioni } from "./campagna.js";
import { AB, ABN, ABL, SK, mod, sg, calcola, normalizza } from "./regole/base.js";
import { SERVE } from "./regole/abilita.js";
import { SEGUACI, basi, umano, parla, mancaSeguace, partenza, pfAl, abilitaDi, creaSeguace } from "./regole/seguace.js";
import { semplice } from "./regole/cerca.js";
import { gruppoAttuale, nomeDi } from "./personaggi/index.js";
import { persona } from "./regole/gruppo.js";
import { figuraClasse } from "./regole/qualeFigura.js";
import { icona } from "./icone.js";
import { cuore, medaglio, scudo, stemma, tinte, vociStemma } from "./stemmi.js";
import { sten } from "./disegno/pezzi.js";

export const PASSI = ["chi", "base", "numeri", "ruolo", "capacita", "riepilogo"];
export const TITOLI = { base: "Da chi parte", numeri: "I suoi numeri", ruolo: "Che cosa sa fare", capacita: "Abilità" };
export const nuovo = () => ({ base: null, cerca: "", altre: false, punteggi: null, pf: "", classe: "", ruolo: "", ts: "", abilita: [] });
let LISTA = null, guasto = false;
/** Carica le creature da cui può partire (una volta sola), poi ridisegna. */
export async function carica(ridisegna) {
  if (LISTA) return;
  guasto = false;
  try { LISTA = basi((await import("./mostri/srd.js")).MOSTRI); } catch (_) { guasto = true; }
  ridisegna();
}
const nascita = g => (CLASSI[g.classe] || {}).nascita, NUMERI = ["nessuna", "una", "due", "tre", "quattro", "cinque"];
const gia = g => g.base ? abilitaDi(g.base).competenze : [], tra = g => (nascita(g).tra || SK.map(s => s[0]));
const quante = g => Math.min(nascita(g).quante, tra(g).filter(n => !gia(g).includes(n)).length);
const buono = (v, min, max) => Number.isInteger(+v) && String(v).trim() !== "" && +v >= min && +v <= max;
const dati = (z, id) => ({ id, nome: z.nome, stemma: z.stemma, femminile: z.femminile, base: z.seg.base, classe: z.seg.classe, ruolo: z.seg.ruolo || undefined, ts: z.seg.ts, abilita: z.seg.abilita, livello: z.livello, punteggi: z.seg.punteggi, pf: +z.seg.pf });
export const nasce = (z, id) => creaSeguace(dati(z, id), CLASSI);

/** Che cosa manca in un passo, "" se si può andare avanti. */
export function manca(z, passo) {
  const g = z.seg;
  if (passo === "base") return g.base ? "" : "Scegli da chi parte.";
  if (passo === "numeri") return AB.every(k => buono(g.punteggi[k], 1, 30)) ? buono(g.pf, 1, 200) ? "" : "Scrivi i suoi punti ferita." : "Scrivi tutti e sei i punteggi.";
  if (passo === "ruolo") return mancaSeguace(g, CLASSI);
  if (passo === "capacita") return g.abilita.length === quante(g) ? "" : `Scegli ${NUMERI[quante(g)]} abilità.`;
  return "";
}
export const completo = z => PASSI.slice(1, -1).every(p => z.seg.base && (p !== "capacita" || nascita(z.seg)) && !manca(z, p));
export function deciso(z, passo) {
  const g = z.seg;
  return passo === "base" ? (g.base || {}).nome || "" : passo === "numeri" ? g.punteggi ? AB.map(k => g.punteggi[k]).join(" · ") : ""
    : passo === "ruolo" ? [(CLASSI[g.classe] || {}).nome, ((CLASSI[g.classe] || {}).sottoclassi || {})[g.ruolo]?.nome].filter(Boolean).join(", ") : passo === "capacita" ? g.abilita.join(", ") : "";
}

/* ---------- i passi. h: i pezzi della creazione guidata { esc, fondo, carta, tasti } ---------- */
const una = (g, h) => m => h.carta(`data-cs-base="${h.esc(m.id)}"`, !!g.base && g.base.id === m.id, m.nome, `${m.genere.replace(/( \(.*\))?,.*$/, "")}, ${m.pf} PF`);
function elencoBasi(g, h) {
  if (!LISTA) return `<p class="hint" role="status">${guasto ? "Le creature non si sono caricate: controlla la connessione, poi torna indietro e riprova." : "Apro l'elenco…"}</p>`;
  const q = semplice(g.cerca.trim());
  if (q) { const v = LISTA.filter(m => semplice(m.nome).includes(q)); return v.length ? `<div class="carte">${v.map(una(g, h)).join("")}</div>` : `<p class="hint">Nessuna creatura si chiama così. Può partire da una che le somiglia: poi i numeri si cambiano.</p>`; }
  const pers = LISTA.filter(m => m.categoria === "persona"), altre = LISTA.filter(m => m.categoria !== "persona"), su = g.altre || (g.base && altre.includes(g.base));
  return `<div class="carte">${pers.map(una(g, h)).join("")}</div>
    <details class="apribile cg-altri cs-altre"${su ? " open" : ""}><summary><span class="ap-testo"><b>Animali e creature</b><small>Un lupo, un goblin, un corvo…</small></span><span class="ap-n">${altre.length}</span>${icona("giu", "apri")}</summary>
      <div class="ap-corpo"><div class="carte">${altre.map(una(g, h)).join("")}</div></div></details>`;
}
const passoBase = (z, h) => `<p class="domanda">Da chi parte?</p>
    <p class="aiuto">I seguaci partono da una creatura debole: una persona qualunque è un Popolano. Attacchi e numeri arrivano da lì, e poi cresce con il gruppo.</p>
    <label class="campo-m"><span class="lbl">Cerca</span><input id="csCerca" data-cs="cerca" type="search" maxlength="30" autocomplete="off" spellcheck="false" value="${h.esc(z.seg.cerca)}"></label>
    <div id="csBasi">${elencoBasi(z.seg, h)}</div>
    ${h.fondo("Avanti")}`;
const segno = v => buono(v, 1, 30) ? sg(mod(+v)) : "";
const passoNumeri = (z, h) => `<p class="domanda">I suoi numeri</p>
    <p class="aiuto">Sono i numeri di partenza di «${h.esc(z.seg.base.nome)}». Se il master te ne ha dati altri, scrivili qui.</p>
    <div class="cg-punteggi">${AB.map(k => `<div class="cg-riga"><span class="cg-nome"><b>${ABL[k]}</b></span><input type="text" inputmode="numeric" maxlength="2" autocomplete="off" data-cs-punti="${k}" aria-label="${ABL[k]}" value="${h.esc(z.seg.punteggi[k])}"><span class="cg-tot" data-cs-tot="${k}">${segno(z.seg.punteggi[k])}</span></div>`).join("")}
      <div class="cg-riga"><span class="cg-nome"><b>Punti ferita</b><small>al 1° livello</small></span><input type="text" inputmode="numeric" maxlength="3" autocomplete="off" data-cs="pf" aria-label="Punti ferita al 1° livello" value="${h.esc(z.seg.pf)}"><span class="cg-tot">d${partenza(z.seg.base).dado}</span></div></div>
    ${h.fondo("Avanti")}`;
function passoRuolo(z, h) {
  const g = z.seg, cl = CLASSI[g.classe], n = nascita(g), { colore } = vociStemma(z.stemma), muto = !parla(g.base);
  return `<p class="domanda">Che cosa sa fare?</p>
    <div class="carte">${SEGUACI.map(id => { const c = CLASSI[id], no = c.nascita.parla && muto; return h.carta(`data-cs-classe="${id}"${no ? " disabled" : ""}`, g.classe === id, c.nome, no ? "Deve parlare almeno una lingua." : c.testo, "", medaglio(figuraClasse(id), colore)); }).join("")}</div>
    ${n && n.ruoli ? `<p class="lbl-sez">Il suo ruolo</p><div class="carte">${n.ruoli.map(r => h.carta(`data-cs-ruolo="${r}"`, g.ruolo === r, cl.sottoclassi[r].nome, cl.sottoclassi[r].testo)).join("")}</div>` : ""}
    ${n ? `<p class="lbl-sez">Il tiro salvezza in cui è competente</p><div class="seg">${h.tasti(n.ts.map(k => [k, ABL[k]]), "data-cs-ts", [g.ts])}</div>` : ""}
    ${h.fondo("Avanti")}`;
}
function passoCapacita(z, h) {
  const g = z.seg, sa = gia(g), q = quante(g);
  return `<p class="domanda">In cosa è competente?</p>
    <p class="aiuto">Ne sceglie ${NUMERI[q]}: scelte ${g.abilita.length} su ${q}.</p>
    <div class="seg ms-abilita">${h.tasti(tra(g).map(n => [n, n]), "data-cs-ab", g.abilita, sa)}</div>
    ${sa.length ? `<p class="hint">Sa già fare: ${h.esc(sa.join(", "))}.</p>` : ""}
    ${h.fondo("Avanti")}`;
}
function passoRiepilogo(z, h) {
  if (!completo(z)) return `<p class="domanda">Manca ancora qualcosa</p><p class="hint">Torna indietro e completa i passi: ${h.esc(PASSI.slice(1, -1).map(p => z.seg.base && (p !== "capacita" || nascita(z.seg)) ? manca(z, p) : "Scegli da chi parte e che cosa sa fare.").filter(Boolean)[0] || "")}</p>`;
  const P = nasce(z, "anteprima"), d = P.def, g = gruppoAttuale(), cl = CLASSI[P.classe], ruolo = (cl.sottoclassi || {})[P.sottoclasse];
  let ca = d.ca, attacchi = d.weapons.map(w => w.n);
  try { const C = componi(P, CLASSI, opzioni), X = calcola(C, normalizza(C.def, {})); ca = X.ca; attacchi = X.atk.map(a => `${a.n} ${sg(a.hit)}`); } catch (_) { /* restano i numeri di partenza */ }
  const voce = (t, v) => `<div><dt>${t}</dt><dd>${h.esc(v)}</dd></div>`;
  return `<div class="app isola" style="${tinte(P.stemma)}">${sten({ cl: "teso", tinta: P.stemma, nome: P.name, dentro: `${stemma(P.stemma, { piena: true })}<div class="apre"><b class="nome">${h.esc(P.name)}</b><small>${h.esc(cl.nome)} ${z.livello}</small></div>
      <span class="due" role="img" aria-label="${d.maxhp} punti ferita">${cuore(1, d.maxhp)}<small>PF</small></span><span class="due" role="img" aria-label="Classe Armatura ${ca}">${scudo(ca)}<small>CA</small></span>` })}</div>
    <div class="cg-car">${AB.map(k => `<span><small>${ABN[k]}</small><b>${d.scores[k]}</b><i>${sg(mod(d.scores[k]))}</i></span>`).join("")}</div>
    <dl class="cg-voci">${voce("Parte da", z.seg.base.nome)}${ruolo ? voce("Ruolo", ruolo.nome) : ""}${voce("Abilità", P.skills.join(", ") || "Nessuna")}${voce("Attacchi", attacchi.join(", ") || "Nessuno: si aggiungono dalla scheda")}${h.di ? "" : voce(`${z.femminile ? "La" : "Lo"} muove`, g.giocatori.some(x => x.id === z.di) ? persona(g, z.di) || nomeDi(z.di) : "Il master")}</dl>
    <div class="cg-riga cg-livello"><span class="cg-nome"><b>Livello</b><small>${z.gruppo ? `il gruppo è al ${z.gruppo}` : "lo stesso del gruppo"}</small></span>
      <span class="stepper"><button class="btn step" type="button" data-cg-liv="-1" aria-label="Un livello in meno"${z.livello <= 1 ? " disabled" : ""}>−</button><b aria-live="polite">${z.livello}</b><button class="btn step" type="button" data-cg-liv="1" aria-label="Un livello in più"${z.livello >= 20 ? " disabled" : ""}>+</button></span></div>
    <p class="hint">Nasce già a questo livello, con i punti ferita medi. In combattimento ha il suo turno, e tutto si corregge dalla scheda.</p>
    ${h.fondo("Crea il seguace", "data-cg-crea")}`;
}
export const DISEGNI = { base: passoBase, numeri: passoNumeri, ruolo: passoRuolo, capacita: passoCapacita, riepilogo: passoRiepilogo };

/* ---------- i tocchi ---------- */
/** Un tocco di questi passi: true se era suo. */
export function tocco(z, d) {
  const g = z.seg;
  if ("csBase" in d) {
    const m = LISTA.find(x => x.id === d.csBase); if (!m || (g.base && g.base.id === m.id)) return true;
    g.base = m; const p = partenza(m); g.punteggi = p.punteggi; g.pf = p.pf; g.abilita = [];
    if (nascita(g) && nascita(g).parla && !parla(m)) g.classe = g.ruolo = g.ts = "";
  } else if ("csClasse" in d) { if (g.classe !== d.csClasse) { g.classe = d.csClasse; const n = nascita(g); g.ruolo = ""; g.ts = n.ts.slice().sort((a, b) => g.punteggi[b] - g.punteggi[a])[0]; g.abilita = []; } }
  else if ("csRuolo" in d) g.ruolo = d.csRuolo;
  else if ("csTs" in d) g.ts = d.csTs;
  else if ("csAb" in d) {
    if (g.abilita.includes(d.csAb)) g.abilita = g.abilita.filter(n => n !== d.csAb);
    else if (g.abilita.length < quante(g)) g.abilita = [...g.abilita, d.csAb];
    else z.msg = `Ne hai già scelte ${NUMERI[quante(g)]}: toccane una per toglierla.`;
  } else return false;
  return true;
}
/** Ciò che si scrive: true se era suo. Il passo non si ridisegna, così il cursore resta dov'è. */
export function scritto(z, t, h) {
  const g = z.seg, d = t.dataset;
  if (d.cs === "cerca") { g.cerca = t.value; z.f.pezzo("#csBasi", elencoBasi(g, h)); }
  else if (d.cs === "pf") g.pf = t.value.trim();
  else if (d.csPunti) { g.punteggi = { ...g.punteggi, [d.csPunti]: t.value.trim() }; z.f.pezzo(`[data-cs-tot="${d.csPunti}"]`, segno(t.value)); }
  else return false;
  return true;
}
