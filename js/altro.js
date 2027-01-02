/* La pagina Campagna, solo per il master: le cose che non servono durante il gioco. A sinistra l'indice (chi c'è, le regole del tavolo, le
   copie di sicurezza, gli accessi), accanto la parte scelta; sul telefono l'indice è la pagina e la parte scelta ne prende il posto.
   Le finestre dei personaggi e dei giocatori stanno in js/gruppoMaster.js (data-gr), le copie in js/copie.js. */
import { PERSONAGGI, nomeDi, suGruppo } from "./personaggi/index.js";
import { opzioni, suOpzioni } from "./campagna.js";
import { apriConsegna, daVedere } from "./consegne.js";
import { adesso, versioni, rimetti, scaricaCopia, leggiCopia, ripristinaCopia, elencoAccessi } from "./copie.js";
import { diarioDelMaster, diarioInBreve } from "./diario.js";
import { ricaricaScheda, riepilogoPg, apriSchedaMaster } from "./scheda.js";
import { avviaGruppoMaster, datiGruppo, clicGruppo } from "./gruppoMaster.js";
import { metti } from "./disegno/morph.js";
import { aggiungi, esc, fatti, FR, FREGIO, ico, interr, lista as elenco, riga, stemma, testa } from "./disegno/pezzi.js";
import { CONFIG } from "./config.js";
import { alCambioSchermo, suComputer } from "./schermo.js";
import { iniziata, inVigore } from "./regole/campagne.js";
import { elencoNomi, STORICO_GRUPPO } from "./regole/gruppo.js";

const $ = id => document.getElementById(id);
const quando = t => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const MOTIVI = { uso: "durante il gioco" };

let arch = null, P = null, dm = false, toast = () => {};
/* lista: le versioni di una scheda, quante: fin dove si vedono · scelta: quella che si sta per rimettere, accanto a com'è adesso { v, ora, guaio }
   copia: il file letto, guaio: il ripristino che si è fermato («copia» non riuscita, o intanto «cambiata») */
let scheda = null, lista = null, quante = 25, scelta = null, copia = null, accessi = null, occupato = false;
let parte = "personaggi", dentro = false;   // la parte aperta; dentro: sul telefono si è entrati in una parte

export function avviaAltro({ archivio, profilo, avvisa, nuovoPersonaggio }) {
  arch = archivio; P = profilo; dm = !!profilo.master; toast = avvisa;
  scheda = null; lista = null; scelta = null; copia = null; accessi = null; parte = "personaggi"; dentro = false;
  avviaGruppoMaster({ archivio, avvisa, riepilogo: riepilogoPg, apriScheda: apriSchedaMaster, dominio: CONFIG.dominioEmail, pinProva: CONFIG.pinProva, nuovoPersonaggio,
    accessi: id => ((accessi || []).find(a => a.id === id) || {}).lista || [] });
}
/* le regole del tavolo o il gruppo cambiano (anche dal telefono di un altro): la pagina si ridisegna */
export const ridisegnaAltro = () => seAperta();
const seAperta = () => { if (P && !$("vistaAltro").hidden) disegna(); };
suOpzioni(seAperta); suGruppo(seAperta);
alCambioSchermo(seAperta);
document.addEventListener("schede:cambiate", () => { if (dm && !document.body.classList.contains("passi-aperta")) seAperta(); });
/** Si apre dal menu: sul telefono dall'indice. */
export function mostraAltro() {
  dentro = false;
  disegna();
  if (dm) elencoAccessi().then(a => { accessi = a; disegna(); }).catch(() => {});
}
/** Dal Tavolo, toccando un avviso: la parte che lo riguarda. */
export function apriParte(k) { parte = k; dentro = true; disegna(); }

