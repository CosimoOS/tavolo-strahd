/* La terza sezione della barra in basso: "Profilo" per i giocatori, "Campagna" per il master.
   Qui stanno le cose che non servono durante il gioco: il gruppo (personaggi e giocatori, js/gruppoMaster.js),
   le copie di sicurezza, le regole del tavolo e gli ultimi accessi (solo il master). */
import { PERSONAGGI, nomeDi, profilo as profiloDi, suGruppo } from "./personaggi/index.js";
import { opzioni, suOpzioni } from "./campagna.js";
import { apriConsegna, daVedere } from "./consegne.js";
import { versioni, rimetti, scaricaCopia, leggiCopia, ripristinaCopia, elencoAccessi } from "./copie.js";
import { ricaricaScheda, riepilogoPg, apriSchedaMaster } from "./scheda.js";
import { avviaGruppoMaster, datiGruppo, htmlGruppo, clicGruppo } from "./gruppoMaster.js";
import { htmlCampagna } from "./pc/campagna.js";
import { apriCatalogo, contaCatalogo, suCatalogo } from "./oggettiCampagna.js";
import { icona } from "./icone.js";
import { CONFIG } from "./config.js";
import { alCambioSchermo, invito, suComputer, tieniPosto } from "./schermo.js";
import { STORICO_GRUPPO } from "./regole/gruppo.js";
import { dettoCatalogo } from "./regole/catalogo.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const quando = t => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const MOTIVI = { uso: "durante il gioco" };

let arch = null, P = null, dm = false, toast = () => {};
let scheda = null, lista = null, conferma = null, copia = null, accessi = null, occupato = false;

export function avviaAltro({ archivio, profilo, avvisa, nuovoPersonaggio }) {
  arch = archivio; P = profilo; dm = !!profilo.master; toast = avvisa;
  scheda = null; lista = null; conferma = null; copia = null; accessi = null;
  avviaGruppoMaster({ archivio, avvisa, riepilogo: riepilogoPg, apriScheda: apriSchedaMaster, dominio: CONFIG.dominioEmail, pinProva: CONFIG.pinProva, nuovoPersonaggio,
    accessi: id => ((accessi || []).find(a => a.id === id) || {}).lista || [] });
}
/* le regole del tavolo o il gruppo cambiano (anche dal telefono di un altro): la pagina si ridisegna */
export const ridisegnaAltro = () => seAperta();
const seAperta = () => { if (P && !$("vistaAltro").hidden) disegna(); };
suOpzioni(seAperta); suGruppo(seAperta); suCatalogo(seAperta);
alCambioSchermo(seAperta);
document.addEventListener("schede:cambiate", () => { if (dm && !document.body.classList.contains("passi-aperta")) seAperta(); });
/** Si apre dalla barra in basso. */
export function mostraAltro() {
  disegna();
  if (dm) elencoAccessi().then(a => { accessi = a; disegna(); }).catch(() => {});
}

function disegna() {
  const el = $("vistaAltro"); if (!el || !P) return;
  tieniPosto(el, () => { el.innerHTML = !dm ? htmlGiocatore() : suComputer() ? htmlCampagna(perComputer()) : htmlMaster(); });
}
function htmlGiocatore() {
  const p = profiloDi(P.id) || P;
  return `<header class="testa-pagina"><h1>${esc(p.nome)}</h1>${p.sotto ? `<p>${esc(p.sotto)}</p>` : ""}</header>
    <section class="al-sez"><h2>Copie di sicurezza</h2>
      <p>La tua scheda si copia da sola mentre giochi: ogni mezz'ora, prima di salire di livello e a fine scontro.
        Le copie non si possono cancellare, nemmeno con il tuo PIN. Se qualcosa va storto, il master rimette una versione precedente.</p></section>`;
}

/* sul telefono una sezione sotto l'altra; sul computer la pagina è un'altra (js/pc/campagna.js), con gli stessi comandi */
const htmlMaster = () => `<header class="testa-pagina"><h1>Campagna</h1><p>Il gruppo, gli oggetti, le regole del tavolo, le copie di sicurezza</p></header>
  ${htmlConsegne()}${htmlGruppo()}${htmlOggetti()}${htmlCopie()}${htmlRegole()}${htmlAccessi()}`;
const perComputer = () => ({ gruppo: datiGruppo(accessi), regole: REGOLE.map(([k, nome, spiega]) => ({ k, nome, spiega, si: !!opzioni()[k] })),
  consegne: daVedere(), copie: { voci: vociCopie(), scheda, lista, conferma, daFile: copia, occupato, nomeDi } });
