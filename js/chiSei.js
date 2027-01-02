/* Il foglio «Chi sei»: si apre dall'avatar in alto a destra (sul computer in fondo al menu). È un foglio come tutti gli altri (js/passi.js).
   In cima la persona (il suo nome, non quello del personaggio); poi i suoi personaggi, quelli congedati, le campagne; in fondo «Cambia
   profilo». Il foglio sa solo disegnare e chiamare: che cosa succede lo decide chi lo apre (js/scheda.js, js/app.js). */
import { PERSONAGGI, gruppoAttuale, profilo, suGruppo } from "./personaggi/index.js";
import { divisi } from "./regole/gruppo.js";
import { carte, suCarte } from "./campagne.js";
import { dalGiorno, ordina } from "./regole/campagne.js";
import { parolaPiuLunga } from "./regole/testo.js";
import { apriCongedo, apriPersona, motivoCongedo, richiamaPg } from "./gruppo.js";
import { FREGIO, aggiungi, esc, ico, lista, riga, stemma, tinte } from "./disegno/pezzi.js";
import { metti } from "./disegno/morph.js";
import { apriManda, puoMandare } from "./consegne.js";
import { finestra, finestraAperta } from "./passi.js";
import { misure } from "./schermo.js";

/* il credito che la licenza delle regole libere chiede di mostrare: sta un livello sotto, in fondo al foglio */
const CREDITI = `Questo lavoro include materiale del <a href="https://dnd.wizards.com/it/resources/systems-reference-document" target="_blank" rel="noopener">System Reference Document 5.1</a> («SRD 5.1») di Wizards of the Coast LLC, concesso in licenza <a href="https://creativecommons.org/licenses/by/4.0/legalcode.it" target="_blank" rel="noopener">Creative Commons Attribuzione 4.0 Internazionale</a>.`;

/* { accesso, campagna, scheda: () => id aperto, classe: id → «Guerriero 7», passa: id →, esci, nuovoPersonaggio, cambiaCampagna: id →, nuovaCampagna } */
let D = null, giu = {};   // giu: che cosa si è aperto: i crediti e le misure dello schermo in fondo, e «Gestisci» accanto ai personaggi
export function avviaChiSei(d) { D = d; }
const aperto = () => { const f = finestraAperta(); return f && f.chiave === "chi" && f.aperta ? f : null; };

const QUESTO = `<span class="questo">${ico("fatto")}<span class="sr">quello di adesso</span></span>`;
const parte = (titolo, dentro, accanto = "") => dentro ? `<section><header><h3>${titolo}</h3>${accanto}</header>${dentro}</section>` : "";
const pg = (k, che, dopo) => riga({ ...che, cl: "mossa", prima: stemma(PERSONAGGI[k].stemma, { piena: true }), n: esc(PERSONAGGI[k].name), dopo });
const pulsante = (att, k, nome, tono = "") => `<button type="button" class="b piccolo${tono}" ${att}="${esc(k)}" aria-label="${nome} ${esc(PERSONAGGI[k].name)}">${nome}</button>`;

