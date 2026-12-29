/* Il Tavolo: la casa del master. Lo scontro in corso, tutto il gruppo a colpo d'occhio
   (PF, CA, Percezione passiva, condizioni, concentrazione) e gli strumenti. Toccando un personaggio si apre la sua scheda,
   con in cima "vista del master" e "‹ Tavolo" per tornare.
   Le parti (gruppo, livelli, strumenti) sul telefono stanno una sotto l'altra. Sul computer il gruppo è in fila, sotto c'è la
   tabella con i numeri di tutti (quelli che il master chiede più spesso) e accanto i livelli; durante uno scontro resta solo il
   gruppo, in una colonna accanto ai turni (css/computer.css). */
import { avatar } from "./stemmi.js";
import { icona } from "./icone.js";
import { htmlBarraPf } from "./barrapf.js";
import { opzioni, suOpzioni } from "./campagna.js";
import { concedi, revoca, inAttesa, indietro, porta, viaFino, fraseIndietro } from "./regole/livelli.js";
import { gruppoAttuale, PERSONAGGI, suGruppo } from "./personaggi/index.js";
import { persona } from "./regole/gruppo.js";
import { motivoCongedo } from "./gruppo.js";
import { alCambioSchermo, invito, suComputer, tieniPosto } from "./schermo.js";
import { AB, ABN, ABL, sg } from "./regole/base.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML; }
const FRECCIA = icona("destra", "freccia");

let D = { riepilogo: () => null, schede: () => [], apriScheda: () => {}, apriPg: () => {}, nuovoPersonaggio: () => {}, vai: () => {}, scontro: () => null, salvaSalite: async () => {}, tornaIndietro: () => null };
let sal = null, armato = null;   // armato: il personaggio che al secondo tocco torna indietro di un livello
let tArmato = null;   // il master sta scegliendo chi sale di livello: gli id spuntati
export function avviaTavolo(dati) { D = { ...D, ...dati }; }
export function mostraTavolo() { disegna(); }

function cartaScontro(sc) {
  if (!sc) return `<section class="tav-scontro calmo"><span class="riga-t"><b>Nessuno scontro</b><small>Quando serve, scegli chi combatte e chiedi l'iniziativa</small></span>
    <button class="bv oro" data-tav="scontro" type="button">Prepara uno scontro</button></section>`;
  const sotto = sc.stato === "tiri" ? "Si sta tirando l'iniziativa" : `Round ${sc.round}${sc.chi ? ` · tocca a ${sc.chi}` : ""}`;
  return `<section class="tav-scontro"><span class="riga-t"><b>Scontro in corso</b><small>${sotto}</small></span>
    <button class="bv oro" data-tav="scontro" type="button">Apri lo scontro</button></section>`;
}
function cartaPg(r) {
  const classe = /\d/.test(r.classe) ? r.classe : `${r.classe} ${r.livello}`, g = gruppoAttuale(), chi = persona(g, (g.personaggi[r.id] || {}).di);
  const etichetta = r.hp === 0 ? `<span class="tav-stato male">a terra</span>`
    : r.conds.length ? `<span class="tav-stato male">${esc(r.conds.slice(0, 2).join(", ").toLowerCase())}</span>`
    : r.conc ? `<span class="tav-stato conc">concentrazione: ${esc(r.conc)}</span>` : (r.effetti || []).length ? `<span class="tav-stato conc">effetti: ${esc(r.effetti.slice(0, 2).join(", "))}${r.effetti.length > 2 ? ` e altri ${r.effetti.length - 2}` : ""}</span>` : `<span class="tav-stato">nessuna condizione</span>`;
  return `<button class="tav-pg" data-pg="${r.id}" type="button" aria-label="Apri la scheda di ${esc(r.nome)}">
    <span class="tav-pg-testa">${avatar(r.stemma)}<span><b>${esc(r.nome)}</b><small>${esc(classe)}${chi ? ` · ${esc(chi)}` : ""}</small></span></span>
    ${htmlBarraPf(r)}
    <span class="tav-pg-num"><span><b>${r.hp}</b>${r.temp ? `<em class="pf-piu">+${r.temp}</em>` : ""}/${r.max} PF</span><span>CA <b>${r.ca}</b></span><span title="Percezione passiva">Perc. <b>${r.pp}</b></span></span>${etichetta}</button>`;
}
/* computer: i numeri di tutti in una tabella sola. Il master non deve più chiedere «chi ha la Percezione passiva più alta?»:
   in ogni colonna il valore migliore del gruppo è in evidenza */