/* di che cosa si tengono le versioni: ogni scheda, il bestiario e il gruppo */
const vociCopie = () => [...Object.keys(PERSONAGGI).map(k => [k, PERSONAGGI[k].name]), ["dm-bestiario", "Bestiario"], [STORICO_GRUPPO, "Gruppo"]];
/* quello che un giocatore ha mandato e il master non ha ancora aperto (js/consegne.js) */
function htmlConsegne() {
  const v = daVedere();
  return v.length ? `<section class="al-sez gr"><h2>Dai giocatori</h2><div class="gr-righe">${v.map(c => `<button class="riga" data-al="consegna" data-k="${esc(c.k)}" type="button"><span class="riga-t"><b>${c.titolo}</b><small>${esc(c.quando)}</small></span>${icona("destra", "freccia")}</button>`).join("")}</div></section>` : "";
}
function htmlOggetti() {
  const n = contaCatalogo(), quanti = n ? dettoCatalogo({ ...n, mancano: 0 }) : "Carico…";
  return `<section class="al-sez gr"><h2>Oggetti della campagna</h2>
      <p>Le cose della vostra storia, con quello che fanno. Il gruppo le legge solo quando decidi tu; dargliele da qui le mette nello zaino.</p>
      <div class="gr-righe"><button class="riga" data-al="oggetti" type="button"><span class="riga-t"><b>Apri il catalogo</b><small>${quanti}</small></span>${icona("destra", "freccia")}</button></div>
      ${n && n.mancano ? `<p class="hint">${n.mancano === 1 ? "Una cosa nello zaino di qualcuno non ha ancora una descrizione" : `${n.mancano} cose negli zaini non hanno ancora una descrizione`}.</p>` : ""}</section>`;
}
function htmlCopie() {
  const voci = vociCopie();
  return `<section class="al-sez"><h2>Copie di sicurezza</h2>
      <p>Ogni scheda si copia da sola: ogni mezz'ora mentre si gioca, prima di salire di livello e a fine scontro. Nessuno può cancellare le copie, nemmeno con il PIN giusto.</p>
      <div class="al-azioni">
        <button class="btn up" data-al="scarica"${occupato ? " disabled" : ""}>Scarica una copia su file</button>
        <label class="btn">Ripristina da un file<input type="file" accept=".json,application/json" data-al-file hidden></label>
      </div>
      <p class="hint">Il file tienilo sul computer o su iCloud: contiene schede, bestiario, oggetti e regole del tavolo. Fallo ogni tanto, per esempio a fine sessione.</p>
      ${copia ? `<div class="al-conferma" role="alert"><p><b>Ripristinare la copia del ${esc(quando(copia.creata))}?</b><br>
        Rimette ${copia.percorsi.length} documenti (schede, bestiario, oggetti, regole). Lo scontro in corso non cambia. Prima di sovrascrivere, ogni scheda di adesso finisce nello storico.</p>
        <div class="al-azioni"><button class="btn" data-al="annulla-copia">Annulla</button><button class="btn up" data-al="ripristina"${occupato ? " disabled" : ""}>Ripristina</button></div></div>` : ""}
      <p class="lbl-sez">Versioni salvate</p>
      <div class="al-chips">${voci.map(([k, n]) => `<button class="chip${scheda === k ? " on" : ""}" data-al="scheda" data-k="${k}" aria-pressed="${scheda === k}">${esc(n)}</button>`).join("")}</div>
      ${scheda == null ? `<p class="hint">${invito("Tocca una scheda per vedere le sue copie.")}</p>`
        : lista == null ? `<p class="hint">Carico le copie…</p>`
        : !lista.length ? `<p class="hint">Ancora nessuna copia: si creano da sole mentre si gioca.</p>`
        : `<ul class="al-versioni">${lista.slice(0, 25).map((v, i) => `<li><span><b>${esc(quando(v.t))}</b><small>${esc(MOTIVI[v.motivo] || v.motivo)}${v.da ? ` · dal telefono di ${esc(nomeDi(v.da))}` : ""}${v.dati && v.dati.level ? ` · livello ${v.dati.level}` : ""}${v.dati && v.dati.hp != null ? ` · ${v.dati.hp} PF` : ""}</small></span>
            <button class="btn${conferma === i ? " rosso" : ""}" data-al="rimetti" data-i="${i}"${occupato ? " disabled" : ""}>${conferma === i ? invito("Tocca di nuovo per rimetterla") : "Rimetti"}</button></li>`).join("")}</ul>`}
    </section>`;
}
/* le regole del tavolo: [la voce in campagna/impostazioni, come si chiama, che cosa cambia] */
const REGOLE = [
  ["salitaLibera", "I giocatori salgono di livello da soli", `Spenta (la regola del vostro tavolo): il livello lo concedi tu dal Tavolo, e a loro si apre il passaggio di livello. Accesa: il pulsante «Sali di livello» è sempre sulle loro schede.`],
  ["tasha", "Privilegi opzionali e talenti del Calderone di Tasha", "Valgono per tutti: nel passaggio di livello compaiono anche le opzioni di Tasha."],
  ["scontroLeggero", "Scontro leggero: i dadi si tirano al tavolo", "Accesa: l'app tiene l'iniziativa, dice a chi tocca e gli mostra tutto quello che può fare; ognuno segna i propri punti ferita sulla scheda e tu tieni quelli dei nemici. Spenta: scontro completo, con attacchi, danni e tiri contro la morte fatti dall'app."],
  ["pozioniBonus", "Bere una pozione da soli costa l'azione bonus", "Regola della casa molto usata. Spenta: bere una pozione costa un'azione, come nel Manuale del giocatore. Darla a un compagno costa sempre un'azione."],
  ["munizioniInfinite", "Munizioni comuni infinite", "La regola del vostro tavolo: frecce e quadrelli normali non si contano, si contano solo le munizioni speciali (d'argento, magiche…), ognuna con il suo nome. Spenta: si conta ogni munizione, come nel Manuale del giocatore."],
];
const htmlRegole = () => `<section class="al-sez"><h2>Regole del tavolo</h2>
      ${REGOLE.map(([k, nome, spiega]) => `<label class="spunta"><input type="checkbox" data-al-reg="${k}"${opzioni()[k] ? " checked" : ""}> ${nome}</label>
      <p class="hint">${spiega}</p>`).join("")}
    </section>`;
