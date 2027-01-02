/* Sul computer un oggetto si scrive qui, a tutta pagina: a sinistra i campi, a destra che cosa resta al master e che cosa ne riceve chi lo
   avrà. Guardare non crea e non consegna niente: si scrive solo con i due pulsanti in fondo, che fanno due cose diverse.
   I campi sono quelli del foglio (js/cose/oggetto.js); che cosa arriva a chi lo dice riceve() (js/regole/catalogo.js), la stessa della consegna. */
import { esc, FR, FREGIO, ico, stemma, tinte } from "../disegno/pezzi.js";
import { moduloAggiorna, moduloHtml, moduloScritto, moduloTocco } from "../modulo.js";
import { schedaEditor } from "../oggettiCampagna.js";
import { riceve } from "../regole/catalogo.js";
import { aiPunti, parolaPiuLunga } from "../regole/testo.js";
import { classeDi } from "./gruppo.js";

const el = document.getElementById("vistaOggetti");
/* l'ordine e le misure di questa pagina: prima quello che si legge, poi quando conta, quante volte si usa, e la nota che legge solo lui */
const PRIMA = ["nome", "tipo", "raro", "fig", "altri", "base", "bonus", "des", "da", "magic", "t"], MEZZI = ["tipo", "raro", "fig", "altri"];
const NOTO = { id: "noto", tipo: "si", etichetta: "Il gruppo lo conosce", aiuto: v => v.noto ? "Chi lo riceve legge il nome vero, la descrizione e quello che dà." : "Per ora chi lo riceve vedrà soltanto il nome scelto." };
const disponi = campi => [...PRIMA.map(id => campi.find(c => c.id === id)), NOTO, ...campi.filter(c => !PRIMA.includes(c.id))].map(c => MEZZI.includes(c.id) ? { ...c, mezza: true, ...(c.id === "altri" ? { aiuto: "Separati da una virgola." } : {}) } : c);

/* s: schedaEditor; v: i valori; prima: com'erano; chi: a chi si consegna; come: il nome scritto per l'inventario, null finché segue «Altri nomi» */
let ed = null;
export const editorAperto = () => !!ed;
/** C'è una bozza da non perdere? Non più, se intanto si è usciti o si è passati a un'altra campagna. */
export const bozzaAperta = () => !!ed && ed.s.vivo();

const pulito = t => String(t || "").trim();
const come = () => ed.come ?? (pulito(String(ed.v.altri || "").split(",")[0]) || pulito(ed.v.nome));
/* quello che finirebbe nel catalogo salvando adesso: null finché manca qualcosa */
const scritto = () => ({ n: pulito(ed.v.nome), t: pulito(ed.v.t), nota: pulito(ed.v.nota), noto: !!ed.v.noto });
const testi = t => t.split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(aiPunti(x))}</p>`).join("");
const chiE = () => ed.pg.find(p => p.k === ed.chi);

/* la carta di sopra: ogni parte dice chi la legge */
function carta() {
  const d = scritto(), nome = `<h3 class="ed-nome" style="--lettere:${Math.max(1, parolaPiuLunga(d.n || "Senza nome"))}">${esc(d.n || "Senza nome")}</h3>`;
  const dice = testi(d.t) || `<p class="poco">Ancora nessuna descrizione.</p>`, nota = d.nota ? testi(d.nota) : "";
  return d.noto ? `<p class="ed-chi-legge">Lo legge tutto il gruppo</p>${nome}<div class="ed-dice">${dice}</div>${nota ? `<p class="ed-chi-legge">Solo master</p><div class="ed-dice">${nota}</div>` : ""}`
    : `<p class="ed-chi-legge">Solo master</p>${nome}<div class="ed-dice">${dice}${nota}</div>`;
}
const avviso = r => r.d ? "Legge anche la descrizione qui sopra." : pulito(ed.v.nome) && r.nome.toLowerCase() === pulito(ed.v.nome).toLowerCase() ? "È il nome vero: scrivine un altro, se non deve saperlo." : "Non legge altro.";

function consegnaHtml() {
  const p = chiE(); if (!p) return `<p class="poco">In questa campagna non c'è ancora un personaggio in gioco.</p>`;
  return `<div class="ed-dai"><div class="ed-eroe" data-ed-eroe></div>
    <label class="ed-inv">${ico("zaino")}<span><span class="poco" data-ed-di></span><input type="text" data-ed-come maxlength="80" autocomplete="off" placeholder="Come lo chiamerà"><b data-ed-vero></b><small class="poco" data-ed-avviso></small></span>${ico("penna")}</label></div>`;
}
const metti = (sel, html) => { const x = el.querySelector(sel); if (x && x.innerHTML !== html) x.innerHTML = html; };

