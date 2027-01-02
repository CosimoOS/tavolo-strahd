/* Il Tavolo: la casa del master. In cima gli avvisi: ciò che lo aspetta, solo quando c'è. Poi uno stendardo steso per personaggio, con il cuore,
   lo scudo, la Percezione passiva e come sta; il colore si ritira verso l'asta con i punti ferita. Toccando il cuore si segnano danni e cure,
   toccando il resto si vede tutto di lui senza aprirne la scheda: sul computer accanto, sul telefono in un foglio. Chi è in congedo resta in
   fondo, corto. Sotto, le cose che si fanno a tutto il gruppo (js/insieme.js), i livelli e i numeri di tutti a confronto: sul telefono medaglioni
   d'argento, sul computer una fila di pulsanti sempre in vista. I pezzi: js/pagine/gruppo.js. I livelli: js/regole/livelli.js. */
import { opzioni, suOpzioni } from "./campagna.js";
import { concedi, revoca, inAttesa, indietro, porta, viaFino, fraseIndietro } from "./regole/livelli.js";
import { gruppoAttuale, PERSONAGGI, suGruppo } from "./personaggi/index.js";
import { alCambioSchermo, invito, suComputer, tieniPosto } from "./schermo.js";
import { finestra, finestraAperta, lasciando } from "./passi.js";
import { avvisiMaster, inVista, numeriGruppo, puntoTavolo } from "./regole/tavolo.js";
import { apriConsegna, daVedere } from "./consegne.js";
import { proposteDaLeggere } from "./diario.js";
import { apriAddio, apriCongedo } from "./gruppo.js";
import { caduto } from "./regole/gruppo.js";
import { apriDi, ctxDi } from "./scheda.js";
import { metti } from "./disegno/morph.js";
import { cuore, esc, FR, FREGIO, ico, interr, lista, medaglio, riga, scudo, stemma, testa, tinte } from "./disegno/pezzi.js";
import { rinfresca } from "./cose/pagina.js";
import { apriDanni, apriIspirazione, apriRiposo, avviaInsieme } from "./insieme.js";
import { inGriglia } from "./pagine/gioco.js";
import { applicaPg, avviaGruppoMaster, chiGiocaPg, classeDi, comeStaPg, restanoPg, salvezze, statoRisorse, tesi } from "./pagine/gruppo.js";
import { toccaScheda } from "./regole/losanghe.js";

const $ = id => document.getElementById(id);
let D = { riepilogo: () => null, schede: () => [], apriScheda: () => {}, apriPg: () => {}, nuovoPersonaggio: () => {}, vai: () => {}, scontro: () => null, salvaSalite: async () => {}, tornaIndietro: () => null };
let scelto = null, sal = null;   // il personaggio scelto; chi sta per salire di livello
let tuttiAvvisi = false;   // gli avvisi oltre i primi, aperti con «Altri 3 avvisi»
let armato = null, tArmato = null;   // il personaggio che al secondo tocco torna indietro di un livello, e il tempo per farlo
export function avviaTavolo(dati) { D = { ...D, ...dati }; scelto = null; tuttiAvvisi = false; avviaGruppoMaster(D); avviaInsieme(gruppo); }
/** Ci si arriva dal menu: si disegna sempre, anche se la pagina diventa visibile un attimo dopo (altrimenti resterebbe quella di prima). */
export function mostraTavolo() { metti($("vistaTavolo"), pagina()); }
/** È cambiato qualcosa mentre la si guarda; se si è altrove ci pensa mostraTavolo quando si torna. */
export const ridisegnaTavolo = () => disegna();
const gruppo = () => D.schede().map(D.riepilogo).filter(Boolean);
const congedati = () => { const g = gruppoAttuale(); return Object.keys(g.personaggi).filter(k => g.personaggi[k].congedo && !caduto(g, k) && PERSONAGGI[k]); };

