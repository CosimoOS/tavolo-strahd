/* Il pannello «Chi sei», al centro dello schermo: si apre dall'avatar in alto a destra.
   In cima la persona (il suo nome, non quello del personaggio); poi i suoi personaggi, quelli congedati, le campagne;
   in fondo «Cambia profilo». Il pannello sa solo disegnare e chiamare: che cosa succede lo decide chi lo apre (js/scheda.js, js/app.js). */
import { PERSONAGGI, gruppoAttuale, profilo, suGruppo } from "./personaggi/index.js";
import { carte, suCarte } from "./campagne.js";
import { dalGiorno, ordina } from "./regole/campagne.js";
import { apriCongedo, apriPersona, motivoCongedo, richiamaPg } from "./gruppo.js";
import { avatar } from "./stemmi.js";
import { icona } from "./icone.js";
import { apriManda, puoMandare } from "./consegne.js";
import { misure } from "./schermo.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const SPUNTA = icona("fatto", "fc-spunta");
/* il credito che la licenza delle regole libere chiede di mostrare: sta un livello sotto, in fondo al pannello */
const CREDITI = `Questo lavoro include materiale del <a href="https://dnd.wizards.com/it/resources/systems-reference-document" target="_blank" rel="noopener">System Reference Document 5.1</a> («SRD 5.1») di Wizards of the Coast LLC, concesso in licenza <a href="https://creativecommons.org/licenses/by/4.0/legalcode.it" target="_blank" rel="noopener">Creative Commons Attribuzione 4.0 Internazionale</a>.`;

/* { accesso, campagna, scheda: () => id aperto, livello: id → n, passa: id →, esci, nuovoPersonaggio, cambiaCampagna: id →, nuovaCampagna } */
let D = null, daDove = null;
export function avviaChiSei(d) { D = d; }
export const chiSeiAperto = () => $("contoFoglio").classList.contains("aperto");

const riga = (attr, testa, titolo, sotto, coda = "") => `<button class="fc-riga" ${attr} type="button">${testa}<span class="riga-t"><b>${esc(titolo)}</b>${sotto ? `<small>${esc(sotto)}</small>` : ""}</span>${coda}</button>`;
const piu = (attr, testo, segno = "piu") => `<button class="fc-piu" ${attr} type="button">${icona(segno)}<span>${testo}</span></button>`;

