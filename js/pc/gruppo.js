/* Il gruppo davanti al master, sul computer:
     la tabella del Tavolo     un pennone per personaggio, con i suoi colori, e sulla stessa riga i numeri che il master chiede più spesso
     il riquadro di uno        PF, condizioni, concentrazione, ispirazione: si segnano da qui, senza aprire la sua scheda
     la colonna dello scontro  gli stessi personaggi in poco posto, accanto ai turni: cliccandone uno, il riquadro si apre lì sotto
   Ogni cosa segnata si vede subito anche sul telefono di chi gioca, e per qualche secondo si può annullare.
   Che cosa c'è in tabella e che cosa dicono gli avvisi: js/regole/tavolo.js. L'aspetto: css/pc-tavolo.css. */
import { PERSONAGGI, gruppoAttuale } from "../personaggi/index.js";
import { persona } from "../regole/gruppo.js";
import { CONDS, clone } from "../regole/base.js";
import { spiega } from "../regole/condizioni.js";
import { anteprimaPf } from "../regole/morte.js";
import { differenze, rimetti } from "../regole/annulla.js";
import { maxIspirazione } from "../regole/aMano.js";
import { senzaConcentrazione } from "../regole/modifiche.js";
import { posti, toccaScheda } from "../regole/losanghe.js";
import { comeSta, dettoPf, numeriGruppo, salvezze } from "../regole/tavolo.js";
import { htmlBarraPf } from "../barrapf.js";
import { stemma } from "../stemmi.js";
import { icona } from "../icone.js";
import { conMouse, invito } from "../schermo.js";
import { attr, colori, esc, pezzo, piu, titolo, vuoto } from "./disegno.js";

/* ciò che passa js/app.js: riepilogo (i numeri di uno), stato (la sua scheda), colpisci, cura e modifica (che la cambiano e la salvano),
   avvisa, conAnnulla (l'avviso con «Annulla»), apriScheda */
let F = null;
let scelto = null, accanto = null;   // il personaggio nel riquadro del Tavolo; quello aperto nella colonna dello scontro
/* ciò che si sta facendo su un personaggio: { modo, n: il campo dei PF · elenco: le condizioni aperte · durata: quella appena messa }.
   È suo e basta: un numero lasciato a metà non finisce su un altro, e davanti a qualcun altro si riparte da capo */
let V = new Map();
const di = k => V.get(k) || V.set(k, { modo: "danno", n: "", elenco: false, durata: "" }).get(k);

export function avviaGruppoPc(f) { F = f; }
/** Il personaggio nel riquadro del Tavolo: quello scelto, o il primo del gruppo se non ce n'è uno (o se non gioca più). */
export const sceltoPg = gruppo => (gruppo.some(r => r.id === scelto) ? scelto : (gruppo[0] || {}).id) || null;
/** Un altro personaggio davanti: il campo dei PF riparte vuoto. */
export function scegliPg(k) { if (k !== scelto) V = new Map(); scelto = k; }