function numeriGruppo(gruppo) {
  const metri = r => parseFloat(String(r.vel).replace(",", ".")) || 0;
  const COL = [["CA", "Classe armatura", r => r.ca], ["Iniz.", "Iniziativa", r => r.ini, sg], ["Velocità", "Velocità", metri, (n, r) => esc(r.vel)],
    ["Perc.", "Percezione passiva", r => r.passive.percezione], ["Ind.", "Indagare passivo", r => r.passive.indagare], ["Intu.", "Intuizione passiva", r => r.passive.intuizione],
    ...AB.map(k => [ABN[k], `Tiro salvezza su ${ABL[k]}`, r => r.ts[k], sg])];
  const meglio = COL.map(([, , f]) => Math.max(...gruppo.map(f))), uguali = COL.map(([, , f]) => gruppo.every(r => f(r) === f(gruppo[0])));
  return `<div class="tav-parte" data-parte="numeri"><h2 class="sez">I numeri del gruppo</h2>
    <div class="tav-tabella"><table><thead><tr class="sopra"><td></td><td colspan="3"></td><th colspan="3" scope="colgroup">Prove passive</th><th colspan="6" scope="colgroup">Tiri salvezza</th></tr>
      <tr><td></td>${COL.map(([n, per]) => `<th scope="col"><abbr title="${per}">${n}</abbr></th>`).join("")}</tr></thead>
    <tbody>${gruppo.map(r => `<tr><th scope="row"><button type="button" data-pg="${r.id}">${esc(r.nome)}</button></th>${COL.map(([, , f, come], i) =>
      `<td${!uguali[i] && f(r) === meglio[i] ? ' class="meglio"' : ""}>${come ? come(f(r), r) : f(r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
}
/* I livelli li concede il master: sceglie chi sale, sui loro telefoni si apre il passaggio di livello.
   Finché non hanno fatto le loro scelte restano "in attesa" e il via si può togliere. */
function cartaLivelli(gruppo) {
  if (opzioni().salitaLibera) return `<section class="tav-livelli"><p class="hint">I giocatori salgono di livello da soli: l'hai deciso in Campagna → Regole del tavolo.</p></section>`;
  const salite = opzioni().salite, schede = gruppo.map(r => ({ id: r.id, livello: r.livello, finoAl: r.finoAl })), attesa = inAttesa(salite, schede), nome = id => gruppo.find(r => r.id === id).nome;
  /* chi parte più in alto del 1° (deciso quando è nato) sta ancora salendo da sé: il via non si toglie da qui */
  const daSoli = schede.filter(s => !attesa.includes(s.id) && s.livello < viaFino(salite, s.id, s.finoAl));
  const dietro = indietro(schede, salite);
  if (sal) return `<section class="tav-livelli"><p class="vuoto">Chi sale di livello? Sui loro telefoni si aprirà il passaggio di livello.</p>
    <ul class="scelta">${gruppo.map(r => `<li><label><input type="checkbox" data-sal="${r.id}"${sal.has(r.id) ? " checked" : ""}${r.livello >= 20 ? " disabled" : ""}>
      <span>${esc(r.nome)}</span><small>livello ${r.livello} → ${Math.min(20, r.livello + 1)}</small></label></li>`).join("")}</ul>
    <div class="tav-liv-azioni"><button class="bv" data-liv="no" type="button">Annulla</button><button class="bv oro" data-liv="ok" type="button">Dai il via</button></div></section>`;
  return `<section class="tav-livelli">${attesa.length ? `<p class="tav-attesa"><b>Devono ancora salire:</b> ${attesa.map(id => `<button class="chip on" data-liv-togli="${id}" type="button" aria-label="Togli il via a ${esc(nome(id))}">${esc(nome(id))}${icona("chiudi")}</button>`).join("")}</p>
      <p class="hint">${invito("Tocca un nome per togliergli il via.")}</p>` : `<p class="vuoto">Decidi tu quando il gruppo sale di livello.</p>`}
    ${daSoli.length ? `<p class="hint">${daSoli.map(s => `${esc(nome(s.id))} sta salendo fino al ${s.finoAl}: è il livello scelto quando è nato il personaggio.`).join(" ")}</p>` : ""}
    ${dietro.chi.length ? `<p class="tav-attesa tav-dietro"><span>${esc(fraseIndietro(dietro.chi.map(id => ({ nome: nome(id), livello: gruppo.find(r => r.id === id).livello })), dietro.gruppo))}</span> <button class="chip" data-liv="raggiungi" type="button">${dietro.chi.length === 1 ? "Portalo" : "Portali"} al ${dietro.gruppo}</button></p>` : ""}
    <button class="bv oro" data-liv="apri" type="button">Fai salire di livello</button>
    ${gruppo.some(r => r.tornaA != null) ? `<p class="tav-torna"><b>Un errore?</b> ${gruppo.filter(r => r.tornaA != null).map(r => `<button class="chip${armato === r.id ? " on" : ""}" data-liv-indietro="${r.id}" type="button">${armato === r.id ? `${invito("Tocca di nuovo")}: ${esc(r.nome)} torna al ${r.tornaA}` : `${esc(r.nome)}: torna al ${r.tornaA}`}</button>`).join("")}</p>
      <p class="hint">Fa tornare indietro di un livello, anche più volte. Se deve risalire, ridagli il via.</p>` : ""}</section>`;
}
/* chi adesso non gioca: una riga sotto il gruppo, un tocco per rivederlo o richiamarlo */
function rigaCongedati(g) {
  const via = Object.keys(g.personaggi).filter(k => g.personaggi[k].congedo && PERSONAGGI[k]);
  return via.length ? `<div class="tav-congedati"><span>Congedati</span>${via.map(k => `<button class="chip" data-congedato="${esc(k)}" type="button">${esc(PERSONAGGI[k].name)}<small>${esc(motivoCongedo(k))}</small></button>`).join("")}</div>` : "";
}
function disegna() {
  const el = $("vistaTavolo"); if (!el || el.hidden) return;
  tieniPosto(el, () => riempi(el));
}
function riempi(el) {
  const gruppo = D.schede().map(D.riepilogo).filter(Boolean), g = gruppoAttuale(), pc = suComputer(), titolo = `<h1>Tavolo</h1><p>${esc(g.nome)} · <b>sei il master</b></p>`;
  el.innerHTML = `${pc ? `<header class="sc-testa"><div>${titolo}</div>${gruppo.length ? `<div class="sc-comandi"><button class="btn up" data-tav="scontro" type="button">Prepara uno scontro</button></div>` : ""}</header>`
      : `<header class="testa-pagina">${titolo}</header>`}
    ${gruppo.length && !pc ? cartaScontro(D.scontro()) : ""}
    <div class="tav-parte" data-parte="gruppo"><h2 class="sez">Il gruppo ${gruppo.length ? `<span>${invito("tocca per aprire la scheda")}</span>` : ""}</h2>
    ${gruppo.length ? `<div class="tav-gruppo">${gruppo.map(cartaPg).join("")}</div>`
      : `<section class="tav-vuoto"><p><b>Qui compaiono i personaggi.</b> Li crei tu, oppure ognuno crea il suo dal proprio telefono: appena c'è, lo vedi arrivare.</p>
        <div class="al-azioni"><button class="bv oro" data-tav-nuovo type="button">Nuovo personaggio</button><button class="bv" data-tav="altro" type="button">Chi gioca</button></div></section>`}
    ${rigaCongedati(g)}</div>
    ${pc && gruppo.length && !D.scontro() ? numeriGruppo(gruppo) : ""}
    ${gruppo.length ? `<div class="tav-parte" data-parte="livelli"><h2 class="sez">Livelli</h2>
    ${cartaLivelli(gruppo)}</div>` : ""}
    <div class="tav-parte" data-parte="strumenti"><h2 class="sez">Strumenti</h2>
    <section class="lista tav-strumenti">
      <button class="riga" data-tav="bestiario" type="button"><span class="riga-t"><b>Bestiario</b><small>mostri e persone, per preparare gli scontri</small></span>${FRECCIA}</button>
      <button class="riga" data-tav="altro" type="button"><span class="riga-t"><b>Copie di sicurezza</b><small>storico delle schede e copia su file</small></span>${FRECCIA}</button>
      <button class="riga" data-tav="altro" type="button"><span class="riga-t"><b>Regole del tavolo e accessi</b><small>Tasha, pozioni, chi è entrato</small></span>${FRECCIA}</button>
    </section></div>`;
}
document.addEventListener("click", e => {
  const el = $("vistaTavolo"); if (!el || el.hidden || !el.contains(e.target)) return;
  const pg = e.target.closest("[data-pg]"); if (pg) { D.apriScheda(pg.dataset.pg); return; }
  const via = e.target.closest("[data-congedato]"); if (via) { D.apriPg(via.dataset.congedato); return; }
  if (e.target.closest("[data-tav-nuovo]")) { D.nuovoPersonaggio(); return; }
  const gruppo = () => D.schede().map(D.riepilogo).filter(Boolean);
  const liv = e.target.closest("[data-liv]");
  if (liv) {
    const cosa = liv.dataset.liv;
    if (cosa === "apri") sal = new Set(gruppo().filter(r => r.livello < 20).map(r => r.id));
    else if (cosa === "no") sal = null;
    else if (cosa === "raggiungi") {
      const dietro = indietro(gruppo().map(r => ({ id: r.id, livello: r.livello, finoAl: r.finoAl })), opzioni().salite);
      if (dietro.chi.length) D.salvaSalite(porta(opzioni().salite, dietro.chi, dietro.gruppo));
    }
    else if (cosa === "ok") {
      const scelti = gruppo().filter(r => sal.has(r.id)).map(r => ({ id: r.id, livello: r.livello })); sal = null;
      if (scelti.length) D.salvaSalite(concedi(opzioni().salite, scelti));
    }
    disegna(); return;
  }
  const ind = e.target.closest("[data-liv-indietro]");
  if (ind) {   /* due tocchi, per non farlo per sbaglio */
    const id = ind.dataset.livIndietro; clearTimeout(tArmato);
    if (armato === id) { armato = null; D.tornaIndietro(id); }
    else { armato = id; tArmato = setTimeout(() => { armato = null; disegna(); }, 4000); }
    disegna(); return;
  }
  const togli = e.target.closest("[data-liv-togli]");
  if (togli) { const id = togli.dataset.livTogli; D.salvaSalite(revoca(opzioni().salite, id), `Tolto il via a ${(gruppo().find(r => r.id === id) || {}).nome || "chi doveva salire"}`); return; }
  const t = e.target.closest("[data-tav]"); if (t) D.vai(t.dataset.tav);
});
/* le schede cambiano (PF, condizioni) o lo scontro va avanti: il Tavolo si aggiorna da solo */
document.addEventListener("schede:cambiate", disegna);
document.addEventListener("scontro:cambiato", disegna);
document.addEventListener("vista:cambiata", disegna);   // computer: il gruppo compare accanto allo scontro
suOpzioni(disegna); suGruppo(disegna); alCambioSchermo(disegna);
document.addEventListener("change", e => { const c = e.target.closest("#vistaTavolo [data-sal]"); if (c && sal) { c.checked ? sal.add(c.dataset.sal) : sal.delete(c.dataset.sal); } });
