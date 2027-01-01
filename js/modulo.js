/* Un modulo: i campi per scrivere o correggere una cosa della scheda (un'arma, una risorsa, un privilegio, un oggetto).
   campi: [{ id, etichetta, tipo, … }]
     testo    max (lettere), segnaposto, elenco: nomi suggeriti mentre si scrive
     area     max, segnaposto, righe
     numero   min, max, passo, segno (+2), vuoto: si può lasciare in bianco. Si scrive, o si tocca meno e più
     scelta   opzioni: [[valore, nome]], oppure gruppi: [[titolo, [[valore, nome]]]] (senza titolo: stanno da sole)
     seg      opzioni: [[valore, nome]], tutte in vista
     si       acceso o spento
     figura   opzioni: [nome del disegno], ora(v): quello che si vede adesso. "" = lo sceglie l'app. Sta chiuso: si apre toccandolo
     titolo   un titoletto tra i campi
     per tutti: aiuto (una riga sotto), se(v) (compare solo quando serve), mezza (sta su mezza riga)
     etichetta, aiuto, segnaposto, opzioni, gruppi, passo, segno, min e max possono essere una funzione dei valori.
   v: i valori, che cambiano mentre si scrive. Chi apre il modulo passa qui i tocchi e ciò che si scrive (rispondono con il nome del
   campo cambiato), poi moduloAggiorna porta il resto sullo schermo senza ridisegnare: la tastiera resta aperta e nessun tocco si perde. */
import { righeTesto } from "./regole/schermo.js";
import { medaglio } from "./stemmi.js";
import { FIGURE } from "./disegno/figure.js";
import { icona } from "./icone.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const di = (x, v) => typeof x === "function" ? x(v) : x;
const virgola = n => String(Math.round(n * 10) / 10).replace(".", ",");
const vuoto = x => x == null || x === "";
const letto = (c, v) => vuoto(v[c.id]) ? "" : ((n => di(c.segno, v) && n > 0 ? `+${virgola(n)}` : virgola(n).replace("-", "−"))(+v[c.id] || 0));
const numero = (c, v, t) => { const n = parseFloat(String(t).replace("−", "-").replace(",", ".")); return Number.isFinite(n) ? Math.min(di(c.max, v) ?? 999, Math.max(di(c.min, v) ?? -999, n)) : null; };
const visibile = (c, v) => !c.se || !!c.se(v);
const opzione = (x, ora) => `<option value="${esc(x[0])}"${String(x[0]) === String(ora ?? "") ? " selected" : ""}>${esc(x[1])}</option>`;
const tutte = (c, v) => c.gruppi ? di(c.gruppi, v).flatMap(g => g[1]) : di(c.opzioni, v);
const nelMenu = (c, v) => c.gruppi ? di(c.gruppi, v).map(([t, o]) => { const h = o.map(x => opzione(x, v[c.id])).join(""); return t ? `<optgroup label="${esc(t)}">${h}</optgroup>` : h; }).join("") : di(c.opzioni, v).map(x => opzione(x, v[c.id])).join("");
const nelSeg = (c, v) => di(c.opzioni, v).map(o => `<button type="button" data-m-seg="${c.id}" data-v="${esc(o[0])}" aria-pressed="${String(o[0]) === String(v[c.id] ?? "")}">${esc(o[1])}</button>`).join("");

const figuraOra = (c, v) => medaglio(c.ora(v), "ocra", { piatto: true }), figuraDetta = (c, v) => v[c.id] ? maiuscola(v[c.id]) : "Lo sceglie l'app dal nome";
const maiuscola = t => t[0].toUpperCase() + t.slice(1);

const disegni = (c, v) => `<button type="button" class="m-auto" data-m-fig="${c.id}" data-v="" aria-pressed="${!v[c.id]}">Lo sceglie l'app</button>` + c.opzioni.map(f => `<button type="button" data-m-fig="${c.id}" data-v="${esc(f)}" aria-pressed="${v[c.id] === f}" aria-label="${esc(f)}" title="${esc(f)}"><svg viewBox="0 0 100 100" aria-hidden="true">${FIGURE[f]}</svg></button>`).join("");