function disegna() {
  const el = $("vistaAltro"); if (!el || !P || !dm) return;
  const D = datiGruppo(accessi), voci = indice(D), io = D.persone.find(p => p.master);
  metti(el, `<div class="pag"><div class="doppia indice${dentro ? " dentro" : ""}"><div class="elenco"><h1>Campagna</h1>
      ${consegne()}
      <ul><li>${riga({ apre: `data-gr="campagna"`, n: esc(D.g.nome), s: maiuscola([D.g.chiusa && "conclusa", iniziata(D.g.inizio) || "aggiungi la data di inizio"].filter(Boolean).join(", ")) })}</li>
        <li>${riga({ apre: `data-gr="persona"`, cl: "con-ste", prima: stemma("dm", { piatto: true }), n: esc(io.nome), s: io.scritto ? "Master" : "Scrivi il tuo nome" })}</li></ul>${FREGIO}
      <ul>${voci.map(([k, n, sotto, dopo]) => `<li><button type="button" class="riga" data-al="parte" data-k="${k}"${k === parte ? ` aria-current="true"` : ""}><span><b>${n}</b><small>${sotto}</small></span>${dopo ? `<span class="dopo">${dopo}${FR}</span>` : FR}</button></li>`).join("")}</ul>
      ${suComputer() ? "" : `${FREGIO}<ul><li>${riga({ apre: "data-conto", n: "Cambia profilo o campagna", s: "Esci o passa a un'altra campagna" })}</li></ul>`}</div>
    <div class="foglio" data-mk="${parte}"><div><button type="button" class="indietro" data-al="su">${ico("sinistra")}Campagna</button>${PARTI[parte](D)}</div></div></div></div>`);
}
/* quello che un giocatore ha mandato e il master non ha ancora aperto (js/consegne.js) */
function consegne() {
  const v = daVedere();
  return v.length ? `<ul data-mk="consegne">${v.map(c => `<li>${riga({ apre: `data-al="consegna" data-k="${esc(c.k)}"`, n: c.titolo, s: esc(c.quando) })}</li>`).join("")}</ul>` : "";
}
const ultima = p => p.entrate && p.entrate[0];
function indice(D) {
  const vigore = inVigore(REGOLE.map(([k,,, breve]) => [k, breve]), opzioni()), gente = D.persone.filter(p => !p.master), u = accessi && D.persone.filter(ultima).sort((a, b) => ultima(b).t - ultima(a).t)[0];
  return [["personaggi", "Personaggi", `${D.inGioco.length} in gioco${D.via.length ? `, ${D.via.length} in congedo` : ""}${D.caduti.length ? `, ${D.caduti.length} ${D.caduti.length === 1 ? "caduto" : "caduti"}` : ""}`],
    ["persone", "Giocatori", !gente.length ? "Ancora nessuno" : gente.every(p => p.scritto) ? esc(gente.map(p => p.nome).join(", ")) : `${gente.length}, scrivi come si chiamano`],
    ["regole", "Regole del tavolo", esc(vigore.nomi), vigore.quante],
    ["diario", "Diario del gruppo", maiuscola(diarioInBreve())],
    ["copie", "Copie di sicurezza", "Scarica, confronta o ripristina"],
    ["accessi", "Ultimi accessi", !accessi ? "Carico…" : u ? `${esc(u.nome)}, ${esc(quando(ultima(u).t))}` : "Ancora nessuno"]];
}
const rigaPg = (p, s) => riga({ apre: `data-gr="pg" data-k="${esc(p.k)}"`, cl: "con-ste", prima: stemma(p.stemma, { piatto: true }), n: esc(p.nome), s: esc(s) });
/* lo stemma di una persona è quello del primo personaggio che gioca; chi non ne ha non ne mostra uno a caso */
const stemmaDi = (D, p) => { if (p.master) return stemma("dm", { piatto: true }); const v = D.inGioco.find(x => D.g.personaggi[x.k].di === p.id); return v ? stemma(v.stemma, { piatto: true }) : `<span></span>`; };
const rigaPersona = (D, p, s) => riga({ apre: p.master ? `data-gr="persona"` : `data-gr="giocatore" data-k="${esc(p.id)}"`, cl: "con-ste", prima: stemmaDi(D, p), n: esc(p.nome), s });
const regola = (n, t, dopo = "") => `<div class="regola"><div><h3>${n}</h3><p>${t}</p></div>${dopo}</div>`;
const PARTI = {
  personaggi: D => `${testa("Personaggi", aggiungi(`data-gr="nuovo-pg"`, "Nuovo"))}
    ${D.inGioco.length ? elenco(D.inGioco.map(p => rigaPg(p, `${p.classe}, ${p.giocatore ? `gioca ${p.giocatore}` : p.senzaNome ? "manca il nome di chi gioca" : "senza giocatore"}`))) : `<p class="poco">Nessun personaggio in gioco. Li crei tu, oppure ognuno crea il suo la prima volta che entra.</p>`}
    ${D.via.length ? `<section><h2>In congedo</h2><p class="poco">Adesso non giocano: la loro scheda resta com'era.</p>${elenco(D.via.map(p => rigaPg(p, p.motivo)))}</section>` : ""}
    ${D.caduti.length ? `<section><h2>Caduti</h2><p class="poco">La loro storia è finita, la loro scheda resta.</p>${elenco(D.caduti.map(p => rigaPg(p, p.motivo)))}</section>` : ""}`,
  persone: D => `${testa("Giocatori", aggiungi(`data-gr="nuovo-giocatore"`, "Nuovo"))}
    ${elenco(D.persone.map(p => rigaPersona(D, p, `${p.master ? "fa il master" : p.gioca.length ? `gioca ${esc(elencoNomi(p.gioca))}` : "nessun personaggio in gioco"}${p.scritto ? "" : `, ${p.master ? "scrivi il tuo nome" : "scrivi come si chiama"}`}`)))}
    <p class="poco nota-f">All'ingresso ognuno tocca il suo personaggio e scrive il suo PIN. ${esc(D.nota)}</p>`,
  regole: () => `${testa("Regole del tavolo")}<div class="regole">${REGOLE.map(([k, n, t]) => regola(n, t, interr(`data-al="regola" data-k="${k}"`, opzioni()[k], n))).join("")}</div>`,
  diario: () => diarioDelMaster(),
  copie: () => htmlCopie(),
  accessi: D => `${testa("Ultimi accessi")}${!accessi ? `<p class="poco">Carico…</p>` : `${elenco(D.persone.map(p => rigaPersona(D, p, ultima(p) ? `${esc(quando(ultima(p).t))}, ${esc(ultima(p).da)}` : "mai, finora")))}
    <p class="poco nota-f">Se vedi un accesso che non torna, il PIN di quella persona si cambia dalla console di Firebase.</p>`}`,
};
/* di che cosa si tengono le versioni: ogni scheda, il bestiario e il gruppo */
const vociCopie = () => [...Object.keys(PERSONAGGI).map(k => [k, PERSONAGGI[k].name]), ["dm-bestiario", "Bestiario"], [STORICO_GRUPPO, "Gruppo"]];
/* quanto c'è in una versione, in un numero solo: i punti ferita di una scheda, le creature del bestiario, chi c'è nel gruppo */
const conta = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
const misura = (id, d) => !d ? "Niente" : id === "dm-bestiario" ? conta((d.creature || []).length, "creatura", "creature") : id === STORICO_GRUPPO ? conta(Object.keys(d.personaggi || {}).length, "personaggio", "personaggi") : `${d.hp} PF`;
const eScheda = id => id !== "dm-bestiario" && id !== STORICO_GRUPPO;
/* prima di rimettere una versione: com'è adesso accanto a come tornerebbe. Se la copia di adesso non riesce si resta qui, e lo si dice */
function confronto() {
  const { v, ora, guaio } = scelta, adessoE = misura(scheda, ora), P = PERSONAGGI[scheda], spento = occupato ? " disabled" : "";
  const [capo, detto] = guaio === "copia" ? ["Ripristino sospeso", `La copia di sicurezza non è riuscita. ${eScheda(scheda) && ora ? `La scheda è ancora a ${adessoE}.` : "Non è cambiato niente."}`]
    : guaio === "cambiata" ? ["Ripristino sospeso", `Intanto è cambiata, e qui sopra la vedi com'è adesso${ora ? `: ${adessoE}` : ""}. Se vuoi ancora la copia, rimettila.`]
    : ["Rimetti questa copia?", "Prima si salva una copia di adesso. Se non riesce, non cambia niente."];
  return `<div class="confronto" id="alConfronto" tabindex="-1" data-mk="confronto">${riga({ cl: P ? "con-ste" : "", prima: P ? stemma(P.stemma, { piatto: true }) : "", n: esc((vociCopie().find(([k]) => k === scheda) || [])[1]), s: `Copia del ${esc(quando(v.t))}${v.dati && v.dati.level ? `, livello ${v.dati.level}` : ""}` })}
    ${fatti([[adessoE, "Adesso"], [misura(scheda, v.dati), "Copia scelta"]])}
    <div role="${guaio ? "alert" : "status"}"><h3${guaio ? ` class="male"` : ""}>${capo}</h3><p>${esc(detto)}</p></div>
    <div class="azioni"><button type="button" class="b" data-al="lascia"${spento}>Annulla</button><button type="button" class="b pieno" data-al="rimetti"${spento}>${occupato ? "Copio…" : guaio === "copia" ? "Riprova la copia" : "Rimetti"}</button></div></div>`;
}
function htmlCopie() {
  const spento = occupato ? " disabled" : "", fermo = copia && copia.guaio;
  return `${testa("Copie di sicurezza")}
    <p class="sotto">Ogni scheda si copia da sola: ogni mezz'ora mentre si gioca, prima di salire di livello e a fine scontro. Nessuno può cancellare le copie.</p>
    ${copia ? `<div class="confronto" role="alert"><h3${fermo ? ` class="male"` : ""}>${fermo ? "Ripristino sospeso" : `Ripristinare la copia del ${esc(quando(copia.creata))}?`}</h3><p>${fermo === "copia" ? "Una copia di sicurezza non è riuscita. Non è cambiato niente, in nessuna scheda." : fermo ? "Intanto qualcosa è cambiato, e non ho scritto niente. Se vuoi ancora la copia, ripristinala." : "Rimette quello che c'è nel file: schede, bestiario, oggetti e regole. Lo scontro in corso non cambia, e ogni scheda di adesso finisce prima tra le versioni salvate."}</p>
      <div class="azioni"><button type="button" class="b" data-al="annulla-copia"${spento}>Annulla</button><button type="button" class="b pieno" data-al="ripristina"${spento}>${occupato ? "Copio…" : fermo === "copia" ? "Riprova la copia" : "Ripristina"}</button></div></div>`
      : `<div class="azioni"><button type="button" class="b pieno" data-al="scarica"${spento}>Scarica una copia</button><label class="b">Ripristina da un file<input type="file" class="sr" accept=".json,application/json" data-al-file></label></div>
      <p class="poco nota-f">Tieni il file sul computer o su iCloud, e scaricane uno ogni tanto, per esempio a fine sessione.</p>`}
    ${FREGIO}<section><h2>Le versioni di prima</h2><label class="quale"><span class="sr">Di chi</span><select data-al-scheda><option value="">Scegli una scheda</option>${vociCopie().map(([k, n]) => `<option value="${esc(k)}"${scheda === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>${ico("giu")}</label>
    ${!scheda ? "" : scelta ? confronto() : !lista ? `<p class="poco" role="status">Carico le versioni…</p>` : !lista.length ? `<p class="poco">Ancora nessuna: si creano da sole mentre si gioca.</p>`
      : `<div class="regole">${lista.slice(0, quante).map(v => { const d = v.dati || {};
        return regola(esc(quando(v.t)), [MOTIVI[v.motivo] || v.motivo, v.da && `da ${nomeDi(v.da)}`, d.level && `livello ${d.level}`, misura(scheda, v.dati)].filter(Boolean).map(esc).join(", "),
          `<button type="button" class="b piccolo" data-al="confronta" data-t="${v.t}" aria-label="Confronta la copia del ${esc(quando(v.t))}"${spento}>Confronta</button>`); }).join("")}</div>${lista.length > quante ? `<button type="button" class="b altre-v" data-al="altre">Mostra le versioni precedenti</button>` : ""}`}</section>`;
}
const maiuscola = t => t[0].toUpperCase() + t.slice(1);
/* le regole del tavolo: [la voce in campagna/impostazioni, come si chiama, che cosa cambia, il nome breve per l'indice] */
const REGOLE = [
  ["salitaLibera", "I giocatori salgono di livello da soli", "Spenta: il livello lo concedi tu dal Tavolo. Accesa: «Sali di livello» è sempre sulle loro schede.", "salita libera"],
  ["tasha", "Privilegi opzionali e talenti del Calderone di Tasha", "Valgono per tutti: nel passaggio di livello compaiono anche le opzioni di Tasha.", "Tasha"],
  ["scontroLeggero", "Scontro leggero: i dadi si tirano al tavolo", "Accesa: l'app tiene l'iniziativa, dice a chi tocca e gli mostra tutto quello che può fare; ognuno segna i propri punti ferita sulla scheda e tu tieni quelli dei nemici. Spenta: scontro completo, con attacchi, danni e tiri contro la morte guidati passo passo.", "scontro leggero"],
  ["pozioniBonus", "Bere una pozione da soli costa l'azione bonus", "Regola della casa molto usata. Spenta: bere una pozione costa un'azione, come nel Manuale del giocatore. Darla a un compagno costa sempre un'azione.", "pozioni con l'azione bonus"],
  ["munizioniInfinite", "Munizioni comuni infinite", "La regola del vostro tavolo: frecce e quadrelli normali non si contano, si contano solo le munizioni speciali (d'argento, magiche…), ognuna con il suo nome. Spenta: si conta ogni munizione, come nel Manuale del giocatore.", "munizioni comuni infinite"],
];

/* ---------- tocchi ---------- */
async function apriVersioni(k) {
  scheda = k || null; lista = null; quante = 25; scelta = null; disegna();
  if (!scheda) return;
  const v = await versioni(k); if (scheda === k) { lista = v; disegna(); }
}
async function cambiaRegola(k) {
  try { await arch.scrivi("campagna/impostazioni", { ...opzioni(), [k]: !opzioni()[k] }); toast("Regola del tavolo salvata"); }
  catch (_) { toast("Non salvato: controlla la connessione", 4000); }
  disegna();
}
document.addEventListener("click", async e => {
  if (dm && clicGruppo(e)) return;
  const b = e.target.closest("#vistaAltro [data-al]"); if (!b || b.disabled) return;
  const az = b.dataset.al; 
  if (az === "parte") { parte = b.dataset.k; dentro = true; disegna(); return $("vistaAltro").scrollTo(0, 0); }
  if (az === "su") { dentro = false; return disegna(); }
  if (az === "regola") return cambiaRegola(b.dataset.k);
  if (az === "consegna") return apriConsegna(b.dataset.k);
  if (occupato) return;   // un tocco doppio non ne fa partire due
  try {
    if (az === "altre") { quante += 25; return; }
    if (az === "lascia") { scelta = null; return; }
    if (az === "confronta") {
      const quale = scheda, v = lista && lista.find(x => x.t === +b.dataset.t); if (!v) return;
      const ora = await adesso(quale); if (scheda !== quale) return;
      scelta = { v, ora, guaio: "" }; disegna(); $("alConfronto").focus({ preventScroll: true }); $("alConfronto").scrollIntoView({ block: "nearest" }); return;
    }
    if (az === "rimetti" && scelta) {
      /* la versione scelta si tiene da parte: rimettere il gruppo può cambiare le schede del master, e allora la pagina
         si riapre da capo (elenco delle copie compreso) mentre il ripristino è ancora in corso */
      const quale = scheda, c = scelta, { v } = c; let fatto = false;
      occupato = true; disegna();
      try { fatto = await rimetti(quale, v, c.ora); if (!fatto) c.guaio = "cambiata"; } catch (_) { c.guaio = "copia"; }
      if (!fatto) { c.ora = await adesso(quale).catch(() => c.ora); return; }   // quello che si dice («è ancora a 40 PF») è riletto, non ricordato
      if (eScheda(quale)) ricaricaScheda(quale, v.dati);   // anche questo telefono mostra subito la versione rimessa
      toast(`Rimessa la versione del ${quando(v.t)}`, 5000);
      scelta = null;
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
      let n = 0; try { n = await ripristinaCopia(c); if (!n) c.guaio = "cambiata"; } catch (_) { c.guaio = "copia"; }
      if (!n) return;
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
});