function personaggi(p) {
  if (p.master) return "";
  const ora = D.scheda(), vis = p.personaggi.filter(k => PERSONAGGI[k]), { via, caduti } = divisi(gruppoAttuale(), p.congedati.filter(k => PERSONAGGI[k])), fuori = (titolo, v) => parte(titolo, v.length ? `<div class="via-l">${lista(v.map(k => pg(k, { s: esc(motivoCongedo(k)) }, pulsante("data-fc-richiama", k, "Richiama"))))}</div>` : "");
  /* di solito si sceglie con chi giocare. Congedare e richiamare stanno dietro «Gestisci»; se in gioco non c'è più nessuno sono già davanti */
  const cura = giu.gestisci || !vis.length, altri = via.length + caduti.length;
  const stato = k => cura ? pulsante("data-fc-congeda", k, "Congeda") : k === ora ? `<span class="in-uso">In uso</span>` : pulsante("data-fc-passa", k, "Usa", " pieno");
  return parte("I tuoi personaggi", (vis.length ? `<div class="carta">${lista(vis.map(k => pg(k, { s: esc(D.classe(k)) }, stato(k))))}</div>` : "") + aggiungi("data-fc-nuovo", "Nuovo personaggio"),
      vis.length ? `<button type="button" class="b piccolo" data-fc-gestisci aria-expanded="${!!cura}">${cura ? "Fatto" : "Gestisci"}</button>` : "")
    + (cura && altri ? fuori("Congedati", via) + fuori("Caduti", caduti) : "");
}
function campagne(accesso) {
  const g = gruppoAttuale(), altre = ordina(carte(), { di: accesso }).filter(c => c.id !== D.campagna);
  const sotto = c => esc([c.chiusa ? "conclusa" : "", dalGiorno(c.inizio), c.master === accesso ? "sei il master" : ""].filter(Boolean).join(", "));
  return parte(altre.length ? "Le tue campagne" : "Campagna", lista([riga({ n: esc(g.nome), s: sotto(g), dopo: altre.length ? QUESTO : "" }),
      ...altre.map(c => riga({ apre: `data-fc-campagna="${esc(c.id)}"`, n: esc(c.nome), s: sotto(c) })),
      ...(puoMandare() ? [riga({ apre: "data-fc-manda", n: "Manda un file al master", s: "creature o oggetti" })] : [])]) + aggiungi("data-fc-nuova-campagna", "Nuova campagna"));
}
function html() {
  const p = profilo(D.accesso); if (!p) return "";
  const nome = p.persona || (p.master ? "Master" : "Chi sei?");
  return `<div class="app isola chi-sei${p.master ? " argento" : ""}" style="${tinte(p.stemma)}">
      <div class="ste-t"><div><h2 style="--lettere:${Math.max(1, parolaPiuLunga(nome))}">${esc(nome)}</h2>
        <p class="poco">${p.master && p.persona ? "Master, entri" : "Entri"} come «${esc(p.id)}»</p><button type="button" class="b piccolo${p.persona ? "" : " pieno"}" data-fc-nome>${p.persona ? "Cambia nome" : "Scrivi il tuo nome"}</button></div></div>${FREGIO}
      ${p.master ? "" : personaggi(p) + FREGIO}${campagne(p.id)}
      <section class="in-calce"><p>Cambiando profilo, per rientrare servirà di nuovo il PIN.</p><button type="button" data-fc-crediti aria-expanded="${!!giu.crediti}">Crediti</button>
        ${giu.crediti ? `<p>${CREDITI}</p><button type="button" data-fc-misure aria-expanded="${!!giu.misure}">Misure dello schermo</button>${giu.misure ? `<pre>${misure().map(esc).join("\n")}</pre>` : ""}` : ""}</section>
    </div><div class="fondo"><button type="button" class="btn" data-fc-esci>Cambia profilo</button></div>`;
}
function disegna() {
  const f = aperto(), h = f && D && html(); if (!f) return;
  if (h) metti(document.querySelector("#passi .passo"), h); else f.chiudi(true);
}
export function apriChiSei() {
  if (!D) return;
  giu = {};
  finestra({ chiave: "chi", titolo: "Chi sei", onClick: tocco, rinfresca: disegna }).mostra(html());
}
export function chiudiChiSei() { const f = aperto(); if (f) f.chiudi(true); }
/* il gruppo o le carte cambiano mentre il foglio è aperto: si vede subito */
suGruppo(disegna); suCarte(disegna);

/* chi apre un'altra finestra non chiude questa: la chiude lei, aprendosi */
function tocco(e) {
  const b = e.target.closest("button"), f = aperto(); if (!b || !D || !f) return;
  const d = b.dataset, ha = k => k in d;
  if (ha("fcPassa")) { f.via(); return D.passa(d.fcPassa); }
  if (ha("fcCongeda")) return apriCongedo(d.fcCongeda);
  if (ha("fcRichiama")) { b.disabled = true; return richiamaPg(d.fcRichiama).then(ok => { if (ok) f.via(); else b.disabled = false; }); }
  if (ha("fcNome")) return apriPersona();
  if (ha("fcNuovo")) { f.chiudi(true); return D.nuovoPersonaggio(); }
  if (ha("fcCampagna")) { f.chiudi(true); return D.cambiaCampagna(d.fcCampagna); }
  if (ha("fcManda")) return apriManda();
  if (ha("fcNuovaCampagna")) { f.chiudi(true); return D.nuovaCampagna(); }
  /* un tocco solo: il foglio dice già che servirà di nuovo il PIN, niente seconda conferma */
  if (ha("fcEsci")) { f.chiudi(true); return D.esci(); }
  /* le misure dello schermo servono solo per capire, da una foto, un difetto che si vede su un telefono */
  if (ha("fcCrediti")) { giu = { ...giu, crediti: !giu.crediti, misure: false }; return disegna(); }
  if (ha("fcGestisci")) { giu.gestisci = !giu.gestisci; return disegna(); }
  if (ha("fcMisure")) { giu.misure = !giu.misure; return disegna(); }
}
