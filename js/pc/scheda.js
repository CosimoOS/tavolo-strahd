/* La scheda sul computer. Non è quella del telefono allargata: ha un'impaginazione sua, sugli stessi dati.
     in alto      lo stendardo: i colori del personaggio, chi è, le sei caratteristiche, la difesa; accanto i punti ferita, con il campo per segnarli
     a sinistra   le diciotto abilità e i sensi passivi, sempre in vista. Durante uno scontro c'è prima l'ordine dei turni (lo scrive
                  js/scontro.js), e le abilità stanno nella linguetta accanto
     al centro    le tabelle della parte scelta: Azioni, Incantesimi, Zaino, Privilegi (o lo scontro, quando c'è)
     a destra     «Adesso»: condizioni, concentrazione, effetti, le note. Cliccando una cosa, la sua pagina si apre qui, senza coprire il resto (js/passi.js)
   Che cosa c'è in ogni colonna lo dice js/regole/tabelle.js. Qui si disegna, e basta: la scheda e i comandi che la cambiano stanno in
   js/scheda.js, che passa ciò che serve con avviaSchedaPc({…}). L'aspetto: css/pc.css. */
import { AB, ABN, CONDS, sg } from "../regole/base.js";
import { opzioni } from "../campagna.js";
import { caScritta } from "../regole/armature.js";
import { scorte } from "../regole/munizioni.js";
import { maxIspirazione, nascosti } from "../regole/aMano.js";
import { massimo, segmentiBarra } from "../regole/pf.js";
import { anteprimaPf, avvisoMorte } from "../regole/morte.js";
import { spiega } from "../regole/condizioni.js";
import { diciCariche } from "../regole/attacchi.js";
import { aiPunti, cariche } from "../regole/testo.js";
import { descrivi } from "../regole/modifiche.js";
import { datiTurno } from "../regole/datiTurno.js";
import { possibilita } from "../regole/possibilita.js";
import { nelTurno, pezziCa, tabellaAttacchi, tabellaMagie, tabellaRisorse, tabellaZaino } from "../regole/tabelle.js";
import { cambiaQuanti, cambiaSintonia, indossaOggetto, rigaZaino } from "../regole/zaino.js";
import { elencoNomi } from "../regole/gruppo.js";
import { origineTag } from "../regole/origine.js";
import { paroleChi } from "../regole/identita.js";
import { smalti, stemma } from "../stemmi.js";
import { elencoScelte } from "../scelteFinestra.js";
import { rigaEffetto } from "../cose/effetto.js";
import { icona } from "../icone.js";
import { $, attr, dato, esc, losanga, nome, pezzo, pips, piu, riga, tabella, titolo, vuoto } from "./disegno.js";

let F = null;           // ciò che passa js/scheda.js: la scheda aperta e i comandi
let aperta = "";        // la cosa aperta nella colonna di destra (il suo data-apri): la sua riga resta accesa
let armato = "danno";   // che cosa fa Invio nel campo dei PF: danno, cura o temp
let vista = "";         // la parte disegnata al centro: cambiandola si riparte dall'alto
let sinistra = "turni"; // durante uno scontro, che cosa c'è nella colonna di sinistra: turni o abilita
let parte = "";         // la parte che si vedeva: cambiandola si lascia «Stato» (la linguetta al posto della colonna di destra, nelle finestre strette)

/* ---------- il guscio ---------- */
const GUSCIO = `
<div class="pc st" id="pcSt">
  <div class="st-stemma" id="pcStemma" aria-hidden="true"></div>
  <div class="st-chi" id="pcChi"></div>
  <div class="st-ab" id="pcAb"></div>
  <div class="st-altri" id="pcAltri"></div>
</div>
<div class="pc st-pf" id="pcPf" role="group" aria-label="Punti ferita">
  <div class="pf-sopra"><div class="pf-ora" id="pcPfOra"></div><div class="pf-dice" id="pcPfDice" aria-live="polite"></div></div>
  <div class="pf-mezzo" id="pcPfMezzo"></div>
  <form class="pf-campo" id="pcPfForm" autocomplete="off">
    <input id="pcPfN" type="text" inputmode="numeric" maxlength="3" placeholder="0" aria-label="Quanti punti ferita">
    <button type="button" data-pf-modo="danno" title="Tasto D">Danno</button><button type="button" data-pf-modo="cura" title="Tasto C">Cura</button><button type="button" data-pf-modo="temp" title="Tasto T">Temporanei</button>
  </form>
</div>
<div class="pc pc-avviso" id="pcAvviso" hidden></div>
<nav class="pc pc-sintab" id="pcSinTab" aria-label="Colonna di sinistra" hidden></nav>
<aside class="pc pc-turni" id="pcTurni" aria-label="Ordine dei turni" hidden></aside>
<aside class="pc pc-sin" id="pcSin" aria-label="Abilità"></aside>
<div class="pc pc-tab" id="pcTab"></div>
<div class="pc pc-centro" id="pcCentro"><div class="pc-largo"><div id="pcMonete" hidden></div><div id="pcCorpo"></div></div></div>
<aside class="pc pc-des" id="pcDes" aria-label="Adesso"><div id="pcAdesso"></div><div class="pc-note" id="pcNote"><div class="pc-tit"><h2>Note di sessione</h2></div></div></aside>`;

