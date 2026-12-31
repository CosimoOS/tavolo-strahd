/* Il Tavolo: la casa del master. Uno stendardo steso per personaggio, con PF, CA, Percezione passiva e come sta; il colore si ritira verso
   l'asta con i punti ferita. Se ne sceglie uno e si segnano danni, cure e condizioni senza aprirne la scheda: sul computer accanto, sul
   telefono in un foglio. Chi è in congedo resta in fondo, corto. In cima i livelli e i numeri di tutti a confronto (sul telefono, sotto),
   e gli avvisi: ciò che aspetta il master, solo quando c'è. I pezzi: js/pagine/gruppo.js. I livelli: js/regole/livelli.js. */
import { opzioni, suOpzioni } from "./campagna.js";
import { concedi, revoca, inAttesa, indietro, porta, viaFino, fraseIndietro } from "./regole/livelli.js";
import { gruppoAttuale, PERSONAGGI, suGruppo } from "./personaggi/index.js";
import { alCambioSchermo, invito, suComputer, tieniPosto } from "./schermo.js";
import { finestra, finestraAperta, lasciando } from "./passi.js";
import { avvisiMaster, inVista, numeriGruppo } from "./regole/tavolo.js";
import { apriConsegna, daVedere } from "./consegne.js";
import { apriCongedo } from "./gruppo.js";
import { apriDi, ctxDi } from "./scheda.js";
import { metti } from "./disegno/morph.js";
import { esc, FR, ico, interr, stemma, testa, tinte } from "./disegno/pezzi.js";
import { avviaGruppoMaster, campo, campoVisibile, chiGiocaPg, classeDi, comeStaPg, restanoPg, salvezze, tesi } from "./pagine/gruppo.js";
import { toccaScheda } from "./regole/losanghe.js";

const $ = id => document.getElementById(id);
let D = { riepilogo: () => null, schede: () => [], apriScheda: () => {}, apriPg: () => {}, nuovoPersonaggio: () => {}, vai: () => {}, scontro: () => null, salvaSalite: async () => {}, tornaIndietro: () => null };
let scelto = null, sal = null;   // il personaggio scelto; chi sta per salire di livello
let tuttiAvvisi = false;   // gli avvisi oltre i primi, aperti con «Altri 3 avvisi»
let armato = null, tArmato = null;   // il personaggio che al secondo tocco torna indietro di un livello, e il tempo per farlo
export function avviaTavolo(dati) { D = { ...D, ...dati }; scelto = null; tuttiAvvisi = false; avviaGruppoMaster(D); }
/** Ci si arriva dal menu: si disegna sempre, anche se la pagina diventa visibile un attimo dopo (altrimenti resterebbe quella di prima). */
export function mostraTavolo() { metti($("vistaTavolo"), pagina()); }
/** È cambiato qualcosa mentre la si guarda; se si è altrove ci pensa mostraTavolo quando si torna. */
export const ridisegnaTavolo = () => disegna();
const gruppo = () => D.schede().map(D.riepilogo).filter(Boolean);
const congedati = () => { const g = gruppoAttuale(); return Object.keys(g.personaggi).filter(k => g.personaggi[k].congedo && PERSONAGGI[k]); };