function campo(c, v) {
  const ora = v[c.id], id = `m-${c.id}`, a = di(c.aiuto, v) || "", nome = esc(di(c.etichetta, v)), di0 = c.aiuto ? ` aria-describedby="${id}-a"` : "";
  const sotto = c.aiuto ? `<span class="m-aiuto" id="${id}-a"${a ? "" : " hidden"}>${esc(a)}</span>` : "", capo = `<label class="lbl" for="${id}">${nome}</label>`;
  if (c.tipo === "titolo") return `<h3 class="m-titolo">${nome}</h3>${sotto}`;
  if (c.tipo === "si") return `<label class="spunta m-si"><input type="checkbox" id="${id}" data-m="${c.id}"${ora ? " checked" : ""}${di0}><span><span class="lbl">${nome}</span>${sotto}</span></label>`;
  if (c.tipo === "figura") return `<details class="apribile m-fig"><summary><span class="app isola m-fig-ora">${figuraOra(c, v)}</span><span class="ap-testo"><b>${nome}</b><small>${esc(figuraDetta(c, v))}</small></span>${icona("giu", "apri")}</summary><div class="ap-corpo"><div class="app isola"><div class="figure" role="group" aria-label="${nome}">${disegni(c, v)}</div></div></div></details>`;
  if (c.tipo === "seg") return `<span class="lbl" id="${id}-t">${nome}</span><div class="seg" role="group" aria-labelledby="${id}-t">${nelSeg(c, v)}</div>${sotto}`;
  if (c.tipo === "scelta") return `${capo}<select id="${id}" data-m="${c.id}"${di0}>${nelMenu(c, v)}</select>${sotto}`;
  if (c.tipo === "area") return `${capo}<textarea id="${id}" data-m="${c.id}" rows="${righeTesto(ora, c.righe || 4)}" maxlength="${c.max || 600}" placeholder="${esc(di(c.segnaposto, v))}"${di0}>${esc(ora)}</textarea>${sotto}`;
  if (c.tipo === "numero") return `${capo}<span class="m-num"><button type="button" class="btn step" data-m-passo="${c.id}" data-d="-1" aria-label="${nome}: meno">−</button>
    <input id="${id}" data-m="${c.id}" type="text" inputmode="${di(c.segno, v) ? "text" : "decimal"}" autocomplete="off" placeholder="${esc(di(c.segnaposto, v))}" value="${esc(letto(c, v))}"${di0}>
    <button type="button" class="btn step" data-m-passo="${c.id}" data-d="1" aria-label="${nome}: più">+</button></span>${sotto}`;
  return `${capo}<input id="${id}" data-m="${c.id}" type="text" autocomplete="off" maxlength="${c.max || 60}" placeholder="${esc(di(c.segnaposto, v))}" value="${esc(ora)}"${c.elenco ? ` list="${id}-l"` : ""}${di0}>
    ${c.elenco ? `<datalist id="${id}-l">${c.elenco.map(n => `<option value="${esc(n)}">`).join("")}</datalist>` : ""}${sotto}`;
}
/** I campi, su due colonne: quelli «mezza» ne prendono una. Quelli che adesso non servono ci sono ma non si vedono. */
export const moduloHtml = (campi, v) => `<div class="mag-modulo m-griglia">${campi.map(c => `<div class="campo-m${c.mezza ? " mezza" : ""}" data-m-campo="${c.id}"${visibile(c, v) ? "" : " hidden"}>${campo(c, v)}</div>`).join("")}</div>`;

/** Un tocco su un pulsante del modulo → il nome del campo cambiato, "" se non era suo. */
export function moduloTocco(campi, v, b) {
  const id = b.dataset.mSeg || b.dataset.mPasso || b.dataset.mFig, c = id && campi.find(x => x.id === id); if (!c) return "";
  if (b.dataset.mFig) v[id] = b.dataset.v;
  else if (b.dataset.mSeg) v[id] = (di(c.opzioni, v).find(x => String(x[0]) === b.dataset.v) || [""])[0];
  else v[id] = numero(c, v, (+v[id] || 0) + +b.dataset.d * (di(c.passo, v) || 1));
  return id;
}
/** Qualcosa di scritto o scelto in un campo → il suo nome, "" se non era suo. */
export function moduloScritto(campi, v, el) {
  const id = el.dataset && el.dataset.m, c = id && campi.find(x => x.id === id); if (!c) return "";
  if (c.tipo === "si") v[id] = el.checked;
  else if (c.tipo === "scelta") v[id] = (tutte(c, v).find(o => String(o[0]) === el.value) || [""])[0];
  else if (c.tipo === "numero") { const n = el.value.trim() === "" && c.vuoto ? "" : numero(c, v, el.value); if (n != null) v[id] = n; }
  else v[id] = el.value;
  return id;
}
/** Porta sullo schermo i valori e i campi che compaiono o spariscono. Il campo in cui si sta scrivendo non si tocca
    (a meno che finito: uscendo da un numero lo si rilegge com'è stato capito). */
export function moduloAggiorna(campi, v, radice, finito = false) {
  campi.forEach(c => {
    const x = radice.querySelector(`[data-m-campo="${c.id}"]`); if (!x) return;
    x.hidden = !visibile(c, v); if (x.hidden) return;
    const scrivi = (sel, t) => { const e = x.querySelector(sel); if (e && e.textContent !== t) e.textContent = t; };
    if (typeof c.etichetta === "function") scrivi(c.tipo === "titolo" ? ".m-titolo" : ".lbl", c.etichetta(v));
    if (typeof c.aiuto === "function") { const t = c.aiuto(v) || ""; scrivi(".m-aiuto", t); x.querySelector(".m-aiuto").hidden = !t; }
    if (c.tipo === "figura") {
      const o = x.querySelector(".m-fig-ora"), h = figuraOra(c, v); if (o.dataset.f !== c.ora(v)) { o.innerHTML = h; o.dataset.f = c.ora(v); }
      scrivi("small", figuraDetta(c, v)); x.querySelectorAll("[data-m-fig]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === (v[c.id] || "")))); return;
    }
    if (c.tipo === "seg") {
      const s = x.querySelector(".seg"), o = di(c.opzioni, v), b = [...s.children];
      if (b.length !== o.length || b.some((y, i) => y.dataset.v !== String(o[i][0]) || y.textContent !== o[i][1])) s.innerHTML = nelSeg(c, v);
      else b.forEach((y, i) => y.setAttribute("aria-pressed", String(String(o[i][0]) === String(v[c.id] ?? ""))));
      return;
    }
    const i = x.querySelector("[data-m]"); if (!i || (i === document.activeElement && !(finito && c.tipo === "numero"))) return;
    if (c.tipo === "si") i.checked = !!v[c.id];
    else if (c.tipo === "scelta") i.innerHTML = nelMenu(c, v);
    else { const t = c.tipo === "numero" ? letto(c, v) : String(v[c.id] ?? ""); if (i.value !== t) i.value = t; if (typeof c.segnaposto === "function") i.placeholder = c.segnaposto(v); }
  });
}