export function avviaSchedaPc(f) {
  F = f;
  $("vistaScheda").insertAdjacentHTML("afterbegin", GUSCIO);
  $("vistaScheda").addEventListener("click", clic);
  $("vistaScheda").addEventListener("keydown", tastiRighe);
  const campo = $("pcPfN");
  campo.addEventListener("input", () => { campo.value = campo.value.replace(/\D/g, ""); segnaPf(); });
  /* nel campo si scrivono solo cifre: D, C e T scelgono che cosa farne, Invio lo segna, Esc lascia perdere */
  campo.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const modo = { d: "danno", c: "cura", t: "temp" }[e.key.toLowerCase()];
    if (modo) { e.preventDefault(); e.stopPropagation(); armato = modo; segnaPf(); }
    else if (e.key === "Escape") { e.stopPropagation(); campo.value = ""; armato = "danno"; campo.blur(); segnaPf(); }
  });
  campo.addEventListener("blur", () => { if (!campo.value) { armato = "danno"; segnaPf(); } });
  $("pcPfForm").addEventListener("submit", e => { e.preventDefault(); applica(armato); });
  $("pcPfForm").addEventListener("click", e => { const b = e.target.closest("[data-pf-modo]"); if (b) campo.value ? applica(b.dataset.pfModo) : armaPf(b.dataset.pfModo); });
  document.addEventListener("pannello:chiuso", () => { const era = aperta; aperta = ""; segnaAperta(); requestAnimationFrame(() => tornaAllaRiga(era)); });
}

/* ---------- punti ferita: il campo ---------- */
/** Prepara Danno, Cura o Temporanei e mette il cursore nel campo (i tasti D, C e T). */
export function armaPf(modo) { armato = modo; segnaPf(); $("pcPfN").focus(); $("pcPfN").select(); }
function applica(modo) {
  const campo = $("pcPfN"), n = campo.value === "" ? null : parseInt(campo.value, 10);
  if (n == null || (!n && modo !== "temp")) return armaPf(modo);
  campo.value = ""; armato = "danno"; F.applicaPf(modo, n); segnaPf();
}
/* quale dei tre è pronto, e accanto al numero che cosa succederà: «Da 52 a 45 PF» */
function segnaPf() {
  const S = F.ctx.S; if (!S) return;
  const campo = $("pcPfN"), scrive = campo.value !== "", a = scrive && anteprimaPf(S, armato, parseInt(campo.value, 10) || 0), am = avvisoMorte(S);
  $("pcPf").querySelectorAll("[data-pf-modo]").forEach(b => b.classList.toggle("pronto", b.dataset.pfModo === armato));
  $("pcPf").dataset.pronto = armato;
  pezzo("pcPfDice", a ? `<span class="${a.tono === "male" ? "male" : ""}">${esc(a.testo)}</span>`
    : am.etichetta ? `<b class="male">${esc(am.etichetta)}</b>`
    : `<button type="button" class="pc-dato" data-fa="massimo">${S.riduzione ? `Massimo ridotto di ${S.riduzione}` : "Riduci il massimo"}</button>`);
}

/* ---------- il disegno ---------- */
const aggiungi = (che, cosa) => F.scrive() ? piu(`data-apri="agg:${che}"`, `Aggiungi ${cosa}`) : "";

/** Ridisegna la scheda del computer. La chiama js/scheda.js a ogni cambiamento, al posto del disegno del telefono. */
export function disegnaSchedaPc() {
  const { ctx } = F, { C, S } = ctx; if (!S) return;
  const X = ctx.X, D = { C, S, X, via: nascosti(C, S) };
  stendardo(D); puntiFerita(D); avviso(); abilita(D); colonna(); schede(); centro(D); adesso(D); segnaAperta();
}