const classe = r => /\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`;
const chiGioca = r => { const g = gruppoAttuale(); return persona(g, (g.personaggi[r.id] || {}).di); };
const numeri = r => `<b>${r.hp}</b><span>/${r.max}</span>${r.temp ? `<em title="Punti ferita temporanei">+${r.temp}</em>` : ""}`;
/* come sta in poco posto: la prima cosa e quante altre; passandoci sopra si leggono tutte. Della concentrazione basta l'incantesimo: con la parola davanti non ci sta */
const breve = r => { const s = comeSta(r); return s.length ? `<span class="sta ${s[0].tono}" title="${attr(s.map(x => x.testo).join(" · "))}">${s[0].tono === "conc" ? `<span class="sr">concentrazione: </span>${esc(r.conc)}` : esc(s[0].testo)}${s.length > 1 ? ` <i>+${s.length - 1}</i>` : ""}</span>` : ""; };

/* ---------- la tabella del Tavolo ---------- */
export function tabellaGruppo(gruppo) {
  const col = numeriGruppo(gruppo), qui = sceltoPg(gruppo), capo = i => i && col[i].insieme !== col[i - 1].insieme, ts = x => x === "Tiri salvezza" ? " ts" : "";
  const insiemi = col.reduce((v, c) => { const u = v.at(-1); u && u.nome === c.insieme ? u.n++ : v.push({ nome: c.insieme, n: 1 }); return v; }, []);
  return `<table class="tg"><colgroup><col class="c-chi"><col>${col.map((c, i) => `<col class="${c.sigla === "Velocità" ? "c-vel" : "c-n"}${capo(i) ? " capo" : ""}${ts(c.insieme)}">`).join("")}</colgroup><thead>
      <tr class="tg-sopra"><td colspan="2"></td>${insiemi.map(x => x.nome ? `<th colspan="${x.n}" scope="colgroup" class="${ts(x.nome)}"><span>${x.nome}</span></th>` : `<td colspan="${x.n}"></td>`).join("")}</tr>
      <tr><th scope="col" class="tg-chi"><span class="sr">Personaggio</span></th><th scope="col">Punti ferita</th>${col.map((c, i) => `<th scope="col" class="n${capo(i) ? " capo" : ""}${ts(c.insieme)}"><abbr title="${attr(c.nome)}">${c.sigla}</abbr></th>`).join("")}</tr></thead>
    <tbody>${gruppo.map((r, j) => `<tr data-gp-riga="${attr(r.id)}"${r.id === qui ? ` class="scelto"` : ""}>
      <th scope="row"><button type="button" class="pennone" data-gp-scegli="${attr(r.id)}" aria-pressed="${r.id === qui}" style="${colori(r.stemma)}"><i aria-hidden="true">${stemma(r.stemma)}</i><span><b>${esc(r.nome)}</b><small>${esc(classe(r))}</small></span></button></th>
      <td class="tg-pf"><div><span class="tg-n">${numeri(r)}</span>${breve(r)}</div>${htmlBarraPf(r)}</td>
      ${col.map((c, i) => `<td class="n${capo(i) ? " capo" : ""}${ts(c.insieme)}${c.valori[j].meglio ? " meglio" : ""}">${esc(c.valori[j].testo)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

/* ---------- la colonna accanto ai turni ---------- */
/** Gli stessi personaggi in poco posto, una riga ciascuno: cliccandola il suo riquadro si apre lì sotto. chi: i loro id · tocca: di chi è il turno.
    L'elenco si scrive una volta sola, poi cambiano i pezzi: il campo in cui si sta scrivendo non si muove. */
export function disegnaColonna(el, { chi, tocca = null }) {
  const gruppo = chi.map(k => F && F.riepilogo(k)).filter(Boolean), ids = gruppo.map(r => r.id).join(" ");
  if (!gruppo.some(r => r.id === accanto)) accanto = null;
  if (el.dataset.chi !== ids || !el.firstElementChild) {
    el.dataset.chi = ids;
    el.innerHTML = gruppo.length ? `${titolo("Il gruppo")}<ul class="gc">${gruppo.map(r => `<li data-gc="${attr(r.id)}"><button type="button" class="gc-riga" data-gc-apri="${attr(r.id)}"></button><div class="gc-dentro"></div></li>`).join("")}</ul><p class="pc-vuoto gc-come">${invito("Tocca un personaggio per segnare danni, cure e condizioni.")}</p>` : `${titolo("Il gruppo")}${vuoto("Nessun personaggio in questo scontro.")}`;
  }
  [...el.querySelectorAll("[data-gc]")].forEach((li, i) => {
    const r = gruppo[i], su = r.id === accanto, [b, dentro] = li.children;
    li.classList.toggle("ora", r.id === tocca); li.classList.toggle("aperto", su); b.setAttribute("aria-expanded", su);
    pezzo(b, `<i aria-hidden="true">${stemma(r.stemma)}</i><span class="gc-nome">${esc(r.nome)}</span><span class="tg-n">${numeri(r)}</span>${htmlBarraPf(r)}<span class="gc-sotto"><span>CA ${r.ca}</span>${breve(r)}</span>`);
    dentro.hidden = !su; disegnaPannello(dentro, su ? r.id : null, { testa: false });
  });
  const come = el.querySelector(".gc-come"); if (come) come.hidden = !!accanto;
}
/** Il master ha aperto una creatura: il personaggio si richiude, così D e C valgono sempre per quello che si ha davanti. */
export function chiudiAccanto() { if (accanto) { accanto = null; V = new Map(); avvisaTutti(); } }
/** Un clic su un personaggio (nella colonna, o sul suo nome nell'ordine dei turni): il suo riquadro si apre, o si chiude. */
function apriAccanto(k) {
  accanto = accanto === k ? null : k; V = new Map(); avvisaTutti();
  if (accanto) { [...document.querySelectorAll("[data-gc]")].find(x => x.dataset.gc === k)?.scrollIntoView({ block: "nearest" }); if (conMouse()) armaPannello("danno"); }
}

/* ---------- il riquadro di un personaggio ---------- */
const parte = n => `<div data-p="${n}"></div>`;
const GUSCIO = testa => `${testa ? parte("chi") : ""}
  <div class="gp-pf" role="group" aria-label="Punti ferita"><div class="pf-sopra"><div class="pf-ora" data-p="ora"></div><div class="pf-dice" data-p="dice" aria-live="polite"></div></div>${parte("barra")}
    <form class="pf-campo" autocomplete="off" data-gp-form><input type="text" inputmode="numeric" maxlength="3" placeholder="0" aria-label="Quanti punti ferita" data-gp-n>
      <button type="button" data-gp-modo="danno" data-pf-modo="danno" title="Tasto D">Danno</button><button type="button" data-gp-modo="cura" data-pf-modo="cura" title="Tasto C">Cura</button><button type="button" data-gp-modo="temp" data-pf-modo="temp" title="Tasto T">Temporanei</button></form></div>
  ${parte("stato")}`;
/** Scrive il riquadro di k dentro el. testa: con lo stemma, il nome e «Apri la scheda» (nella colonna dello scontro il nome è già nella riga). */
export function disegnaPannello(el, k, { testa = true } = {}) {
  const r = F && k ? F.riepilogo(k) : null, S = r && F.stato(k); if (!el) return;
  if (!r || !S) { if (el.firstChild) el.innerHTML = ""; delete el.dataset.di; return; }
  if (el.dataset.di !== k) { el.dataset.di = k; el.classList.add("gp"); el.innerHTML = GUSCIO(testa); }
  const p = n => el.querySelector(`[data-p="${n}"]`), chi = chiGioca(r);
  if (testa) pezzo(p("chi"), () => `<div class="gp-chi" style="${colori(r.stemma)}"><i aria-hidden="true">${stemma(r.stemma, { piena: true })}</i><div><h2>${esc(r.nome)}</h2><p>${esc(classe(r))}${chi ? ` · ${esc(chi)}` : ""}</p><button type="button" class="pc-dato" data-gp="scheda">Apri la scheda</button></div></div>`, JSON.stringify([r.nome, r.stemma, classe(r), chi]));
  pezzo(p("ora"), `<b>${r.hp}</b><span>/ ${r.max}</span>${r.temp ? `<em title="Punti ferita temporanei">+${r.temp}</em>` : ""}`);
  p("ora").parentElement.parentElement.classList.toggle("a-terra", r.hp === 0);
  pezzo(p("barra"), htmlBarraPf(r));
  segnaPf(el, S); stato(p("stato"), k, r, S, testa);
}
/* quale dei tre è pronto, e che cosa succederà: «Da 52 a 45 PF». A campo vuoto dice «a terra», se non lo dice già la riga sopra (nello scontro) */
function segnaPf(el, S) {
  const { modo, n } = di(el.dataset.di), campo = el.querySelector("[data-gp-n]"); if (campo.value !== n) campo.value = n;
  const a = n !== "" && anteprimaPf(S, modo, parseInt(n, 10) || 0, { altrui: true }), sta = S.hp === 0 && el.querySelector('[data-p="chi"]') && comeSta(F.riepilogo(el.dataset.di))[0];
  el.querySelectorAll("[data-gp-modo]").forEach(b => b.classList.toggle("pronto", b.dataset.gpModo === modo));
  pezzo(el.querySelector('[data-p="dice"]'), a ? `<span class="${a.tono === "male" ? "male" : ""}">${esc(a.testo)}</span>` : sta ? `<b class="male">${esc(sta.testo)}</b>` : S.riduzione ? `Massimo ridotto di ${S.riduzione}` : " ");
}
function stato(el, k, r, S, testa) {
  const { elenco, durata } = di(k), dur = S.durate || {}, dice = spiega({ conds: S.conds }), max = PERSONAGGI[k] ? maxIspirazione(PERSONAGGI[k], S) : 0, isp = posti((S.segni || {}).insp, S.insp, max, true);
  const chip = c => `<button type="button" class="chip${S.conds.includes(c) ? " on" : ""}" data-gp="cond:${c}" aria-pressed="${S.conds.includes(c)}">${c}</button>`;
  const attive = S.conds.map(c => `<div class="ad-cond"><b>${c}${dur[c] ? `<small>${dur[c]} round</small>` : ""}</b><button type="button" class="tb-x" data-gp="via:${c}" aria-label="Togli ${c}">${icona("chiudi")}</button><p>${esc((dice.find(x => x.nome === c) || {}).testo || "")}</p></div>`).join("");
  const quanto = durata ? `<div class="ad-durata"><span>${esc(durata)}: per quanto?</span>${[[0, "Senza durata"], [1, "Fino al suo prossimo turno"], [10, "1 minuto (10 round)"]].map(([n, t]) => `<button type="button" class="btn" data-gp="dura:${n}">${t}</button>`).join("")}</div>` : "";
  pezzo(el, `<div class="ad">${titolo("Condizioni", "", elenco ? `<button type="button" class="pc-piu" data-gp="elenco" aria-expanded="true">Chiudi l'elenco</button>` : piu(`data-gp="elenco" aria-expanded="false"`, `Aggiungi una condizione a ${r.nome}`))}
      ${elenco ? `<div class="chips">${CONDS.map(chip).join("")}</div>` : ""}${quanto}${attive || (elenco ? "" : vuoto("Nessuna."))}</div>
    <div class="ad gp-ts${testa ? " in-tabella" : ""}" role="group" aria-label="Tiri salvezza"><p>Tiri salvezza</p>${salvezze(r).map(x => `<span title="${attr(x.nome)}"><small>${x.sigla}</small><b class="num">${x.testo}</b></span>`).join("")}</div>
    <div class="ad gp-righe">
      ${S.conc ? `<div class="ad-riga"><span>Concentrazione</span><span><b class="oro">${esc(S.conc)}</b><button type="button" class="pc-dato" data-gp="conc">Termina</button></span></div>` : ""}
      ${r.effetti.length ? `<div class="ad-riga alta"><span>Effetti</span><span>${r.effetti.map(esc).join("<br>")}</span></div>` : ""}
      ${max ? `<div class="ad-riga"><span>Ispirazione</span><span class="pips">${Array.from({ length: max }, (_, i) => `<button type="button" class="pip${isp.includes(i) ? " on" : ""}" data-gp="insp:${i}:${max}" aria-label="${isp.includes(i) ? "Ce l'ha: clicca per toglierla" : "Clicca per dargliela"}"></button>`).join("")}</span></div>` : ""}
      <div class="ad-riga"><span>Indebolimento</span><span class="tb-passi"><button type="button" class="pc-passo" data-gp="exh:-1" aria-label="Riduci indebolimento"${S.exh ? "" : " disabled"}>−</button><b class="num">${S.exh || 0}</b><button type="button" class="pc-passo" data-gp="exh:1" aria-label="Aumenta indebolimento"${S.exh < 6 ? "" : " disabled"}>+</button></span></div>
      ${testa ? "" : `<div class="ad-riga"><button type="button" class="pc-dato" data-gp="scheda">Apri la scheda</button></div>`}</div>`);
}

/* ---------- i comandi ---------- */
const pannelloDi = el => el.closest(".gp[data-di]");
const visibile = () => [...document.querySelectorAll(".gp[data-di] [data-gp-n]")].find(x => x.getClientRects().length) || null;
/** Il campo dei PF del riquadro che si vede adesso, se ce n'è uno. */
export const campoPannello = visibile;
/** Prepara Danno, Cura o Temporanei e mette il cursore nel campo (i tasti D, C e T). */
export function armaPannello(modo) { const n = visibile(); if (!n) return; suo(n).modo = modo; ridisegna(n); n.focus({ preventScroll: true }); n.select(); }
const suo = n => di(pannelloDi(n).dataset.di);
const ridisegna = n => { const el = pannelloDi(n); if (el) segnaPf(el, F.stato(el.dataset.di)); };
/* il Tavolo, la colonna accanto ai turni e l'ordine dei turni leggono le stesse schede: si ridisegnano da sé */
const avvisaTutti = () => document.dispatchEvent(new Event("schede:cambiate"));

/* cambia la scheda di k, avvisa, e per qualche secondo «Annulla» rimette solo le voci cambiate. fuori: quelle che non si rimettono */
function cambia(k, fai, detto, fuori = []) {
  const S = F.stato(k); if (!S) return;
  const prima = clone(S); fai(); const d = differenze(prima, F.stato(k));
  fuori.forEach(v => { delete d.era[v]; }); d.nuove = d.nuove.filter(v => !fuori.includes(v));
  F.conAnnulla(typeof detto === "function" ? detto(prima, F.stato(k)) : detto, () => { F.modifica(k, St => { rimetti(St, d); }); avvisaTutti(); });
  avvisaTutti();
}
/* i PF: come un colpo o una cura qualunque, così sul telefono di chi gioca arriva l'avviso (e, se si concentra, il tiro da fare) */
function applica(k, modo, n) {
  const nome = F.riepilogo(k).nome, conc = F.stato(k).conc, ora = F.stato(k).hp;
  if (modo === "cura" && ora >= F.riepilogo(k).max) return F.avvisa(dettoPf({ nome, modo, n, prima: { hp: ora }, dopo: { hp: ora } }));   // niente da curare: a chi gioca non arriva niente
  cambia(k, () => {
    if (modo === "danno") { F.colpisci(k, n, ""); if (F.stato(k).hp === 0 && conc) F.modifica(k, S => { S.conc = ""; S.effetti = senzaConcentrazione(S); }); }
    else if (modo === "cura") F.cura(k, n, "");
    else F.modifica(k, S => { S.temp = n; });
  }, (prima, dopo) => { const c = modo === "danno" && dopo.colpito || {}; return dettoPf({ nome, modo, n, prima, dopo, conc, fallimenti: c.fallimenti || 0, morto: !!c.morto }); }, ["colpito", "curato"]);
}
function manda(n, modo) {
  const el = pannelloDi(n), v = n.value === "" ? null : parseInt(n.value, 10);
  if (v == null || (!v && modo !== "temp")) return armaPannello(modo);
  const k = el.dataset.di; Object.assign(di(k), { n: "", modo: "danno" }); applica(k, modo, v); ridisegna(n);
}

document.addEventListener("input", e => { const n = e.target.closest && e.target.closest("[data-gp-n]"); if (!n) return; n.value = n.value.replace(/\D/g, ""); suo(n).n = n.value; ridisegna(n); });
document.addEventListener("submit", e => { if (!e.target.matches("[data-gp-form]")) return; e.preventDefault(); const n = e.target.querySelector("[data-gp-n]"); manda(n, suo(n).modo); });
document.addEventListener("keydown", e => {
  const n = e.target.closest && e.target.closest("[data-gp-n]"); if (!n || e.metaKey || e.ctrlKey || e.altKey) return;
  const modo = { d: "danno", c: "cura", t: "temp" }[e.key.toLowerCase()];
  if (modo) { e.preventDefault(); suo(n).modo = modo; ridisegna(n); }
  else if (e.key === "Escape") { e.preventDefault(); Object.assign(suo(n), { n: "", modo: "danno" }); n.blur(); ridisegna(n); }
}, true);
document.addEventListener("click", e => {
  const g = e.target.closest("[data-gc-apri]"); if (g) return apriAccanto(g.dataset.gcApri);
  const m = e.target.closest("[data-gp-modo]"); if (m) { const n = pannelloDi(m).querySelector("[data-gp-n]"); return n.value ? manda(n, m.dataset.gpModo) : armaPannello(m.dataset.gpModo); }
  const b = e.target.closest(".gp [data-gp]"); if (!b || b.disabled) return;
  const k = pannelloDi(b).dataset.di, v = di(k), S = F.stato(k), nome = F.riepilogo(k).nome, [che, a, max] = b.dataset.gp.split(":");
  const senza = c => { const d = { ...(S.durate || {}) }; delete d[c]; return { conds: S.conds.filter(x => x !== c), durate: d }; };
  const metti = (campi, detto) => cambia(k, () => F.modifica(k, St => { Object.assign(St, campi); }), detto);
  if (che === "scheda") F.apriScheda(k);
  else if (che === "elenco") { v.elenco = !v.elenco; if (!v.elenco) v.durata = ""; avvisaTutti(); }
  else if (che === "cond" && !S.conds.includes(a)) { v.durata = a; metti({ conds: [...S.conds, a] }, `${nome}: ${a}`); }
  else if (che === "cond" || che === "via") { if (v.durata === a) v.durata = ""; metti(senza(a), `${nome}: tolta la condizione ${a}`); }
  else if (che === "dura") { const c = v.durata; v.durata = ""; v.elenco = false; if (+a && S.conds.includes(c)) metti({ durate: { ...(S.durate || {}), [c]: +a } }, `${nome}: ${c}, ${+a === 1 ? "fino al suo prossimo turno" : `per ${a} round`}`); else avvisaTutti(); }
  else if (che === "conc") metti({ conc: "", effetti: senzaConcentrazione(S) }, `${nome}: non si concentra più su ${S.conc}`);
  else if (che === "insp") { const N = toccaScheda(S, "insp", +max, +a, true); metti(N, N.insp > Math.min(+max, S.insp || 0) ? `${nome} ha un'ispirazione in più` : `${nome} ha un'ispirazione in meno`); }
  else if (che === "exh") { const n = Math.max(0, Math.min(6, (S.exh || 0) + +a)); metti({ exh: n }, `${nome}: indebolimento ${n}`); }
});