function htmlPersonaggi(p) {
  if (p.master) return "";
  const ora = D.scheda(), vis = p.personaggi.filter(k => PERSONAGGI[k]), via = p.congedati.filter(k => PERSONAGGI[k]);
  return `<h3 class="fc-tit">I tuoi personaggi</h3>
    <div class="fc-lista">${vis.map(k => `<div class="fc-voce">${riga(`data-fc-passa="${esc(k)}"${k === ora ? ' aria-current="true"' : ""}`, avatar(PERSONAGGI[k].stemma, { classe: "av" }), PERSONAGGI[k].name, `livello ${D.livello(k)}`, k === ora && vis.length > 1 ? SPUNTA : "")}<button class="fc-az" data-fc-congeda="${esc(k)}" type="button" aria-label="Congeda ${esc(PERSONAGGI[k].name)}">Congeda</button></div>`).join("")}
      ${piu("data-fc-nuovo", "Nuovo personaggio")}</div>
    ${via.length ? `<h3 class="fc-tit">Congedati</h3><div class="fc-lista">${via.map(k => `<div class="fc-voce"><span class="fc-riga ferma">${avatar(PERSONAGGI[k].stemma, { classe: "av" })}<span class="riga-t"><b>${esc(PERSONAGGI[k].name)}</b><small>${esc(motivoCongedo(k))}</small></span></span><button class="fc-az oro" data-fc-richiama="${esc(k)}" type="button" aria-label="Richiama ${esc(PERSONAGGI[k].name)}">Richiama</button></div>`).join("")}</div>` : ""}`;
}
function htmlCampagne(accesso) {
  const g = gruppoAttuale(), altre = ordina(carte(), { di: accesso }).filter(c => c.id !== D.campagna);
  const sotto = c => [c.chiusa ? "conclusa" : "", dalGiorno(c.inizio), c.master === accesso ? "sei il master" : ""].filter(Boolean).join(" · ");
  return `<h3 class="fc-tit">Campagna</h3>
    <div class="fc-lista"><span class="fc-riga ferma"><span class="riga-t"><b>${esc(g.nome)}</b><small>${esc(sotto(g)) || "quella di adesso"}</small></span>${altre.length ? SPUNTA : ""}</span>
      ${altre.map(c => riga(`data-fc-campagna="${esc(c.id)}"`, "", c.nome, sotto(c))).join("")}
      ${puoMandare() ? piu("data-fc-manda", "Manda un file al master", "file") : ""}
      ${piu("data-fc-nuova-campagna", "Nuova campagna")}</div>`;
}
function disegna() {
  const p = D && profilo(D.accesso), f = $("contoFoglio"); if (!p) return chiudiChiSei();
  f.innerHTML = `<div class="fc-corpo">
      <div class="fc-chi">${avatar(p.stemma)}<div><b>${esc(p.persona || (p.master ? "Master" : "Chi sei?"))}</b><small>${p.persona ? (p.master ? "Master" : "Giocatore") + ` · entri come «${esc(p.id)}»` : `entri come «${esc(p.id)}»`}</small></div>
        <button class="fc-az${p.persona ? "" : " oro"}" data-fc-nome type="button">${p.persona ? "Cambia" : "Scrivi il tuo nome"}</button></div>
      ${htmlPersonaggi(p)}${htmlCampagne(p.id)}
    </div>
    <div class="fc-fondo"><div class="fc-scelte"><button class="bv" data-fc-chiudi type="button">Resta</button><button class="bv cremisi" data-fc-esci type="button">Cambia profilo</button></div>
      <p class="nota">Per rientrare servirà di nuovo il PIN. <button class="fc-link" data-fc-crediti type="button" aria-expanded="false">Crediti</button></p></div>`;
}
export function apriChiSei() {
  if (!D) return;
  disegna(); daDove = document.activeElement;
  const f = $("contoFoglio");
  f.classList.add("aperto"); f.setAttribute("aria-hidden", "false"); f.scrollTop = 0; $("contoVeil").classList.add("aperto");
  f.focus({ preventScroll: true });
}
export function chiudiChiSei() {
  const f = $("contoFoglio"); if (!chiSeiAperto()) return;
  f.classList.remove("aperto"); f.setAttribute("aria-hidden", "true"); $("contoVeil").classList.remove("aperto");
  if (daDove && daDove.isConnected) daDove.focus({ preventScroll: true }); daDove = null;
}
/* il gruppo o le carte cambiano mentre il pannello è aperto: si vede subito */
suGruppo(() => { if (chiSeiAperto()) disegna(); }); suCarte(() => { if (chiSeiAperto()) disegna(); });

$("contoFoglio").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || !D) return;
  const d = b.dataset, ha = k => k in d;
  if (ha("fcPassa")) { D.passa(d.fcPassa); return chiudiChiSei(); }
  if (ha("fcCongeda")) { chiudiChiSei(); return apriCongedo(d.fcCongeda); }
  if (ha("fcRichiama")) { b.disabled = true; return richiamaPg(d.fcRichiama).then(ok => { if (ok) chiudiChiSei(); else b.disabled = false; }); }
  if (ha("fcNome")) { chiudiChiSei(); return apriPersona(); }
  if (ha("fcNuovo")) { chiudiChiSei(); return D.nuovoPersonaggio(); }
  if (ha("fcCampagna")) { chiudiChiSei(); return D.cambiaCampagna(d.fcCampagna); }
  if (ha("fcManda")) { chiudiChiSei(); return apriManda(); }
  if (ha("fcNuovaCampagna")) { chiudiChiSei(); return D.nuovaCampagna(); }
  if (ha("fcChiudi")) return chiudiChiSei();
  /* un tocco solo: il pannello dice già che servirà di nuovo il PIN, niente seconda conferma */
  if (ha("fcEsci")) { chiudiChiSei(); return D.esci(); }
  if (ha("fcCrediti")) {
    const giu = $("contoFoglio").querySelector(".fc-crediti");
    if (giu) giu.remove(); else b.closest("p").insertAdjacentHTML("afterend", `<p class="nota fc-crediti">${CREDITI} <button class="fc-link" data-fc-misure type="button">Misure dello schermo</button></p>`);
    b.setAttribute("aria-expanded", String(!giu)); return;
  }
  /* le misure dello schermo: servono solo per capire, da una foto, un difetto che si vede su un telefono */
  if (ha("fcMisure")) {
    const giu = $("contoFoglio").querySelector(".fc-numeri");
    if (giu) giu.remove(); else b.closest("p").insertAdjacentHTML("afterend", `<pre class="fc-numeri">${misure().map(esc).join("\n")}</pre>`);
  }
});
$("contoVeil").addEventListener("click", chiudiChiSei);
document.addEventListener("keydown", e => { if (e.key === "Escape" && chiSeiAperto()) chiudiChiSei(); });
