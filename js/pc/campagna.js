/* La pagina Campagna sul computer, per il master. Qui si disegna soltanto: i clic li ascoltano js/gruppoMaster.js (data-gr) e js/altro.js
   (data-al), gli stessi del telefono, e aprono le stesse finestre.
     al centro    i personaggi, i giocatori con l'ultimo accesso, chi adesso non gioca; accanto, se c'è posto, le regole del tavolo
     a destra     le copie di sicurezza: il file con tutto, e le versioni salvate di ogni scheda
   L'aspetto: css/pc-tavolo.css, «la campagna». */
import { iniziata } from "../regole/campagne.js";
import { elencoNomi } from "../regole/gruppo.js";
import { avatar } from "../stemmi.js";
import { attr, esc, piu, testaMaster, titolo, vuoto } from "./disegno.js";

const quando = t => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const MOTIVI = { uso: "durante il gioco" };

/** gruppo: datiGruppo() di js/gruppoMaster.js · regole: [{ k, nome, spiega, si }] · copie: { voci: [[id, nome]], scheda, lista, conferma, daFile, occupato, nomeDi } */
export const htmlCampagna = ({ gruppo, regole, copie, consegne = [] }) => `<div class="pag pag-campagna">${testata(gruppo.g)}
  <div class="pag-corpo"><div class="pag-centro" data-scorre="campagna"><div class="pag-largo cp-due">
      <div class="cp-gente">${htmlConsegne(consegne)}${htmlPersonaggi(gruppo)}${htmlPersone(gruppo)}${htmlCongedati(gruppo)}</div>${htmlRegole(regole)}</div></div>
    <aside class="pag-des cp-copie" data-scorre="copie" aria-label="Copie di sicurezza">${htmlCopie(copie)}</aside></div></div>`;

const testata = g => testaMaster({
  titolo: "Campagna",
  sotto: [esc(g.nome), g.chiusa && "conclusa", iniziata(g.inizio) || `<button type="button" class="cp-inizio" data-gr="campagna">scrivi quando è iniziata</button>`].filter(Boolean).join(" · "),
  comandi: `<button type="button" class="btn" data-gr="campagna">Modifica la campagna</button>`,
});

/* ---------- chi c'è: tre tabelle con le stesse colonne, così i nomi restano in fila ---------- */
const tabella = (colonne, righe) => `<table class="tb cp-tab"><colgroup><col class="cp-c1"><col class="cp-c2"><col></colgroup><thead><tr>${colonne.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${righe}</tbody></table>`;
const capo = (nome, sotto = "", segno = "") => `<th scope="row"><span class="cp-chi">${segno}<span><button type="button" class="tb-nome">${esc(nome)}</button>${sotto ? `<small>${sotto}</small>` : ""}</span></span></th>`;
const poco = t => `<span class="tb-poco">${t}</span>`;

const rigaPg = (p, seconda) => `<tr data-gr="pg" data-k="${attr(p.k)}">${capo(p.nome, "", avatar(p.stemma, { classe: "av" }))}<td class="tb-testo">${esc(seconda)}</td><td>${p.giocatore ? esc(p.giocatore) : poco(p.senzaNome ? "manca il nome" : "nessuno")}</td></tr>`;
const htmlPersonaggi = ({ inGioco }) => `<section>${titolo("Personaggi", "", piu(`data-gr="nuovo-pg"`, "Nuovo personaggio", "Nuovo personaggio"))}
    ${inGioco.length ? tabella(["Nome", "Classe e livello", "Giocatore"], inGioco.map(p => rigaPg(p, p.classe)).join("")) : vuoto("Nessun personaggio in gioco. Li crei tu, oppure ognuno crea il suo la prima volta che entra.")}</section>`;
const htmlCongedati = ({ via }) => via.length ? `<section>${titolo("Congedati", "adesso non giocano: la loro scheda resta salvata com'era")}${tabella(["Nome", "Perché", "Giocatore"], via.map(p => rigaPg(p, p.motivo)).join(""))}</section>` : "";