function htmlAccessi() {
  return `<section class="al-sez"><h2>Ultimi accessi</h2>
      ${!accessi ? `<p class="hint">Carico…</p>` : `<ul class="al-accessi">${accessi.map(a => `<li><b>${esc(a.nome)}</b>${a.lista.length
        ? `<span>${esc(quando(a.lista[0].t))} · ${esc(a.lista[0].da)}</span>${a.lista.length > 1 ? `<small>prima: ${a.lista.slice(1, 4).map(x => esc(quando(x.t))).join(", ")}</small>` : ""}`
        : `<span>mai entrato con questa versione dell'app</span>`}</li>`).join("")}</ul>
        <p class="hint">Se vedi un accesso che non torna, cambia il PIN di quel profilo dalla console di Firebase.</p>`}
    </section>`;
}

/* ---------- tocchi ---------- */
async function apriVersioni(k) {
  scheda = k || null; lista = null; conferma = null; disegna();
  if (!scheda) return;
  const v = await versioni(k); if (scheda === k) { lista = v; disegna(); }
}
document.addEventListener("click", async e => {
  if (dm && clicGruppo(e)) return;
  const b = e.target.closest("#vistaAltro [data-al]"); if (!b || b.disabled) return;
  const az = b.dataset.al; if (az === "oggetti") return apriCatalogo();
  if (az === "consegna") return apriConsegna(b.dataset.k);
  try {
    if (az === "scheda") return await apriVersioni(b.dataset.k);
    if (az === "rimetti") {
      const i = +b.dataset.i;
      if (!lista || !lista[i]) return;
      if (conferma !== i) { conferma = i; return disegna(); }
      /* la versione scelta si tiene da parte: rimettere il gruppo può cambiare le schede del master, e allora la pagina
         si riapre da capo (elenco delle copie compreso) mentre il ripristino è ancora in corso */
      const quale = scheda, v = lista[i];
      occupato = true; disegna();
      await rimetti(quale, v);
      if (quale !== "dm-bestiario" && quale !== STORICO_GRUPPO) ricaricaScheda(quale, v.dati);   // anche questo telefono mostra subito la versione rimessa
      toast(`Rimessa la versione del ${quando(v.t)}`, 5000);
      conferma = null;
      if (scheda === quale) lista = await versioni(quale);
    }
    if (az === "scarica") {
      occupato = true; disegna();
      const r = await scaricaCopia();
      toast(`Copia scaricata: ${r.nome}`, 6000);
    }
    if (az === "annulla-copia") copia = null;
    if (az === "ripristina" && copia) {
      const c = copia;   // come sopra: se il file rimette anche il gruppo, la pagina può riaprirsi da capo nel frattempo
      occupato = true; disegna();
      const n = await ripristinaCopia(c);
      Object.entries(c.documenti).forEach(([p, d]) => { if (p.startsWith("personaggi/")) ricaricaScheda(p.slice(11), d); });
      copia = null; toast(`Ripristinati ${n} documenti`, 5000);
    }
  } catch (err) {
    toast(err && err.message && !/permission/i.test(err.message) ? err.message : "Non riuscito: controlla la connessione", 5000);
  } finally {
    occupato = false; disegna();
  }
});
document.addEventListener("change", async e => {
  const f = e.target.closest("#vistaAltro [data-al-file]");
  if (f && f.files[0]) {
    try { copia = await leggiCopia(f.files[0]); } catch (err) { toast(err.message, 5000); }
    f.value = ""; return disegna();
  }
  const di = e.target.closest("#vistaAltro [data-al-scheda]");
  if (di) return apriVersioni(di.value).catch(() => { toast("Le versioni non arrivano: controlla la connessione", 4000); });
  const r = e.target.closest("#vistaAltro [data-al-reg]");
  if (r) {
    try { await arch.scrivi("campagna/impostazioni", { ...opzioni(), [r.dataset.alReg]: r.checked }); toast("Regola del tavolo salvata"); }
    catch (_) { toast("Non salvato: controlla la connessione", 4000); r.checked = !r.checked; }
  }
});