/** Porta a destra quello che si è scritto a sinistra. I campi non si toccano: chi scrive non perde il cursore. */
export function aggiornaEditor() {
  if (!ed) return;
  if (!ed.s.vivo()) { ed.fine(null); return; }   // un'altra campagna, o l'oggetto è stato eliminato da un altro master
  ed.pg = ed.s.personaggi(); if (!chiE()) ed.chi = (ed.pg.find(p => !p.ha) || ed.pg[0] || {}).k || null;
  const p = chiE(); metti("[data-ed-carta]", carta());
  if (!!p !== !!el.querySelector(".ed-dai")) metti("[data-ed-consegna]", consegnaHtml());
  if (p) {
    const r = riceve({ ...scritto(), n: pulito(ed.v.nome) || "Senza nome" }, come()), i = el.querySelector("[data-ed-come]"), vero = el.querySelector("[data-ed-vero]");
    const eroe = el.querySelector("[data-ed-eroe]"), voci = JSON.stringify([ed.chi, ed.pg.map(x => [x.k, x.ha])]);
    if (eroe.dataset.voci !== voci) {
      const fuoco = eroe.contains(document.activeElement), r = ed.s.riepilogo(ed.chi); eroe.dataset.voci = voci; eroe.setAttribute("style", tinte(r.stemma));
      eroe.innerHTML = `${stemma(r.stemma, { piena: true })}<span><b class="nome">${esc(p.nome)}</b><small>${esc(classeDi(r))}</small></span><label class="ed-cambia">Cambia${ico("giu")}<select data-ed-chi aria-label="A chi va">${ed.pg.map(x => `<option value="${esc(x.k)}"${x.k === ed.chi ? " selected" : ""}>${esc(x.nome)}${x.ha ? " (ce l'ha già)" : ""}</option>`).join("")}</select></label>`;
      if (fuoco) eroe.querySelector("select").focus();
    }
    metti("[data-ed-di]", esc(`Nome nell'inventario di ${p.nome}`)); metti("[data-ed-avviso]", avviso(r));
    i.hidden = !!r.d; vero.hidden = !r.d; vero.textContent = r.d ? r.nome : ""; i.closest(".ed-inv").classList.toggle("fisso", !!r.d);
    if (i !== document.activeElement && i.value !== come()) i.value = come();
  }
  const b = el.querySelector(`[data-ed="consegna"]`); b.hidden = !p; if (p) b.textContent = `${ed.s.nuovo ? "Aggiungi" : "Salva"} e consegna a ${p.nome}`;
}
function manca(t) { const x = el.querySelector(".ed-manca"); x.textContent = t; if (t) x.scrollIntoView({ block: "nearest" }); }

/** cosa: quello che vuole schedaEditor. finito(k): si torna all'elenco, sull'oggetto k. */
export function apriEditor(cosa, finito) {
  const s = schedaEditor(cosa), campi = disponi(s.campi), v = s.valori();
  ed = { s, campi, v, prima: JSON.stringify(v), chi: null, come: null, pg: [], sicuro: false, fine: k => { ed = null; finito(k); } };
  el.ultimoHtml = null;   // la pagina è nostra: alla fine l'elenco si ridisegna anche se è identico a prima (js/disegno/morph.js)
  el.innerHTML = `<div class="pag ed"><header class="testa"><div class="ed-dove"><h1>Oggetti</h1>${FR}<b>${s.nuovo ? "Nuovo oggetto" : "Modifica"}</b></div><button type="button" class="b" data-ed="annulla">Annulla</button></header>${FREGIO}
    <div class="ed-due"><section aria-labelledby="ed-t1"><div class="ed-corpo"><h2 class="filo-t" id="ed-t1">Scheda del master</h2>${moduloHtml(campi, v)}</div>
        <footer><button type="button" class="b" data-ed="salva">${s.nuovo ? "Aggiungi al catalogo" : "Salva nel catalogo"}</button><span class="poco">Salva senza consegnare</span><p class="ed-manca" role="alert"></p></footer></section>
      <section aria-labelledby="ed-t2"><div class="ed-corpo"><h2 class="filo-t" id="ed-t2">Anteprima</h2><div class="ed-carta" data-ed-carta></div><h2 class="filo-t">Consegna facoltativa</h2><div data-ed-consegna></div></div>
        <footer><button type="button" class="b pieno" data-ed="consegna"></button></footer></section></div></div>`;
  aggiornaEditor(); el.querySelector("#m-nome").focus({ preventScroll: true });
}

function scrive(t, finito) {
  if (t.matches("[data-ed-come]")) { ed.come = t.value; return aggiornaEditor(); }
  if (t.matches("[data-ed-chi]")) { ed.chi = t.value; return aggiornaEditor(); }
  const id = moduloScritto(ed.campi, ed.v, t); if (id) cambiato(id, finito);
}
function cambiato(id, finito) {
  ed.s.cambia(ed.v, id); moduloAggiorna(ed.campi, ed.v, el, finito); manca(""); aggiornaEditor();
}
el.addEventListener("input", e => { if (ed) scrive(e.target, false); });
el.addEventListener("change", e => { if (ed) scrive(e.target, true); });
/* uscito dal campo vuoto, il nome torna a essere quello proposto */
el.addEventListener("focusout", e => { if (ed && e.target.matches("[data-ed-come]")) { if (!pulito(ed.come)) ed.come = null; aggiornaEditor(); if (ed) e.target.value = come(); } });
el.addEventListener("click", e => {
  const b = ed && e.target.closest("button"); if (!b || b.disabled) return;
  if (!ed.s.vivo()) return ed.fine(null);
  const campo = moduloTocco(ed.campi, ed.v, b); if (campo) return cambiato(campo, true);
  const che = b.dataset.ed, annulla = el.querySelector(`[data-ed="annulla"]`);
  if (che !== "annulla" && ed.sicuro) { ed.sicuro = false; annulla.textContent = "Annulla"; }
  if (che === "annulla") {
    if (JSON.stringify(ed.v) === ed.prima || ed.sicuro) return ed.fine(null);
    ed.sicuro = true; annulla.textContent = "Tocca ancora: perdi quello che hai scritto"; return;
  }
  if (che !== "salva" && che !== "consegna") return;
  const msg = ed.s.manca(ed.v); if (msg) return manca(msg);
  const k = ed.s.salva(ed.v, che === "consegna" ? { chi: ed.chi, come: come(), noto: ed.v.noto } : null); ed.fine(k);
});