/* ---------- la pagina ---------- */
/* quello che si fa a tutti insieme. Durante uno scontro non ci si riposa: il medaglione resta al suo posto, spento, e dice perché */
const INSIEME = { breve: ["fiamma", "Riposo breve", () => apriRiposo("breve")], lungo: ["luna", "Riposo lungo", () => apriRiposo("lungo")], ispirazione: ["stella", "Ispirazione", apriIspirazione],
  danni: ["cuore", "Danni e cure", apriDanni], livelli: ["gradi", "Livelli", () => apriLivelli()], numeri: ["bilancia", "Numeri a confronto", () => apriConfronto()] };
/** Per la ricerca: le cose che si fanno a tutto il gruppo e che in questo momento si possono fare. */
export const perTutti = () => gruppo().length ? Object.entries(INSIEME).filter(([k]) => k !== "numeri" && !(D.scontro() && (k === "breve" || k === "lungo"))).map(([k, [, nome, fai]]) => ({ k, nome, fai: () => lasciando(fai) })) : [];
function insieme(pc) {
  const lotta = !!D.scontro();
  const voci = Object.entries(INSIEME).map(([k, [f, nome]]) => { const no = lotta && (k === "breve" || k === "lungo"), att = `${no ? ` disabled data-perche="Durante uno scontro non ci si riposa"` : ""} data-tav-insieme="${k}"`;
    return pc ? `<button type="button" class="b"${att}>${k === "numeri" ? "Confronta" : nome}</button>` : `<button type="button" class="potere"${att}>${medaglio(f, "luna")}<b>${nome}</b></button>`; });
  return pc ? `<section class="insieme" data-mk="insieme"><h2 class="filo-t">Tutto il gruppo</h2><div class="fila-g">${voci.join("")}</div></section>` : `<section class="insieme" data-mk="insieme"><header><h2>Tutto il gruppo</h2></header>${inGriglia(voci)}</section>`;
}
/* uno per riga, un numero per colonna, in chiaro il più alto. gruppi: quali colonne stanno insieme */
const NUMERI = [["", ["ca", "ini", "vel"]], ["Prove passive", ["percezione", "indagare", "intuizione"]], ["Tiri salvezza", ["for", "des", "cos", "int", "sag", "car"].map(k => `ts-${k}`)]];
const sigla = c => c.k === "vel" ? "Vel." : c.sigla, valore = x => esc(String(x.testo).replace(/\s*m$/, ""));
const righeNumeri = (l, c, conStemma) => `<tbody>${l.map((r, j) => `<tr><th scope="row"><span>${conStemma ? stemma(r.stemma) : ""}${esc(r.nome)}</span></th>${c.map(x => `<td class="${x.valori[j].meglio ? "meglio" : ""}">${valore(x.valori[j])}</td>`).join("")}</tr>`).join("")}</tbody>`;
/* accanto agli stendardi, solo ciò che riguarda chi si è scelto */
function banda(r) {
  const chi = chiGiocaPg(r.id), id = esc(r.id), nome = esc(r.nome);
  return `<section class="banda" data-mk="b-${id}" aria-label="${nome}"><header>${stemma(r.stemma, { piena: true })}<div><h2>${nome}</h2><p class="poco">${esc(classeDi(r))}${chi ? `, gioca ${esc(chi)}` : ""}</p></div><button type="button" class="b tondo" popovertarget="altro-pg" aria-label="Altro su ${nome}">${ico("puntini")}</button><div id="altro-pg" class="menu-p" popover><button type="button" popovertarget="altro-pg" popovertargetaction="hide" data-tav-congeda="${id}">Congeda ${nome}</button></div><button type="button" class="b pieno" data-tav-scheda="${id}">Apri la scheda</button></header>${statoRisorse(r.id)}</section>`;
}
/* sul telefono il master si tocca in cima, come sul computer il suo stendardo: chi sei, un'altra campagna, uscire */
const chiSono = () => suComputer() ? "" : `<button type="button" class="chi-sono" data-conto aria-label="Chi sei: cambia profilo o campagna">${stemma("dm", { piena: true })}</button>`;
/* ciò che aspetta il master: lo stemma di chi riguarda, che cos'è, e il tocco lo apre. Senza niente la pagina comincia dagli stendardi */
function avvisi(l) {
  const v = avvisiMaster({ caduti: l.filter(r => r.morte === "morto"), consegne: daVedere(), proposte: proposteDaLeggere(), attesa: salgono(l).map(id => l.find(r => r.id === id)) }), { ora, altri } = inVista(v, tuttiAvvisi);
  if (v.length <= 3) tuttiAvvisi = false;
  return v.length ? `<ul class="avvisi" aria-label="Avvisi">${ora.map(a => `<li data-mk="${a.fa}-${esc(a.k)}"><button type="button" class="avviso-m" data-tav-avviso="${a.fa}" data-k="${esc(a.k)}">${stemma((D.riepilogo(a.k) || {}).stemma || "dm", { piatto: true })}<span><b>${a.fa === "consegna" ? a.titolo : esc(a.titolo)}</b><small>${esc(a.sotto)}</small></span>${FR}</button></li>`).join("")}${
    altri ? `<li data-mk="altri"><button type="button" class="avviso-m altri" data-tav-altri><b>Altri ${altri} avvisi</b>${ico("giu", "freccia")}</button></li>` : ""}</ul>` : "";
}
const vuoto = via => `${testa("Tavolo", chiSono())}${avvisi([])}<div class="vuota" style="padding-top:clamp(40px,14cqh,120px)"><h2>Il tavolo è vuoto</h2><p class="sotto">I personaggi li crei tu, oppure ognuno crea il suo: appena c'è, lo vedi steso qui.</p><button type="button" class="b pieno" data-tav-nuovo>Nuovo personaggio</button></div>${via.length ? tesi([], via, null) : ""}`;
function html() {
  const l = gruppo(), via = congedati(); if (!l.length) return vuoto(via);
  const pc = suComputer(); if (!l.some(r => r.id === scelto)) scelto = l[0].id;
  const r = pc && l.find(x => x.id === scelto);
  return pc ? `${testa("Tavolo", `<p class="punto">${esc(puntoTavolo(l, null))}</p><button type="button" class="b" data-tav-scontro>${D.scontro() ? "Torna allo scontro" : "Apri lo scontro"}</button>`)}${FREGIO}${avvisi(l)}<div class="tavola">${tesi(l, via, scelto)}${banda(r)}</div>${insieme(true)}` : `${testa("Tavolo", chiSono())}${avvisi(l)}${tesi(l, via, null)}${insieme(false)}`;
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
  const vedi = () => { const r = D.riepilogo(k); if (!r) return f.chiudi(); const chi = chiGiocaPg(k), id = esc(k);
    f.mostra(`${isola(`<div class="ste-t di-chi"><div class="ste-g">${stemma(r.stemma, { piena: true })}</div><div><h2>${esc(r.nome)}</h2><p class="poco">${esc(classeDi(r))}${chi ? `, gioca ${esc(chi)}` : ""}</p></div></div>
      <div class="due-f"><button type="button" data-apri="pf@${id}" aria-label="${r.hp} punti ferita su ${r.max}. Segna danni e cure">${cuore(r.hp / Math.max(1, r.max), r.hp)}${r.temp ? `<span class="spalla n">+${r.temp}</span>` : ""}<small>su ${r.max} PF</small></button><button type="button" data-apri="num:ca@${id}" aria-label="Classe Armatura: ${r.ca}">${scudo(r.ca)}<small>armatura</small></button></div>
      <div class="lavora">${comeStaPg(k)}${restanoPg(k)}${salvezze(r)}</div>`)}<div class="fondo"><button type="button" class="btn" data-tav-congeda="${id}">Congeda</button><button type="button" class="btn up" data-tav-scheda="${id}">Apri la scheda</button></div>`, { nuovoPasso: primo }); primo = false; };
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
  const l = gruppo(), col = numeriGruppo(l), f = finestra({ chiave: "cosa", titolo: "I numeri del gruppo" });
  f.mostra(isola(`<div class="ste-t">${medaglio("bilancia", "luna")}<div><h2>I numeri del gruppo</h2><p class="poco">In chiaro il più alto</p></div></div>${NUMERI.map(([t, k]) => { const c = k.map(x => col.find(y => y.k === x)); return `<div class="d-voci">${t ? `<h3>${t}</h3>` : ""}</div><table class="confronta"><thead><tr><th><span class="sr">Personaggio</span></th>${c.map(x => `<th scope="col" title="${esc(x.nome)}">${sigla(x)}</th>`).join("")}</tr></thead>${righeNumeri(l, c, c.length < 6)}</table>`; }).join("")}`));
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
  const cima = (t, s) => `<div class="ste-t">${medaglio("gradi", "luna")}<div><h2>${t}</h2><p class="poco">${s}</p></div></div>`;
  if (o.salitaLibera) return L.mostra(isola(`${cima("Livelli", "Li decide chi gioca")}<p class="cosa">I giocatori salgono di livello da soli: lo hai deciso in Campagna, tra le regole del tavolo.</p>`), { nuovoPasso });
  /* chi parte più in alto del 1° (deciso quando è nato) sta ancora salendo da sé: il via non si toglie da qui */
  const daSoli = schede.filter(s => !attesa.includes(s.id) && s.livello < viaFino(o.salite, s.id, s.finoAl)), dietro = indietro(schede, o.salite), torna = g.filter(r => r.tornaA != null);
  L.mostra(`${isola(`${cima("Livelli", "Accendi chi sale, poi dai il via")}
    <div class="chi-fa">${lista(g.map(r => { const su = Math.min(20, viaFino(o.salite, r.id, r.livello) + 1); return riga({ cl: "mossa", prima: stemma(r.stemma, { piena: true }), n: esc(r.nome), s: r.livello >= 20 ? "è già al 20°" : `dal livello ${r.livello} ${su === 8 || su === 11 ? "all'" : "al "}${su}`, dopo: r.livello >= 20 ? "" : interr(`data-sal="${esc(r.id)}"`, sal.has(r.id), `${r.nome} sale di livello`) }); }))}</div><p class="cosa">Sul telefono di chi sale si apre il passaggio di livello.</p>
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
  if (av) return lasciando(() => av.dataset.tavAvviso === "consegna" ? apriConsegna(av.dataset.k) : av.dataset.tavAvviso === "diario" ? D.diario() : av.dataset.tavAvviso === "caduto" ? apriAddio(av.dataset.k, () => applicaPg(av.dataset.k, "cura", 1)) : apriLivelli());
  if (e.target.closest("[data-tav-altri]")) { tuttiAvvisi = true; return disegna(); }
  if (e.target.closest("[data-tav-nuovo]")) return D.nuovoPersonaggio();
  if (e.target.closest("[data-tav-scontro]")) return D.vai("scontro");
  const ins = e.target.closest("[data-tav-insieme]"); if (ins) return lasciando(INSIEME[ins.dataset.tavInsieme][2]);
  comandi(e);
});
/* le frecce passano da uno stendardo all'altro; poi D o C aprono il suo cuore (js/computer.js) */
document.addEventListener("keydown", e => {
  const verso = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key], t = e.target; if (!verso || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !suComputer() || $("vistaTavolo").hidden || document.body.classList.contains("passi-aperta")) return;
  if (!(t === document.body && /Left|Right/.test(e.key)) && !t.closest("#vistaTavolo .tesi")) return;   // su e giù, dalla pagina, la fanno scorrere
  const l = gruppo(), n = l[l.findIndex(r => r.id === scelto) + verso]; if (!n) return;
  e.preventDefault(); scelto = n.id; disegna(); document.querySelector(`[data-tav-pg="${CSS.escape(n.id)}"]`).focus({ preventScroll: true });
});
/* le schede cambiano (PF, condizioni) o il gruppo: il Tavolo e i suoi fogli si aggiornano da soli */
["schede:cambiate", "scontro:cambiato"].forEach(ev => document.addEventListener(ev, disegna));
document.addEventListener("schede:cambiate", () => { const f = finestraAperta(); if (f && f.chiave === "cosa") queueMicrotask(() => { if (f.aperta) rinfresca(); }); });
suOpzioni(() => { disegna(); vediLivelli(false); }); suGruppo(disegna); alCambioSchermo(disegna);