/* solo l'ultimo: quelli di prima stanno nella finestra che si apre dalla riga */
const entrata = v => !v ? poco("carico…") : !v.length ? poco("mai, finora") : `${esc(quando(v[0].t))}<small>${esc(v[0].da)}</small>`;
const htmlPersone = ({ persone, nota }) => `<section>${titolo("Giocatori", "", piu(`data-gr="nuovo-giocatore"`, "Aggiungi un giocatore", "Aggiungi un giocatore"))}
    ${tabella(["Nome", "Gioca", "Ultimo accesso"], persone.map(p => `<tr ${p.master ? `data-gr="persona"` : `data-gr="giocatore" data-k="${attr(p.id)}"`}>
      ${capo(p.nome, `${p.scritto ? "" : `${p.master ? "scrivi il tuo nome" : "scrivi come si chiama"} · `}entra come «${esc(p.id)}»`)}
      <td class="tb-testo">${p.master ? "fa il master" : p.gioca.length ? esc(elencoNomi(p.gioca)) : poco("nessun personaggio")}</td><td>${entrata(p.entrate)}</td></tr>`).join(""))}
    ${persone.length > 1 ? "" : `<p class="pc-nota">Ancora nessun giocatore: aggiungi chi gioca, poi ognuno crea il suo personaggio (o lo crei tu).</p>`}
    <p class="pc-nota">All'ingresso ognuno sceglie il suo nome e scrive il suo PIN. ${esc(nota)} Se vedi un accesso che non torna, il PIN di quel profilo si cambia dalla console di Firebase.</p></section>`;

/* quello che un giocatore ha mandato e il master non ha ancora aperto */
const htmlConsegne = v => v.length ? `<section class="cp-consegne">${titolo("Dai giocatori")}${v.map(c => `<button type="button" class="cp-consegna" data-al="consegna" data-k="${attr(c.k)}"><span><b>${c.titolo}</b><small>${esc(c.quando)}</small></span><span class="btn">Apri</span></button>`).join("")}</section>` : "";

/* ---------- le regole del tavolo ---------- */
const htmlRegole = regole => `<section class="cp-regole">${titolo("Regole del tavolo")}<div>${regole.map(r =>
  `<label class="cp-regola"><input type="checkbox" data-al-reg="${r.k}"${r.si ? " checked" : ""}><span><b>${r.nome}</b><small>${r.spiega}</small></span></label>`).join("")}</div></section>`;

/* ---------- le copie ---------- */
const htmlCopie = c => { const spento = c.occupato ? " disabled" : ""; return `${titolo("Copie di sicurezza")}
    <p class="pc-nota">Ogni scheda si copia da sola: ogni mezz'ora mentre si gioca, prima di salire di livello e a fine scontro. Nessuno può cancellare le copie, nemmeno con il PIN giusto.</p>
    <h3>Un file con tutto</h3>
    <div class="cp-file"><button type="button" class="btn" data-al="scarica"${spento}>Scarica una copia</button>
      <label class="btn">Ripristina da un file<input type="file" class="sr" accept=".json,application/json" data-al-file></label></div>
    ${c.daFile ? `<div class="al-conferma" role="alert"><p><b>Ripristinare la copia del ${esc(quando(c.daFile.creata))}?</b><br>Rimette quello che c'è nel file: schede, bestiario, oggetti e regole. Lo scontro in corso non cambia, e ogni scheda di adesso finisce prima tra le versioni salvate.</p>
      <div class="cp-file"><button type="button" class="btn" data-al="annulla-copia">Annulla</button><button type="button" class="btn up" data-al="ripristina"${spento}>Ripristina</button></div></div>`
      : `<p class="pc-nota">Tienilo sul computer o su iCloud, e scaricane uno ogni tanto, per esempio a fine sessione.</p>`}
    <h3>Le versioni salvate</h3>
    <label class="cp-quale"><span>Di chi</span><select data-al-scheda><option value="">Scegli una scheda</option>${c.voci.map(([k, n]) => `<option value="${attr(k)}"${c.scheda === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
    ${!c.scheda ? "" : !c.lista ? `<p class="pc-vuoto" role="status">Carico le versioni…</p>` : !c.lista.length ? `<p class="pc-vuoto">Ancora nessuna: si creano da sole mentre si gioca.</p>`
      : `<ul class="cp-versioni">${c.lista.slice(0, 25).map((v, i) => rigaVersione(c, v, i, spento)).join("")}</ul>`}`; };
const rigaVersione = (c, v, i, spento) => { const d = v.dati || {}, armata = c.conferma === i; return `<li${armata ? " data-armata" : ""}><span><b>${esc(quando(v.t))}</b>
      <small>${[MOTIVI[v.motivo] || v.motivo, v.da && `da ${c.nomeDi(v.da)}`, d.level && `livello\u00a0${d.level}`, d.hp != null && `${d.hp}\u00a0PF`].filter(Boolean).map(esc).join(" · ")}</small>
      ${armata ? `<small role="alert">Prende il posto di quella di adesso, che resta tra le versioni salvate.</small>` : ""}</span>
      <button type="button" class="btn ${armata ? "rosso" : "link"}" data-al="rimetti" data-i="${i}"${spento}>${armata ? "Rimettila" : "Rimetti"}</button></li>`; };