function stendardo({ C, S, X }) {
  const c = smalti(C.stemma), st = $("pcSt"), lv = F.livello();
  for (const k of ["chiaro", "campo", "scuro"]) st.style.setProperty(`--st-${k}`, c[k]);
  pezzo("pcStemma", () => stemma(C.stemma, { piena: true }), C.stemma);
  const chi = F.chiGioca(), da = `giocat${C.femminile ? "a" : "o"} da `, che = paroleChi(C).filter(Boolean);
  pezzo("pcChi", `<h1${C.name.length > 16 ? ` class="lungo"` : ""} style="--n:${lettere(C.name).toFixed(1)}">${esc(C.name)}</h1>
    <p class="st-classe">${esc(C.classe)} · <b>livello ${X.L}</b></p>
    <p class="st-tag" title="${attr([...che, ...(chi ? [da + chi] : [])].join(" · "))}">${[...che.map(x => { const g = origineTag(C, S, x); return g ? `<button type="button" data-apri="gru:${attr(g)}">${esc(aiPunti(x))}</button>` : esc(aiPunti(x)); }), ...(chi ? [`<span class="st-da">${da.replaceAll(" ", "&nbsp;")}</span>${esc(chi)}`] : [])].join("&nbsp;· ")}</p>
    <p class="st-az">${F.scrive() ? `<button type="button" data-apri="chi">Modifica</button><button type="button" data-apri="agg">Aggiungi</button>` : ""}${lv.puoSalire ? `<button type="button" data-fa="sali">Sali di livello</button>` : ""}</p>`);
  const su = k => X.segni[k] ? " cambiato" : "";
  pezzo("pcAb", `<span class="st-ts" title="Tiri salvezza: con la losanga quelli in cui sei competente">TS</span>` + AB.map(k => `<button type="button" class="st-cella${su(k)}" data-apri="num:${k}" aria-label="${nomeAb(k)} ${sg(X.M[k])}, punteggio ${X.scores[k]}, tiro salvezza ${sg(X.saves[k])}${X.tsComp[k] ? " con competenza" : ""}">
    <span>${ABN[k]} <small>${X.scores[k]}</small></span><b>${sg(X.M[k])}</b><em${X.tsComp[k] ? ` class="p"` : ""}>${X.tsComp[k] ? losanga(true) : ""}${sg(X.saves[k])}</em></button>`).join(""));
  const max = maxIspirazione(C, S);
  pezzo("pcAltri", `<button type="button" class="st-ca${su("ca")}" data-apri="num:ca" title="Classe armatura"><svg viewBox="0 0 60 68" aria-hidden="true"><path d="M30 2.5 56 11v23c0 15-11 25.500-26 31C15 59.500 4 49 4 34V11z"/></svg><b>${X.ca}</b><span>CA</span></button>
    <div class="st-tre">
      <button type="button" class="${su("ini")}" data-apri="num:ini"><span>Iniziativa</span><b>${sg(X.ini)}</b>${C.ready(X.L) ? `<small>vantaggio</small>` : ""}</button>
      <button type="button" class="${su("vel")}" data-apri="num:vel"><span>Velocità</span><b>${esc(X.vel)}</b></button>
      <button type="button" data-apri="num:comp"><span>Competenza</span><b>${sg(X.P)}</b></button>
      ${max ? `<div class="st-isp" title="Vantaggio a un tiro: piena vuol dire che ce l'hai"><span>Ispirazione</span><span class="pips" data-res="insp" data-max="${max}" data-avere></span></div>` : ""}
    </div>`);
}
/* quanto è largo un nome, contato in lettere medie: la M e la W valgono di più, la I e la L di meno */
const lettere = n => [...n].reduce((t, c) => t + (/[mw]/i.test(c) ? 1.35 : /[ilj' ]/i.test(c) ? .6 : 1), 0);
const nomeAb = k => ({ for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" })[k];

function puntiFerita({ S }) {
  const mx = massimo(S), b = segmentiBarra(S), pct = Math.max(0, Math.min(1, S.hp / mx)), morte = S.hp === 0 || S.deathS || S.deathF;
  $("pcPf").classList.toggle("a-terra", S.hp === 0);
  pezzo("pcPfOra", `<b>${S.hp}</b><span>/ ${dato("num:pf", mx, "Punti ferita massimi")}</span>${S.temp ? `<em title="Punti ferita temporanei">+${S.temp}</em>` : ""}`);
  pezzo("pcPfMezzo", morte ? `<div class="pf-morte-pc" title="${attr(avvisoMorte(S).nota || "")}"><span>Successi</span><span class="pips" data-death="s"></span><span>Fallimenti</span><span class="pips" data-death="f"></span></div>`
    : `<div class="hpbar" role="meter" aria-label="Punti ferita" aria-valuenow="${S.hp}" aria-valuemin="0" aria-valuemax="${mx}" data-state="${pct <= .25 ? "low" : pct <= .5 ? "mid" : "ok"}"><i style="width:${b.vita}%"></i>${b.temp ? `<i class="pf-temp" style="left:${b.vita}%;width:${b.temp}%"></i>` : ""}${b.perso ? `<i class="pf-perso" style="width:${b.perso}%"></i>` : ""}</div>`);
  segnaPf();
}

/* il livello concesso dal master, il 1° livello da completare, una scelta rimasta indietro: una riga d'oro sotto lo stendardo, una cosa per volta */
function avviso() {
  const lv = F.livello(), a = lv.avvisi[0];
  $("pcAvviso").hidden = !a; document.body.classList.toggle("con-avviso", !!a);
  pezzo("pcAvviso", a ? `<span>${esc(a.sopra)}</span><button type="button" data-fa="${a.fa}">${esc(a.testo)}${icona("destra")}</button>${a.fa === "sali" && lv.puoAnnullare ? ANNULLA_LIV : ""}` : "");
}
/* salito per sbaglio: il comando sta accanto a «Sali al livello…» e, sempre, sotto le scelte fatte */
const ANNULLA_LIV = `<button type="button" class="pc-dato" data-fa="annullaLiv">Annulla l'ultimo livello</button>`;

/* ---------- a sinistra ---------- */
function abilita({ X }) {
  const riga = (nome, ab, v, apri, segno = "") => `<button type="button" class="ab-riga${segno.includes("piena") ? " p" : ""}" data-apri="${attr(apri)}">${segno || "<i></i>"}<span>${esc(nome)}</span><small>${ab}</small><b>${v}</b></button>`;
  pezzo("pcSin", `${titolo("Abilità")}
    <div class="ab-righe">${X.skills.map(s => riga(s.n, ABN[s.a], sg(s.v), `num:ab:${s.n}`, s.p ? losanga(true, s.m) : "")).join("")}</div>
    ${titolo("Sensi passivi")}
    <div class="ab-righe">${[["Percezione", "Sag", X.passive.percezione, "num:pp"], ["Indagare", "Int", X.passive.indagare, "num:ab:Indagare"], ["Intuizione", "Sag", X.passive.intuizione, "num:ab:Intuizione"]].map(r => riga(...r)).join("")}</div>`);
}

/* si gioca a turni: due linguette, prima i turni. Finito lo scontro restano le abilità, e la volta dopo si riparte dai turni */
function colonna() {
  const t = F.turni(), turni = !!t && sinistra === "turni"; if (!t) sinistra = "turni";
  $("vistaScheda").classList.toggle("con-turni", !!t);
  $("pcSinTab").hidden = !t; $("pcTurni").hidden = !turni; $("pcSin").hidden = turni;
  pezzo("pcSinTab", t ? `${[["turni", "Turni"], ["abilita", "Abilità"]].map(([k, n]) => `<button type="button" data-sin="${k}" aria-pressed="${k === sinistra}">${n}</button>`).join("")}<span>Round ${t.round}</span>` : "");
}

/* ---------- le parti, al centro ---------- */
const PARTI = [["scheda", "Azioni"], ["magia", "Incantesimi"], ["zaino", "Zaino"], ["abilita", "Privilegi"]];
/** Le parti che ci sono adesso, con il loro nome: prima lo scontro, se se ne sta giocando uno. */
export const parti = () => [...(F.scontro() ? [["scontro", F.scontro()]] : []), ...PARTI.filter(([k]) => k !== "magia" || F.haMagia())];
const guardaStato = si => { $("vistaScheda").classList.toggle("con-stato", si); $("pcTab").querySelector("[data-stato]")?.setAttribute("aria-pressed", String(si)); };
/** Fa vedere condizioni, effetti e note: di solito sono a destra, nelle finestre strette stanno dietro la linguetta «Stato». */
export const apriStato = () => { if ($("pcTab").querySelector("[data-stato]")?.getClientRects().length) guardaStato(true); };
function schede() {
  const qui = F.sezione(); if (qui !== parte) { parte = qui; guardaStato(false); }
  pezzo("pcTab", `<nav aria-label="Parti della scheda">${parti().map(([k, n]) => `<button type="button" data-sez="${k}"${k === qui ? ` aria-current="page"` : ""}${k === "scontro" ? ` class="turno"` : ""}>${esc(n)}</button>`).join("")}<button type="button" class="solo-stretto" data-stato title="Condizioni, concentrazione, effetti e note">Stato</button></nav>
    ${F.scrive() ? `<div class="pc-riposi"><button type="button" data-fa="breve">Riposo breve</button><button type="button" data-fa="lungo">Riposo lungo</button></div>` : ""}`);
}
const CENTRO = { scheda: azioni, magia: incantesimi, zaino, abilita: privilegi };
function centro(D) {
  const sez = F.sezione(), f = CENTRO[sez]; $("pcCentro").hidden = !f; if (!f) { vista = sez; return; }
  $("pcMonete").hidden = sez !== "zaino"; $("pcCorpo").dataset.parte = sez;
  pezzo("pcCorpo", f(D));
  if (vista !== sez) { vista = sez; $("pcCentro").scrollTop = 0; }
}

/* sotto a una tabella, ciò che si è tolto e si può rimettere */
const tolti = (D, tipo) => { const v = D.via.filter(x => x.tipo === tipo); return v.length ? `<button type="button" class="pc-tolti" data-apri="via:${tipo}">${v.length === 1 ? `Tolto: ${esc(v[0].nome)}` : `${v.length} tolti: ${esc(v.map(x => x.nome).join(", "))}`}</button>` : ""; };

function azioni(D) {
  const { C, S, X } = D, att = tabellaAttacchi(X, S), ris = tabellaRisorse(C, S, X), mun = scorte(S, opzioni().munizioniInfinite), nota = C.atkNota ? C.atkNota(X.L) : "";
  const quanti = `${dato("num:attacchi", X.perAzione > 1 ? `${X.perAzione} per azione` : "uno per azione")}${dato("num:critico", `critico ${X.critMin >= 20 ? "con 20" : `${X.critMin}–20`}`)}`;
  /* le cariche della cosa con cui si attacca, sotto il suo nome: poche sono losanghe da toccare, tante (o quelle che ancora non contano) si leggono */
  const conta = c => !c ? "" : c.max <= 6 && !c.manca ? `<span class="tb-car">${pips(c.k, c.max)}</span>` : `<small>${diciCariche(c)}</small>`;
  const passo = (r, n) => `<button type="button" class="pc-passo" data-pool="${attr(r.k)}" data-n="${n}" data-max="${r.max}" aria-label="${n < 0 ? "Spendi" : "Riprendi"} ${Math.abs(n)}: ${attr(r.nome)}">${n < 0 ? "−" : "+"}${Math.abs(n)}</button>`;
  const turno = nelTurno(C, S, X, possibilita(datiTurno(C, S, opzioni()), { chiave: "scheda", reazione: true, vivi: [], pozioniBonus: opzioni().pozioniBonus }));
  return `<div class="pc-blocco">${titolo("Attacchi", quanti, aggiungi("atk", "un attacco"))}
    ${att.length ? tabella("tb-att", ["Nome", "Colpire", "Danni", "Tipo", "Note"], att.map(a => riga(`atk:${a.id}`, `${nome(`atk:${a.id}`, a.nome, `${a.magico ? `<span class="tb-piu">+${a.magico}</span>` : ""}${conta(a.cariche)}`)}<td class="num oro">${a.colpire}</td>${a.danni ? `<td class="num">${esc(a.danni)}${a.anche.map(x => `<small>${esc(x)}</small>`).join("")}</td>` : `<td class="tb-poco">nessuno</td>`}<td>${esc(a.tipo)}</td><td class="tb-testo">${esc(aiPunti(a.note))}</td>`)).join("")) : vuoto("Nessun attacco: con «Aggiungi» scrivi un'arma.")}
    ${nota ? `<p class="pc-nota">${esc(nota)}</p>` : ""}${tolti(D, "atk")}</div>
  ${mun.length ? `<div class="pc-blocco">${titolo("Munizioni")}${tabella("tb-mun", null, mun.map(m => riga(`mun:${m.id}`, `${nome(`mun:${m.id}`, m.nome)}<td class="tb-passi"><button type="button" class="pc-passo" data-mun="${attr(m.id)}" data-d="-1" aria-label="Togli una: ${attr(m.nome)}">−</button><b class="num">${m.n}</b><button type="button" class="pc-passo" data-mun="${attr(m.id)}" data-d="1" aria-label="Aggiungi una: ${attr(m.nome)}">+</button></td>`)).join(""))}</div>` : ""}
  <div class="pc-blocco">${titolo("Risorse", "le losanghe vuote sono disponibili", aggiungi("ris", "una risorsa"))}
    ${ris.length ? tabella("tb-ris", ["Nome", "Usi", "Torna", "Che cosa fa"], ris.map(r => riga(`ris:${r.k}`, `${nome(`ris:${r.k}`, r.nome)}<td class="tb-usi">${r.numeri ? `<b class="num">${r.restano}<small> di ${r.max}</small></b>${(r.max >= 10 ? [-5, -1, 1] : [-1, 1]).map(n => passo(r, n)).join("")}` : pips(r.k, r.max)}</td><td class="tb-poco">${esc(r.torna)}</td><td class="tb-testo">${esc(aiPunti(r.testo))}</td>`)).join("")) : vuoto("Niente da contare: con «Aggiungi» scrivi una cosa che ha degli usi.")}
    ${tolti(D, "ris")}</div>
  <div class="pc-blocco">${titolo(F.ctx.master ? "Nel suo turno" : "Nel tuo turno")}
    <div class="turno-col">${turno.map(g => { const mie = g.voci.filter(v => !v.comune), tutti = g.voci.filter(v => v.comune);
      return `<div><h3>${g.titolo}</h3>${mie.map(v => `<${v.apri ? `button type="button" data-apri="${attr(v.apri)}"` : "span"} class="turno-v" title="${attr(v.testo)}">${esc(v.nome)}${v.liv ? `<small>${v.liv}° livello</small>` : ""}</${v.apri ? "button" : "span"}>`).join("")}${tutti.length ? `<p>${tutti.map(v => `<span title="${attr(v.testo)}">${esc(v.nome)}</span>`).join(", ")}</p>` : ""}</div>`; }).join("")}</div></div>`;
}

function incantesimi(D) {
  const { C, S, X } = D, t = tabellaMagie(C, S, X);
  const classi = t.classi.map(c => `<div class="mg-classe"><h3>${esc(c.nome)}</h3><p>${dato(`num:magia|${c.id}`, `<b class="num oro">${c.colpire}</b> per colpire`)}${dato(`num:cd|${c.id}`, `<b class="num oro">CD ${c.cd}</b>`)}<span>${esc(c.quanti)}</span></p>
    ${F.scrive() ? `<button type="button" class="btn${c.manca ? " up" : ""}" data-inc="${attr(c.id)}">${c.manca ? "Scegli gli incantesimi" : "Cambia gli incantesimi"}</button>` : ""}</div>`).join("");
  const segni = v => [v.tempo, v.conc && "concentrazione", v.rituale && "rituale", v.pronto && "sempre pronto", v.classe].filter(Boolean).map(esc).join(" · ");
  const fa = v => v.fa === "attivo" ? `<span class="mg-attivo">attivo</span>`
    : v.fa === "lancia" ? `<button type="button" class="btn" data-lancia="${attr(v.nome)}" data-liv="${v.liv}"${v.conc ? " data-conc-l" : ""}>Lancia</button>`
    : v.fa === "usa" ? `<button type="button" class="btn" data-lancia-ogg="${attr(v.nome)}" data-da="${attr(v.ogg)}">${v.potere ? "Usa" : "Lancia"}</button>`
    : v.fa === "concentrati" ? `<button type="button" class="btn" data-conc="${attr(v.nome)}">Concentrati</button>` : "";
  const voce = v => riga(v.apri, `${nome(v.apri, v.nome, `<small>${segni(v)}</small>`)}<td class="tb-testo">${esc(aiPunti(v.testo))}</td><td class="tb-fa">${v.usi ? pips(v.usi.k, v.usi.max) : ""}${fa(v)}</td>`);
  const suo = v => voce({ ...v, tempo: [v.tempo, v.costa, v.cd != null && `CD ${v.cd}`, v.colpire != null && `${sg(v.colpire)} per colpire`].filter(Boolean).join(" · ") });
  const gruppo = (testa, accanto, righe) => `<div class="pc-blocco">${titolo(testa, accanto)}${righe}</div>`;
  const nessuno = (l, primo) => vuoto(!t.livelli.some(x => x.voci.length) && primo ? "Ancora nessun incantesimo: sceglili qui sopra." : `Nessun incantesimo di questo livello: gli slot servono ${C.punizione ? "anche per le punizioni o " : ""}per lanciare più in alto quelli che hai.`);
  return `<div class="mg-testa">${classi ? `<div class="mg-classi">${classi}</div>` : `<p class="pc-nota">${t.oggetti.length ? "Questi incantesimi vengono dagli oggetti." : "Questi incantesimi vengono da un dono o da un talento."}</p>`}${aggiungi("inc", "un incantesimo")}</div>
  ${t.livelli.map((l, i) => gruppo(esc(l.titolo), l.slot ? `${pips(l.slot.k, l.slot.max)}${dato("slot", `${l.slot.restano} slot su ${l.slot.max}`)}` : l.liv ? "" : "a volontà", l.voci.length ? tabella("tb-inc", null, l.voci.map(voce).join("")) : nessuno(l, !i))).join("")}
  ${t.oggetti.map(g => gruppo(dato(g.apri, esc(g.nome)), g.uso ? dato(g.apri, cariche(g.uso.restano, g.uso.max)) : "", tabella("tb-inc", null, g.voci.map(suo).join("")))).join("")}
  ${t.doni.length ? gruppo("Da doni e talenti", "", tabella("tb-inc", null, t.doni.map(suo).join(""))) : ""}${tolti(D, "inc")}`;
}

function zaino(D) {
  const { S, X } = D, z = tabellaZaino(S, D.C), puo = F.scrive();
  const spunta = (che, i, su, si, no) => puo ? `<button type="button" class="tb-spunta" data-fa="${che}:${i}" aria-pressed="${su}" aria-label="${su ? si : no}" title="${su ? si : no}">${losanga(su)}</button>` : su ? losanga(true) : "";
  const oggetto = r => riga(r.apri, `${nome(r.apri, r.nome, r.accanto ? `<small>${esc(aiPunti(r.accanto))}</small>` : "")}
    <td class="tb-testo">${r.testo ? `<span class="tb-due">${esc(aiPunti(r.testo))}</span>` : `<span class="tb-poco">${F.tenuto(r) ? "Il gruppo non sa che cos'è" : "Ancora da descrivere"}</span>`}</td>
    <td class="tb-mezzo">${r.puoSintonia ? spunta("sintonia", r.i, r.sintonia, `Togli la sintonia: ${attr(r.nome)}`, `Metti in sintonia: ${attr(r.nome)}`) : ""}</td>
    <td class="tb-mezzo">${r.indossa || r.addosso ? spunta("addosso", r.i, r.addosso, `Togli di dosso: ${attr(r.nome)}`, `Indossa: ${attr(r.nome)}`) : ""}</td>
    <td class="tb-passi">${puo ? `<button type="button" class="pc-passo" data-fa="quanti:${r.i}:-1"${r.n > (r.scorta ? 0 : 1) ? "" : " disabled"} aria-label="Uno in meno: ${attr(r.nome)}">−</button>` : ""}<b class="num">${r.n}</b>${puo ? `<button type="button" class="pc-passo" data-fa="quanti:${r.i}:1" aria-label="Uno in più: ${attr(r.nome)}">+</button>` : ""}</td>`);
  const daParte = (S.daParte || []).map(v => {
    const n = rigaZaino(v.t, []).nome, era = [v.indossato && "addosso", v.sintonia && "in sintonia", v.armi.length && "tra gli attacchi"].filter(Boolean);
    const dal = v.dal ? `dal ${new Date(v.dal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "";
    return `<tr><th scope="row">${esc(n)}<small>${esc(aiPunti([dal, era.length ? `era ${elencoNomi(era)}` : ""].filter(Boolean).join(" · ")))}</small></th><td class="tb-fa"><button type="button" class="btn" data-riprendi="${v.id}">Riprendi</button><button type="button" class="tb-x" data-scorda="${v.id}" aria-label="Togli per sempre ${attr(n)}">${icona("chiudi")}</button></td></tr>`;
  }).join("");
  const pezzi = pezziCa(X), ca = pezzi ? `<p class="pc-nota">${dato("num:ca", `CA ${X.ca}`)}: ${pezzi.map(([n, v]) => `${esc(n)} <b>${v}</b>`).join(", ")}.${puo && caScritta(S, X.voci) != null ? ` <button type="button" class="pc-dato" data-ca-mano>Torna alla CA scritta a mano (${S.ca})</button>` : ""}</p>` : "";
  return `${z.gruppi.length ? z.gruppi.map((g, i) => `<div class="pc-blocco">${titolo(g.titolo, i ? "" : `Sintonia ${z.sintonia.n} su ${z.sintonia.max}`, i ? "" : aggiungi("ogg", "un oggetto"))}
    ${tabella("tb-zaino", i ? null : ["Oggetto", "Che cos'è", "Sintonia", "Addosso", "Quanti"], g.righe.map(oggetto).join(""))}${i ? "" : ca}</div>`).join("")
    : `<div class="pc-blocco">${titolo("Nello zaino", "", aggiungi("ogg", "un oggetto"))}${vuoto("Lo zaino è vuoto. Con «Aggiungi» cerchi un oggetto e ne leggi la descrizione, o lo scrivi tu.")}</div>`}
  ${daParte ? `<div class="pc-blocco">${titolo("Da parte", "non contano nei numeri")}${tabella("tb-parte", null, daParte)}</div>` : ""}`;
}

function privilegi(D) {
  const { C, S, X } = D, lv = F.livello(), scelte = elencoScelte(lv.daFare, F.scrive());
  return `<div class="priv-due"><div>
      ${scelte ? `<div class="pc-blocco">${titolo("Da scegliere")}<div class="pc-righe">${scelte}</div></div>` : ""}
      <div class="pc-blocco">${titolo("Privilegi e tratti", "", aggiungi("priv", "un privilegio"))}${C.gruppiPrivilegi(X.L, X, S).map((g, i) => `<h3 class="priv-da"><button type="button" data-apri="gru:${attr(g.id)}">${esc(g.titolo)}${icona("destra")}</button></h3><div class="pc-righe">${g.voci.map(([t, p], j) => `<button type="button" class="priv-voce" data-apri="priv:${i}.${j}"><b>${esc(t)}</b><span>${esc(p)}</span></button>`).join("")}</div>`).join("")}${tolti(D, "priv")}${lv.righe.length || lv.puoAnnullare ? `<p class="pc-nota priv-fondo">${lv.righe.length ? `<button type="button" class="pc-dato" data-apri="scelte">Rivedi le scelte</button>` : ""}${lv.puoAnnullare ? ANNULLA_LIV : ""}</p>` : ""}</div>
    </div><div>
      <div class="pc-blocco">${titolo("Competenze", "", aggiungi("kv", "una competenza o una lingua"))}${C.kv.length ? `<div class="pc-righe">${C.kv.map(([a, b], i) => `<button type="button" class="priv-kv" data-apri="kv:${i}"><small>${esc(a)}</small><span>${esc(b)}</span></button>`).join("")}</div>` : vuoto("Lingue, strumenti, armature: con «Aggiungi» le scrivi tu.")}</div>
    </div></div>`;
}

/* ---------- a destra ---------- */
function adesso({ S, X }) {
  const { aperte, durata } = F.condizioni(), puo = F.scrive(), dur = S.durate || {}, chip = c => `<button type="button" class="chip${S.conds.includes(c) ? " on" : ""}" data-c="${c}" aria-pressed="${S.conds.includes(c)}">${c}</button>`;
  const mie = spiega({ conds: S.conds }), ind = spiega({ exh: S.exh })[0], eff = (S.effetti || []).filter(e => !e.mano), mano = (S.effetti || []).filter(e => e.mano);
  const attive = S.conds.map(c => { const x = mie.find(y => y.nome === c); return `<div class="ad-cond"><b>${c}${dur[c] ? `<small>${dur[c]} round</small>` : ""}</b>${puo ? `<button type="button" class="tb-x" data-cond-via="${c}" aria-label="Togli ${c}">${icona("chiudi")}</button>` : ""}${x ? `<p>${esc(x.testo)}</p>` : ""}</div>`; }).join("");
  const perQuanto = durata ? `<div class="ad-durata"><span>${esc(durata)}: per quanto?</span>${[[0, "Senza durata"], [1, "Fino al suo prossimo turno"], [10, "1 minuto (10 round)"]].map(([n, t]) => `<button type="button" class="btn" data-dur="${n}">${t}</button>`).join("")}</div>` : "";
  pezzo("pcAdesso", `<div class="ad">${titolo("Condizioni", "", puo ? (aperte ? `<button type="button" class="pc-piu" data-cond-apri aria-expanded="true">Chiudi l'elenco</button>` : piu(`data-cond-apri aria-expanded="false"`, "Aggiungi una condizione")) : "")}
      ${aperte ? `<div class="chips">${CONDS.map(chip).join("")}</div>` : ""}${perQuanto}${attive || (aperte ? "" : vuoto("Nessuna."))}</div>
    <div class="ad">${titolo("Concentrazione")}${S.conc ? `<div class="ad-riga"><b class="oro">${esc(S.conc)}</b><button type="button" class="pc-dato" data-conc-fine>Termina</button></div>` : vuoto("Nessun incantesimo in corso.")}</div>
    <div class="ad">${titolo("Effetti in corso", "", aggiungi("eff", "un effetto"))}
      ${eff.map(e => rigaEffetto(F.ctx, e)).join("")}${mano.length ? `<div class="eff-riga"><button type="button" class="riga-t apre" data-apri="mano"><b>${mano.length === 1 ? "Un numero corretto a mano" : `${mano.length} numeri corretti a mano`}</b><small>${esc(mano.map(descrivi).join(" · "))}</small></button></div>` : ""}
      ${eff.length || mano.length ? "" : vuoto("Un bonus, una pozione, una maledizione: finché li segni qui i numeri li contano.")}</div>
    <div class="ad ad-due"><div class="ad-riga"><span>Indebolimento</span><span class="tb-passi"><button type="button" class="pc-passo" data-exh="-1" aria-label="Riduci indebolimento"${S.exh ? "" : " disabled"}>−</button><b class="num">${S.exh}</b><button type="button" class="pc-passo" data-exh="1" aria-label="Aumenta indebolimento"${S.exh < 6 ? "" : " disabled"}>+</button></span></div>${ind ? `<p>${esc(ind.testo)}</p>` : ""}
      ${X.res.length ? `<div class="ad-riga"><span>Resistenze</span>${dato("res", esc(X.res.map(r => r.toLowerCase()).join(", ")))}</div>` : ""}</div>`);
}

/* ---------- la cosa aperta: la sua riga resta accesa ---------- */
/** La chiama js/scheda.js quando apre la pagina di una cosa (se si apre qui accanto: una finestra al centro non accende niente). */
export function cosaAperta(che) { aperta = document.body.classList.contains("pannello-aperto") ? che : ""; segnaAperta(); }
function segnaAperta() {
  document.querySelectorAll("#vistaScheda .pc [data-apri]").forEach(el => {
    const su = !!aperta && el.dataset.apri === aperta && !el.matches(".pc-dato, .pc-piu, .tb-nome");
    if (su !== el.hasAttribute("data-aperta")) el.toggleAttribute("data-aperta", su);
  });
}
/* chiusa la pagina con Esc o con la ×, il fuoco torna sulla riga da cui si era partiti (non se al suo posto se n'è aperta un'altra) */
function tornaAllaRiga(che) {
  if (!che || aperta || !$("passi").hidden || (document.activeElement && document.activeElement !== document.body)) return;
  const b = [...document.querySelectorAll("#vistaScheda .pc button[data-apri]")].find(x => x.dataset.apri === che && x.getClientRects().length); if (b) b.focus({ preventScroll: true });
}
/* le frecce passano da una riga all'altra; se la pagina di una cosa è aperta, mostra quella su cui si arriva */
function tastiRighe(e) {
  const verso = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!verso || e.metaKey || e.ctrlKey || e.altKey) return;
  const b = e.target.closest(".tb-nome, .ab-riga, .priv-voce, .priv-kv"), casa = b && b.closest("#pcCorpo, #pcSin"); if (!casa) return;
  const v = [...casa.querySelectorAll(".tb-nome, .ab-riga, .priv-voce, .priv-kv")], n = v[v.indexOf(b) + verso]; if (!n) return;
  e.preventDefault(); n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" });
  if (aperta) n.click();
}

/* ---------- i comandi che ci sono solo qui ---------- */
function clic(e) {
  const via = e.target.closest("[data-cond-via]"); if (via) return F.togliCondizione(via.dataset.condVia);
  const sin = e.target.closest("[data-sin]"); if (sin) { sinistra = sin.dataset.sin; return colonna(); }
  if (e.target.closest("[data-stato]")) return guardaStato(true);
  const sez = e.target.closest("#pcTab [data-sez]"); if (sez) { guardaStato(false); if (sez.dataset.sez === F.sezione()) $("pcCentro").scrollTo({ top: 0, behavior: "smooth" }); return F.vaiA(sez.dataset.sez); }
  const b = e.target.closest("[data-fa]"); if (!b || b.disabled) return;
  const [che, i, d] = b.dataset.fa.split(":"), { ctx } = F;
  if (che === "breve" || che === "lungo") F.riposa(che);
  else if (che === "massimo") F.apriMassimo();
  else if (che === "sali") F.sali();
  else if (che === "primo") F.sali(true);
  else if (che === "scelte") F.primaScelta();
  else if (che === "annullaLiv") F.annullaLivello(b);
  else if (che === "sintonia") {
    const t = ctx.S.inv[+i], max = tabellaZaino(ctx.S, ctx.C).sintonia.max, q = cambiaSintonia(ctx.S.attuned || [], t, max), n = rigaZaino(t, []).nome;
    if (q.esito === "piena") ctx.avvisa(`Hai già ${max} ${max === 1 ? "oggetto" : "oggetti"} in sintonia: prima toglila a un altro.`, 4500);
    else F.cambia({ attuned: q.inSintonia }, q.esito === "messa" ? `In sintonia: ${n}` : `Sintonia tolta: ${n}`);
  } else if (che === "addosso") { const q = indossaOggetto(ctx.S, +i); F.cambia(q.campi, q.messo ? `Addosso: ${q.nome}` : `Tolto di dosso: ${q.nome}`); }
  else if (che === "quanti") ctx.salva(cambiaQuanti(ctx.S, +i, +d).campi);
}

/* ---------- le cose che stanno sia sul telefono sia qui, e sono una sola ---------- */
/** Le cinque monete e le note di sessione cambiano casa quando la finestra passa dal telefono al computer: gli elementi sono gli stessi. */
let casa = null;   // dove stanno sul telefono
export function sistemaCondivisi(suPc) {
  const cose = [[$("purse"), $("pcMonete")], [$("notes"), $("pcNote")]];
  if (!casa) casa = cose.map(([el]) => { const segno = document.createComment(""); el.before(segno); return segno; });
  cose.forEach(([el, pc], i) => suPc ? pc.appendChild(el) : casa[i].after(el));
}