/* ---------- la pagina ---------- */
const lavora = r => `<div class="lavora">${campo(`pg:${r.id}`)}${comeStaPg(r.id, 2)}${restanoPg(r.id)}${salvezze(r)}</div>`;
function banda(r) {
  const chi = chiGiocaPg(r.id);
  return `<div class="banda" data-mk="b-${esc(r.id)}"><header><div><h2>${esc(r.nome)}</h2><p class="poco">${esc(classeDi(r))}${chi ? `, gioca ${esc(chi)}` : ""}</p></div><span><button type="button" class="b piccolo" data-tav-congeda="${esc(r.id)}">Congeda</button><button type="button" class="b piccolo" data-tav-scheda="${esc(r.id)}">Apri la scheda</button></span></header>${lavora(r)}</div>`;
}
/* sul telefono il master si tocca in cima, come sul computer il suo stendardo: chi sei, un'altra campagna, uscire */
const chiSono = () => suComputer() ? "" : `<button type="button" class="chi-sono" data-conto aria-label="Chi sei: cambia profilo o campagna">${stemma("dm", { piena: true })}</button>`;
/* ciò che aspetta il master: lo stemma di chi riguarda, che cos'è, e il tocco lo apre. Senza niente la pagina comincia dagli stendardi */
function avvisi(l) {
  const v = avvisiMaster({ consegne: daVedere(), attesa: salgono(l).map(id => l.find(r => r.id === id)) }), { ora, altri } = inVista(v, tuttiAvvisi);
  if (v.length <= 3) tuttiAvvisi = false;
  return v.length ? `<ul class="avvisi" aria-label="Avvisi">${ora.map(a => `<li data-mk="${a.fa}-${esc(a.k)}"><button type="button" class="avviso-m" data-tav-avviso="${a.fa}" data-k="${esc(a.k)}">${stemma((D.riepilogo(a.k) || {}).stemma || "dm", { piatto: true })}<span><b>${a.fa === "livelli" ? esc(a.titolo) : a.titolo}</b><small>${esc(a.sotto)}</small></span>${FR}</button></li>`).join("")}${
    altri ? `<li data-mk="altri"><button type="button" class="avviso-m altri" data-tav-altri><b>Altri ${altri} avvisi</b>${ico("giu", "freccia")}</button></li>` : ""}</ul>` : "";
}
const vuoto = via => `${testa("Tavolo", chiSono())}${avvisi([])}<div class="vuota" style="padding-top:clamp(40px,14cqh,120px)"><h2>Il tavolo è vuoto</h2><p class="sotto">I personaggi li crei tu, oppure ognuno crea il suo: appena c'è, lo vedi steso qui.</p><button type="button" class="b pieno" data-tav-nuovo>Nuovo personaggio</button></div>${via.length ? tesi([], via, null) : ""}`;
function html() {
  const l = gruppo(), via = congedati(); if (!l.length) return vuoto(via);
  const pc = suComputer(); if (!l.some(r => r.id === scelto)) scelto = l[0].id;
  const r = pc && l.find(x => x.id === scelto);
  const fai = `<div class="azioni"><button type="button" class="b" data-tav-livelli>Fai salire di livello</button><button type="button" class="b" data-tav-confronta>Confronta i numeri</button></div>`;
  return pc ? `${testa("Tavolo", fai)}${avvisi(l)}<div class="tavola">${tesi(l, via, scelto)}${banda(r)}</div>` : `${testa("Tavolo", chiSono())}${avvisi(l)}${tesi(l, via, null)}${fai}`;
}
const pagina = () => `<div class="pag">${html()}</div>`;
function disegna() {
  const el = $("vistaTavolo"); if (!el || el.hidden) return;
  metti(el, pagina());
}
const salgono = l => opzioni().salitaLibera ? [] : inAttesa(opzioni().salite, l.map(r => ({ id: r.id, livello: r.livello, finoAl: r.finoAl })));

/* ---------- i fogli ---------- */
const isola = (h, att = "") => `<div class="app isola argento" style="${tinte("dm")}" ${att}>${h}</div>`;
/** Sul telefono: lo stesso che sul computer sta accanto agli stendardi. */
export function apriPersonaggio(k) {
  const vedi = () => { const r = D.riepilogo(k); if (!r) return f.chiudi(); const chi = chiGiocaPg(k), y = document.querySelector("#passi .passi-corpo"), n = y && y.querySelector("[data-campo] input"), scritto = n ? n.value : "", col = n && n === document.activeElement;
    f.mostra(isola(`<div class="ste-t"><div class="ste-g">${stemma(r.stemma, { piena: true })}</div><div><h2>${esc(r.nome)}</h2><p class="poco">${esc(classeDi(r))}${chi ? `, gioca ${esc(chi)}` : ""}</p><p class="poco">${r.hp} PF su ${r.max}${r.temp ? ` e ${r.temp} temporanei` : ""}, CA ${r.ca}</p></div></div><div class="lavora">${campo(`pg:${k}`)}${comeStaPg(k)}${restanoPg(k)}${salvezze(r)}</div>
      <div class="coppia"><button type="button" class="b" data-tav-congeda="${esc(k)}">Congeda</button><button type="button" class="b pieno" data-tav-scheda="${esc(k)}">Apri la scheda</button></div>`), { nuovoPasso: primo });
    if (scritto || col) { const i = document.querySelector("#passi [data-campo] input"); i.value = scritto; if (col) i.focus({ preventScroll: true }); } primo = false; };
  let primo = true;
  const f = finestra({ chiave: "cosa", titolo: D.riepilogo(k).nome, rinfresca: vedi, onClick: e => {
    const a = e.target.closest("[data-apri]"), p = e.target.closest(".pip[data-k]");
    if (a) { const [che, di] = a.dataset.apri.split("@"); return apriDi(di, che); }
    if (p) { const c = ctxDi(k); c.salva(toccaScheda(c.S, p.dataset.k, +p.closest(".pips").dataset.max, +p.dataset.i, true)); return vedi(); }
    comandi(e);
  } });
  vedi();
}
function apriConfronto() {
  const l = gruppo(), col = numeriGruppo(l), gruppi = [["", ["ca", "ini", "vel"]], ["Prove passive", ["percezione", "indagare", "intuizione"]], ["Tiri salvezza", col.filter(c => c.insieme === "Tiri salvezza").map(c => c.k)]];
  const f = finestra({ chiave: "cosa", titolo: "I numeri del gruppo" });
  f.mostra(isola(`<h2>I numeri del gruppo</h2><p class="poco">In chiaro il più alto.</p>${gruppi.map(([t, k]) => { const c = k.map(x => col.find(y => y.k === x)).filter(Boolean); return `<div class="d-voci">${t ? `<h3>${t}</h3>` : ""}</div><table class="confronta"><thead><tr><th><span class="sr">Personaggio</span></th>${c.map(x => `<th scope="col" title="${esc(x.nome)}">${x.sigla === "Velocità" ? "Vel." : x.sigla}</th>`).join("")}</tr></thead><tbody>${l.map((r, j) => `<tr><th scope="row"><span>${c.length > 5 ? "" : stemma(r.stemma)}${esc(r.nome)}</span></th>${c.map(x => `<td class="${x.valori[j].meglio ? "meglio" : ""}">${esc(String(x.valori[j].testo).replace(/\s*m$/, ""))}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }).join("")}`));
}
/* I livelli li concede il master: sceglie chi sale, e sui loro telefoni si apre il passaggio di livello.
   Finché non hanno fatto le loro scelte restano «in attesa», e il via si può togliere. */
let L = null;   // il foglio dei livelli, quando è aperto
function apriLivelli() {
  sal = new Set(); armato = null;
  L = finestra({ chiave: "cosa", titolo: "Livelli", rinfresca: () => vediLivelli(false), onChiudi: () => { L = null; }, onClick: toccoLivelli });
  vediLivelli();
}
function vediLivelli(nuovoPasso = true) {
  if (!L || (!nuovoPasso && !L.aperta)) return;   // appena chiesta non risulta ancora aperta: la apre questo primo disegno
  const g = gruppo(), o = opzioni(), schede = g.map(r => ({ id: r.id, livello: r.livello, finoAl: r.finoAl })), attesa = salgono(g), nome = id => g.find(r => r.id === id).nome;
  if (o.salitaLibera) return L.mostra(isola(`<h2>Livelli</h2><p class="sotto">I giocatori salgono di livello da soli: lo hai deciso in Campagna, tra le regole del tavolo.</p>`), { nuovoPasso });
  /* chi parte più in alto del 1° (deciso quando è nato) sta ancora salendo da sé: il via non si toglie da qui */
  const daSoli = schede.filter(s => !attesa.includes(s.id) && s.livello < viaFino(o.salite, s.id, s.finoAl)), dietro = indietro(schede, o.salite), torna = g.filter(r => r.tornaA != null);
  L.mostra(`${isola(`<h2>Fai salire di livello</h2><p class="sotto">Accendi chi sale, poi dai il via: sul suo telefono si apre il passaggio di livello.</p>
    <div style="margin-top:14px">${g.map(r => { const su = Math.min(20, viaFino(o.salite, r.id, r.livello) + 1); return `<div class="regola"><div><h3>${esc(r.nome)}</h3><p>${r.livello >= 20 ? "è già al 20°" : `dal livello ${r.livello} al ${su}`}</p></div>${r.livello >= 20 ? "" : interr(`data-sal="${esc(r.id)}"`, sal.has(r.id), `${r.nome} sale di livello`)}</div>`; }).join("")}</div>
    ${attesa.length ? `<div class="d-voci"><h3>Devono ancora salire</h3><div class="chips">${attesa.map(id => `<button type="button" class="chip" data-liv-togli="${esc(id)}" aria-label="Togli il via a ${esc(nome(id))}">${esc(nome(id))}${ico("chiudi")}</button>`).join("")}</div><p class="cosa">${invito("Tocca un nome per togliergli il via.")}</p></div>` : ""}
    ${daSoli.map(s => `<p class="cosa">${esc(nome(s.id))} sta salendo fino al ${s.finoAl}: è il livello scelto quando è nato il personaggio.</p>`).join("")}
    ${dietro.chi.length ? `<p class="cosa">${esc(fraseIndietro(dietro.chi.map(id => ({ nome: nome(id), livello: g.find(r => r.id === id).livello })), dietro.gruppo))}</p><button type="button" class="b" style="margin-top:12px" data-liv-raggiungi>${dietro.chi.length === 1 ? "Portalo" : "Portali"} al ${dietro.gruppo}°</button>` : ""}
    ${torna.length ? `<div class="d-voci"><h3>Un errore? Torna indietro di un livello</h3><div class="chips">${torna.map(r => `<button type="button" class="chip" aria-pressed="${armato === r.id}" data-liv-indietro="${esc(r.id)}">${armato === r.id ? `${invito("Tocca di nuovo")}: torna al ${r.tornaA}` : `${esc(r.nome)}: al ${r.tornaA}`}</button>`).join("")}</div></div>` : ""}`)}
    <div class="fondo"><button type="button" class="btn up" data-liv-ok${sal.size ? "" : " disabled"}>Dai il via</button></div>`, { nuovoPasso });
}
function toccoLivelli(e) {
  const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset, g = gruppo(), o = opzioni();
  if (d.sal) sal.has(d.sal) ? sal.delete(d.sal) : sal.add(d.sal);
  else if ("livOk" in d) { const scelti = g.filter(r => sal.has(r.id)).map(r => ({ id: r.id, livello: r.livello })); sal = new Set(); D.salvaSalite(concedi(o.salite, scelti)); return L.chiudi(); }
  else if ("livRaggiungi" in d) { const x = indietro(g.map(r => ({ id: r.id, livello: r.livello, finoAl: r.finoAl })), o.salite); if (x.chi.length) D.salvaSalite(porta(o.salite, x.chi, x.gruppo)); }
  else if (d.livTogli) D.salvaSalite(revoca(o.salite, d.livTogli), `Tolto il via a ${(g.find(r => r.id === d.livTogli) || {}).nome || "chi doveva salire"}`);
  else if (d.livIndietro) {   /* due tocchi, per non farlo per sbaglio */
    clearTimeout(tArmato);
    if (armato === d.livIndietro) { armato = null; D.tornaIndietro(d.livIndietro); }
    else { armato = d.livIndietro; tArmato = setTimeout(() => { armato = null; vediLivelli(false); }, 4000); }
  } else return;
  tieniPosto($("passi"), () => vediLivelli(false));
}

/* ---------- i comandi ---------- */
function comandi(e) {
  const q = a => e.target.closest(`[data-tav-${a}]`), c = q("congeda"), s = q("scheda");
  if (c) return lasciando(() => { const f = finestraAperta(); if (f) f.chiudi(true); apriCongedo(c.dataset.tavCongeda); });
  if (s) return lasciando(() => { const f = finestraAperta(); if (f) f.chiudi(true); D.apriScheda(s.dataset.tavScheda); });
}
document.addEventListener("click", e => {
  const el = $("vistaTavolo"); if (!el || el.hidden || !el.contains(e.target)) return;
  const pg = e.target.closest("[data-tav-pg]"), via = e.target.closest("[data-congedato]");
  if (pg) { const k = pg.dataset.tavPg; if (!suComputer()) return apriPersonaggio(k); if (!e.detail && scelto === k) return D.apriScheda(k); scelto = k; return disegna(); }
  if (via) return D.apriPg(via.dataset.congedato);
  const av = e.target.closest("[data-tav-avviso]");
  if (av) return lasciando(() => av.dataset.tavAvviso === "consegna" ? apriConsegna(av.dataset.k) : apriLivelli());
  if (e.target.closest("[data-tav-altri]")) { tuttiAvvisi = true; return disegna(); }
  if (e.target.closest("[data-tav-nuovo]")) return D.nuovoPersonaggio();
  if (e.target.closest("[data-tav-livelli]")) return lasciando(apriLivelli);
  if (e.target.closest("[data-tav-confronta]")) return lasciando(apriConfronto);
  comandi(e);
});
/* le frecce passano da uno stendardo all'altro, anche mentre si segna un danno (il campo si riapre su quello nuovo) */
document.addEventListener("keydown", e => {
  const verso = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key], t = e.target; if (!verso || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !suComputer() || $("vistaTavolo").hidden || document.body.classList.contains("passi-aperta")) return;
  const dalCampo = !!t.closest("#vistaTavolo [data-campo]"); if ((dalCampo && t.value) || (!dalCampo && !(t === document.body && /Left|Right/.test(e.key)) && !t.closest("#vistaTavolo .tesi"))) return;   // su e giù, dalla pagina, la fanno scorrere
  const l = gruppo(), n = l[l.findIndex(r => r.id === scelto) + verso]; if (!n) return;
  e.preventDefault(); scelto = n.id; disegna();
  if (dalCampo) { const f = campoVisibile(); if (f) f.querySelector("input").focus({ preventScroll: true }); } else document.querySelector(`[data-tav-pg="${CSS.escape(n.id)}"]`).focus({ preventScroll: true });
});
/* le schede cambiano (PF, condizioni) o il gruppo: il Tavolo e i suoi fogli si aggiornano da soli */
["schede:cambiate", "scontro:cambiato"].forEach(ev => document.addEventListener(ev, disegna));
document.addEventListener("schede:cambiate", () => { const f = finestraAperta(); if (f && f.rinfresca && f.chiave === "cosa") queueMicrotask(() => { if (f.aperta) f.rinfresca(); }); });
suOpzioni(() => { disegna(); vediLivelli(false); }); suGruppo(disegna); alCambioSchermo(disegna);
