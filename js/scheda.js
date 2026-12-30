/* La scheda del personaggio. È la logica della scheda originale, quasi riga per riga:
   cambia solo da dove arrivano i dati (archivio.js) e quali personaggi mostra (dipende dal profilo). */
import { AB, ABN, CONDS, COINS, SK, prof, sg, clone, calcola, attacchiOrdinati, danniDi, normalizza, quantita, conQuantita } from "./regole/base.js";
import { talento } from "./regole/talenti.js";
import { stiliPer } from "./regole/stili.js";
import { etichettaIncantesimo, vantaggioConcentrazione } from "./regole/magia.js";
import { opzioni, suOggetti, suOpzioni } from "./campagna.js";
import { neRestano, scorte, usaMunizione } from "./regole/munizioni.js";
import { caricheDi, danniScritti, diciCariche, segnoMagico } from "./regole/attacchi.js";
import { maxIspirazione, nascosti, sottoRisorsa } from "./regole/aMano.js";
import { conMassimo, massimo, danno, cura, riduci, segmentiBarra } from "./regole/pf.js";
import { colpo, statoMorte, avvisoMorte, notaDanno, anteprimaPf } from "./regole/morte.js";
import { descrivi } from "./regole/modifiche.js";
import { riposo } from "./regole/riposo.js";
import { aiPunti, neRestaAncora } from "./regole/testo.js";
import { caScritta } from "./regole/armature.js";
import { conAddosso } from "./regole/numeri.js";
import { posti, segniPuliti, toccaScheda } from "./regole/losanghe.js";
import { pezziCa } from "./regole/tabelle.js";
import { confronta, inBreve } from "./regole/confronta.js";
import { difesaDi, perOggetto, quantoCosta, spendiCariche } from "./regole/oggetti.js";
import { gruppiZaino, rigaZaino, mettiDaParte, riprendi, scorda, maxSintonia } from "./regole/zaino.js";
import { apri as apriMoneta, htmlMonete, segnaMonete } from "./regole/monete.js";
import { puoSalire, livelloPrima, viaFino } from "./regole/livelli.js";
import { attive, aElenco, opzioniDi, quanteDi, tocca, raccogli, ripulisci } from "./regole/scelte.js";
import { comeNovita, mancanti } from "./regole/percorso.js";
import { altriIncantesimi, conto, daScegliere } from "./regole/magieScelte.js";
import { annuncio, cheArriva, completaPrimo, numeriCambiati, pfDelLivello, sali } from "./regole/salita.js";
import { prontoAsi, riconosciAsi, statoAsi, voceAsi } from "./regole/aumenti.js";
import { origineTag } from "./regole/origine.js";
import { differenze, rimetti } from "./regole/annulla.js";
import { spiega } from "./regole/condizioni.js";
import { datiTurno } from "./regole/datiTurno.js";
import { appenaLibero } from "./regole/attesa.js";
import { titoloFinestra } from "./regole/schermo.js";
import { alCambioSchermo, invito, suComputer, tieniPosto } from "./schermo.js";
import { PERSONAGGI, gruppoAttuale, profilo as profiloDi, suGruppo } from "./personaggi/index.js";
import { elencoNomi, persona } from "./regole/gruppo.js";
import { CAMPAGNA_BASE } from "./regole/campagne.js";
import { apriChiSei, chiudiChiSei } from "./chiSei.js";
import { stemma, avatar } from "./stemmi.js";
import { icona } from "./icone.js";
import { versione } from "./copie.js";
import { chiudiPannello, finestra, lasciando, occupata, rivelazione } from "./passi.js";
import { asiHtml, asiScritto, asiTocco, talentoInVista } from "./aumento.js";
import { apriIncantesimi } from "./sceltaIncantesimi.js";
import { apriScelta, chiaveRiga, elencoScelte, giaTutte, portaHtml, rivelaLivello, sceltaHtml as disegnaScelta } from "./scelteFinestra.js";
import { testoColpito } from "./regole/battaglia.js";
import { cdConcentrazione } from "./regole/tavolo.js";
import { apriCosa } from "./cose/apri.js";
import { rigaEffetto, senzaEffetto } from "./cose/effetto.js";
import { rinfresca } from "./cose/pagina.js";
import { contaCatalogo, descrivi as descriviNelCatalogo, segretoDi, suCatalogo, svela } from "./oggettiCampagna.js";
import { appenaNoti } from "./regole/catalogo.js";
import { avviaSchedaPc, cosaAperta, disegnaSchedaPc, sistemaCondivisi } from "./pc/scheda.js";
import { avviaBarraPc, disegnaBarraPc, segnaSalvata } from "./pc/barra.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const attr = t => esc(t).replace(/"/g, "&quot;");

/* ---------- stato ----------
   ids: i personaggi di questo profilo · cur: quello mostrato · C: le sue regole · S: il suo stato */
let arch = null, ids = [], cur = null, C = null, S = null;
const STATE = {}, LOADED = {};
let ascolti = [], canWrite = true;
const saving = {}, pending = {}, timers = {};
let lastMove = null, floatTimer = null, onScontro = () => {}, onScheda = () => {}, onAltro = () => {};

function D() { return calcola(C, S); }
/* ciò che serve alle finestre che cambiano la scheda: le regole, lo stato di adesso, i numeri e come si salva.
   motivo: se c'è, prima si tiene una copia nello storico */
const ctx = {
  get C() { return C; }, get S() { return S; }, get X() { return D(); },
  salva(N, motivo) { if (motivo) versione(cur, clone(S), motivo, true); Object.assign(S, N); change(); },
  /* come salva, ma lascia «Annulla» per qualche secondo: rimette solo le voci che sono cambiate (regole/annulla.js) */
  conAnnulla(N, testo, motivo) { const prima = clone(S); ctx.salva(N, motivo); ctx.ricorda(testo, prima); },
  /* «Annulla» per una modifica già salvata: prima è la scheda com'era */
  ricorda(testo, prima) { remember(testo, { who: cur, ...differenze(prima, S) }); },
  /* un'arma o un oggetto che adesso non ha più con sé: { arma: id } o { i: posto nello zaino } */
  daParte: quale => metti(quale),
  avvisa: (t, ms) => toast(t, ms),
  /* il master sulla scheda di un altro: un oggetto che il gruppo non conosce, ma il suo catalogo sì → { k, d } */
  segreto: t => perMaster ? segretoDi(t) : null, svela, get master() { return perMaster; },
  /* e uno che non c'è neanche lì: si scrive da qui, e si torna sulla sua pagina. null finché il catalogo non è arrivato */
  get descrivi() { return perMaster && contaCatalogo() ? descriviNelCatalogo : null; },
};

function showFloat(t, undo, ms) {
  $("floatTxt").textContent = t; $("undoHp").hidden = !undo; $("float").classList.toggle("plain", !undo); $("float").hidden = false;
  clearTimeout(floatTimer); floatTimer = setTimeout(hideLast, ms || (undo ? 8000 : 3200));
}
export function toast(t, ms) { showFloat(t, false, ms); }
/** Un avviso con «Annulla» per qualcosa che non è la scheda aperta (il catalogo del master): fai() rimette com'era. */
export function toastConAnnulla(t, fai) { remember(t, { fai }); }
function setSync(state, txt) { const el = $("sync"); el.className = "dot " + state; el.title = txt; $("syncTxt").textContent = txt; segnaSalvata(state, txt); }

/* le monete: cinque tessere, e i pulsanti solo di quella toccata. Il disegno è fermo: vedi js/regole/monete.js */
$("purse").innerHTML = htmlMonete();
let monetaAperta = null;

/* ---------- disegno della scheda ----------
   Il telefono e il computer hanno due impaginazioni diverse degli stessi dati: qui sotto quella del telefono, in js/pc/scheda.js quella del
   computer. In comune ci sono le losanghe, le cinque monete e le note. */
const losanga = piena => `<i class="losanga${piena ? " piena" : ""}" aria-hidden="true"></i>`;
/* sul computer, dopo il disegno, il fuoco della tastiera torna sul comando premuto */
function render() {
  if (!S) return;
  tieniPosto($("vistaScheda"), () => {
    segnaTitolo();
    if (suComputer()) disegnaSchedaPc(); else disegnaScheda();
    segnaLosanghe();
    segnaMonete($("purse"), S.coins, monetaAperta);
    if (document.activeElement !== $("notes")) $("notes").value = S.notes;
    aggiornaNavPf();
  });
  document.dispatchEvent(new Event("scheda:aggiornata"));
  /* un livello, o un'altra sottoclasse, può far entrare o uscire gli incantesimi: la voce nella barra segue subito, senza cambiare pagina */
  if (magiaInBarra !== null && magiaInBarra !== haMagia()) { if (sezione() === "magia" && magiaInBarra) vaiA("scheda"); else segnaBarra(); }
}
/* le losanghe: VUOTE = ancora disponibili, piene = già usate (scelta di Cosimo). Solo l'ispirazione va al contrario: piena = ce l'hai.
   Sulla scheda si contano gli usi spesi */
const disegnate = new WeakMap(), losanghe = (el, h) => { if (disegnate.get(el) !== h) { el.innerHTML = h; disegnate.set(el, h); } };
function segnaLosanghe() {
  document.querySelectorAll("#vistaScheda .pips[data-res]").forEach(el => {
    const k = el.dataset.res, max = +el.dataset.max, avere = el.hasAttribute("data-avere");
    const pieni = posti((S.segni || {})[k], S[k], max, avere); let h = "";
    for (let i = 0; i < max; i++) { const piena = pieni.includes(i), on = avere ? piena : !piena; h += `<button class="pip${piena ? " on" : ""}" type="button" data-k="${k}" data-i="${i}"${avere ? " data-avere" : ""} aria-label="${on ? (avere ? "Ce l'hai: tocca per usarla" : "Disponibile: tocca per spenderla") : (avere ? "Non ce l'hai" : "Già usata: tocca per riaverla")}"></button>`; }
    losanghe(el, h);
  });
  document.querySelectorAll("#vistaScheda .pips[data-death]").forEach(el => {
    const k = el.dataset.death === "s" ? "deathS" : "deathF", pieni = posti((S.segni || {})[k], S[k], 3, true); let h = "";
    for (let i = 0; i < 3; i++) h += `<button class="pip${pieni.includes(i) ? " mark" : ""}" type="button" data-dk="${k}" data-i="${i}" aria-label="Tiro contro morte ${i + 1}"></button>`;
    losanghe(el, h);
  });
}
/* i livelli li concede il master (Campagna): si sale solo con il suo via, o se ha acceso la salita libera. avvisi: ciò che la scheda dice in
   cima finché non si fa, in ordine d'importanza (il 1° livello da completare, il livello concesso, una scelta rimasta indietro) */
function datiLivello() {
  const L = S.level, libera = opzioni().salitaLibera, concesso = viaFino(opzioni().salite, cur, C.finoAl), delMaster = !perMaster && !libera && L < concesso;
  const righe = C.percorso ? C.percorso(S) : [], daFare = mancanti(righe), mancano = concesso - L, daMaster = ((opzioni().salite || {})[cur] || 0) >= concesso;
  const sopra = daMaster ? (mancano > 1 ? `Il master ti ha concesso ${mancano} livelli` : "Il master ti ha concesso un livello") : `Parte dal ${concesso}°: ancora ${mancano} ${mancano === 1 ? "livello" : "livelli"}`;
  const avvisi = primoDaFare() ? [{ fa: "primo", sopra: "Il 1° livello non è completo", testo: "Fai le scelte" }] : [
    delMaster && { fa: "sali", sopra, testo: `Sali al livello ${L + 1}` },
    daFare.length && canWrite && { fa: "scelte", sopra: daFare.length === 1 ? "Resta una scelta da fare" : `Restano ${daFare.length} scelte da fare`, testo: daFare[0].def.titolo }].filter(Boolean);
  return { righe, daFare, avvisi, puoSalire: !delMaster && puoSalire({ livello: L, concesso, libera, master: perMaster }),
    puoAnnullare: S.history.length > 0 && (perMaster || !!libera || !!concesso) };
}
/* una cosa che si conta: toccando il nome si apre la sua pagina; accanto le losanghe. Tanti punti (le mani del paladino, il ki) si contano a numeri */
function rigaRisorsa(r) {
  const resto = Math.max(0, r.max - (S[r.k] || 0)), numeri = r.punti || r.max > 12;
  const passo = n => `<button class="btn step" type="button" data-pool="${attr(r.k)}" data-n="${n}" data-max="${r.max}" aria-label="${n < 0 ? "Spendi" : "Riprendi"} ${Math.abs(n)}: ${attr(r.nome)}">${n < 0 ? "−" : "+"}${Math.abs(n)}</button>`;
  return `<div class="res${numeri ? " riserva" : ""}"><button class="what apre" type="button" data-apri="ris:${attr(r.k)}"><b>${esc(r.nome)}${numeri ? ` <span class="di">${resto}/${r.max}</span>` : ""}</b><small>${esc(sottoRisorsa(r))}</small></button>
    <div class="act">${numeri ? (r.max >= 10 ? [-5, -1, 1] : [-1, 1]).map(passo).join("") : `<div class="pips" data-res="${attr(r.k)}" data-max="${r.max}"></div>`}</div></div>`;
}
/* un attacco: il nome, per colpire, i danni. Se la cosa con cui si attacca ha delle cariche (la Mazza del terrore) stanno qui: poche sono
   losanghe da toccare, tante si leggono sotto il nome e si spendono dalla sua pagina. Se ancora non contano si legge che cosa manca */
function rigaAttacco(a) {
  const c = caricheDi(S, a.n), poche = !!c && !c.manca && c.max <= 6;
  const riga = `<button class="att-riga" type="button" data-apri="atk:${attr(a.id)}"><span class="riga-t"><b>${esc(a.n)}${segnoMagico(a) ? `<span class="plus">+${segnoMagico(a)}</span>` : ""}</b><small>${esc(a.d)}</small>${c && !poche ? `<small>${diciCariche(c)}</small>` : ""}</span>
    <span class="att-num"><span class="oro" title="Per colpire">${sg(a.hit)}</span>${danniDi(a).length ? `<span title="Danni">${danniScritti(a)}</span>` : ""}</span></button>`;
  return poche ? `<div class="att-voce">${riga}<div class="att-car"><span class="pips" data-res="${attr(c.k)}" data-max="${c.max}"></span></div></div>` : riga;
}
/* un oggetto dello zaino: la losanga se è in sintonia, il nome, in piccolo che cos'è, quanti sono */
/* per il master: una cosa che ha già descritto nel suo catalogo, e che il gruppo non conosce ancora */
const tenuto = r => !r.d && perMaster && !!segretoDi(r.t);
const rigaOggetto = r => `<button class="ogg-riga" type="button" data-apri="ogg:${r.i}">${r.sintonia ? `${losanga(true)}<span class="visually-hidden">In sintonia: </span>` : ""}<span class="riga-t"><b>${esc(r.nome)}</b>${r.sotto ? `<small>${tenuto(r) ? "il gruppo non sa che cos'è" : esc(aiPunti(r.sotto))}</small>` : ""}</span>${r.n > 1 ? `<span class="num quanti">×${r.n}</span>` : ""}${icona("destra", "freccia")}</button>`;
/* sotto a un elenco, ciò che si è tolto e si può rimettere */
let VIA = [];
const viaHtml = tipo => { const v = VIA.filter(x => x.tipo === tipo); return v.length ? `<button class="via-riga" type="button" data-apri="via:${tipo}">${v.length === 1 ? `Tolto: ${esc(v[0].nome)}` : `${v.length} tolti: ${esc(v.map(x => x.nome).join(", "))}`}</button>` : ""; };
function disegnaScheda() {
  VIA = nascosti(C, S); const X = D(), L = X.L, lv = datiLivello(), avviso = fa => lv.avvisi.find(a => a.fa === fa);
  $("charName").textContent = C.name; $("klassName").textContent = C.classe; $("subclass").textContent = C.sub;
  $("subclass").hidden = !C.sub; $("subclass").previousSibling.textContent = C.sub ? " · " : "";
  disegnaChi();
  if ($("crest").dataset.tipo !== C.stemma) { $("crest").innerHTML = stemma(C.stemma, { piena: true }); $("crest").dataset.tipo = C.stemma; }
  $("tags").innerHTML = C.tags.map(t => { const g = origineTag(C, S, t); return g ? `<button class="tag-da" type="button" data-apri="gru:${attr(g)}">${esc(t)}</button>` : `<span>${esc(t)}</span>`; }).join("") + `<span class="tag-az"><button class="tag-mod" type="button" data-apri="chi">Modifica</button><button class="tag-mod" type="button" data-apri="agg">Aggiungi</button></span>`;
  /* con il via del master non c'è il pulsantino: una fascia grande in cima alla scheda (e la finestra che si apre da sola) */
  $("lvV").textContent = L; $("lvUp").hidden = !lv.puoSalire;
  const salita = avviso("sali"), indietro = avviso("scelte");
  $("primoFascia").hidden = !avviso("primo"); $("salitaFascia").hidden = !salita; $("scelteFascia").hidden = !indietro;
  if (salita) { $("salitaFasciaSu").textContent = salita.sopra; $("salitaFasciaTxt").textContent = salita.testo; }
  $("scelteFascia").innerHTML = indietro ? `<span><small>${indietro.sopra}</small><b>${esc(indietro.testo)}</b></span>${icona("destra")}` : "";
  $("scelteSec").hidden = !lv.daFare.length; $("scelteLista").innerHTML = elencoScelte(lv.daFare, canWrite);
  $("undoLv").hidden = !lv.puoAnnullare;
  $("caV").textContent = X.ca; $("iniV").textContent = sg(X.ini); $("iniL").textContent = C.ready(L) ? "Iniz. vant." : "Iniziativa"; $("spdV").textContent = X.vel;
  [["caV", "ca"], ["spdV", "vel"], ["iniV", "ini"], ["ppNum", "pp"]].forEach(([id, k]) => $(id).parentNode.classList.toggle("cambiato", !!X.segni[k]));
  disegnaEffetti();
  $("ppNum").textContent = X.pp;
  $("resist").hidden = !X.res.length && !S.temp && !S.riduzione;
  $("resist").innerHTML = (S.temp ? `<span class="tmp">+${S.temp} PF temporanei</span>` : "") +
    (S.riduzione ? `<span class="perso">Massimo ridotto di ${S.riduzione} (vero ${S.maxhp})</span>` : "") + X.res.map(r => `<button type="button" data-apri="res">Resiste: ${esc(r.toLowerCase())}</button>`).join("");
  $("bcV").textContent = sg(X.P); $("ppV").textContent = "Percezione passiva " + X.pp;
  /* tutto ciò che ha usi da contare, in un elenco solo (classi, sottoclassi, razza, scritte a mano, dadi vita). Gli slot stanno con gli incantesimi */
  $("risorse").innerHTML = C.contate(L, X, S).map(rigaRisorsa).join("") + viaHtml("ris");
  $("atkNota").hidden = !(C.atkNota && C.atkNota(L)); $("atkNota").textContent = C.atkNota ? C.atkNota(L) : "";
  /* munizioni: le speciali per nome; le comuni solo se il master ha spento "Munizioni comuni infinite" */
  $("munRow").innerHTML = scorte(S, opzioni().munizioniInfinite).map(m => `<div class="ammo"><button class="riga-t apre" type="button" data-apri="mun:${attr(m.id)}"><b>${esc(m.nome)}</b></button>
    <button class="btn step" data-mun="${attr(m.id)}" data-d="-1" aria-label="Togli una: ${attr(m.nome)}">−</button><b class="num">${m.n}</b>
    <button class="btn step" data-mun="${attr(m.id)}" data-d="1" aria-label="Aggiungi una: ${attr(m.nome)}">+</button></div>`).join("");
  renderIncantesimi(L, X);
  const ispira = maxIspirazione(C, S);
  $("inspRow").hidden = !ispira; $("inspRow").querySelector(".pips").dataset.max = ispira; $("inspTxt").textContent = `${S.insp || 0} su ${ispira} · vantaggio a un tiro`;
  $("atkTxt").innerHTML = `<button class="in-riga" type="button" data-apri="num:attacchi">${X.perAzione > 1 ? `${X.perAzione} per azione` : "uno per azione"}</button> · <button class="in-riga" type="button" data-apri="num:critico">critico ${X.critMin >= 20 ? "con 20" : `${X.critMin}–20`}</button>`;
  /* a 0 PF la carta dei PF lo dice: numero rosso, lo stato accanto al titolo, i tiri contro la morte sotto la barra */
  const am = avvisoMorte(S);
  document.querySelector(".pf").classList.toggle("a-terra", S.hp === 0);
  $("pfStato").hidden = !am.etichetta; $("pfStato").textContent = am.etichetta; $("pfStato").dataset.stato = statoMorte(S);
  $("pfMorte").hidden = !(S.hp === 0 || S.deathS || S.deathF); $("pfMorteNota").hidden = !am.nota; $("pfMorteNota").textContent = am.nota;
  $("navPf").classList.toggle("a-terra", S.hp === 0);

  /* PF: il massimo è quello ridotto (se c'è una riduzione); sulla barra i temporanei chiari e il massimo perso a righe */
  const mx = massimo(S), b = segmentiBarra(S), pct = Math.max(0, Math.min(1, S.hp / mx));
  $("hpNow").textContent = S.hp; $("hpMax").textContent = mx; $("hpTemp").hidden = !S.temp; $("hpTemp").textContent = "+" + (S.temp || 0);
  $("miniHp").textContent = S.hp + (S.temp ? "+" + S.temp : ""); $("miniMax").textContent = "/" + mx;
  $("gFill").style.width = b.vita + "%";
  $("gTemp").hidden = !b.temp; $("gTemp").style.left = b.vita + "%"; $("gTemp").style.width = b.temp + "%";
  $("gPerso").hidden = !b.perso; $("gPerso").style.width = b.perso + "%";
  $("hpBar").setAttribute("aria-valuenow", S.hp); $("hpBar").setAttribute("aria-valuemax", mx);
  $("hpBar").dataset.state = pct <= .25 ? "low" : pct <= .5 ? "mid" : "ok";
  /* il massimo ridotto (maledizioni, morsi) lo segna solo il master, dalla scheda del personaggio */
  $("bMax").hidden = false; $("bMax").textContent = S.riduzione ? `Massimo ridotto di ${S.riduzione}${S.riduzioneFino === "riposo" ? ", fino al riposo lungo" : ""}: cambia` : "Riduci il massimo dei PF";

  $("abil").innerHTML = AB.map(k => `<button class="ab${X.segni[k] ? " cambiato" : ""}" type="button" data-apri="num:${k}"><span class="shield"><span class="lbl">${ABN[k]}</span><span class="mod">${sg(X.M[k])}</span><span class="sc">${X.scores[k]}</span></span><span class="ts${X.tsComp[k] ? " p" : ""}">TS ${sg(X.saves[k])}</span></button>`).join("");
  $("skills").innerHTML = X.skills.map(s => `<button class="sk${s.p ? " p" : ""}${s.m ? " m" : ""}" type="button" data-apri="num:ab:${attr(s.n)}"><span class="n">${s.n} <small>${ABN[s.a]}</small></span><span class="num">${sg(s.v)}</span></button>`).join("");
  $("atkBody").innerHTML = attacchiOrdinati(X).map(rigaAttacco).join("") + (X.atk.length ? "" : `<p class="vuoto">Nessun attacco: con «Aggiungi» scrivi un'arma.</p>`) + viaHtml("atk");

  $("feats").innerHTML = C.gruppiPrivilegi(L, X, S).map((g, i) => `<h3 class="feat-da"><button type="button" data-apri="gru:${attr(g.id)}">${esc(g.titolo)}${icona("destra")}</button></h3>${g.voci.map(([t, p], j) => `<button class="feat" type="button" data-apri="priv:${i}.${j}"><b>${esc(t)}</b><span>${esc(p)}</span></button>`).join("")}`).join("") + viaHtml("priv") + (lv.righe.length ? `<button class="via-riga" type="button" data-apri="scelte">Rivedi le scelte</button>` : "");
  $("kv").innerHTML = C.kv.map(([a, b], i) => `<button class="kv-riga" type="button" data-apri="kv:${i}"><small>${esc(a)}</small><span>${esc(b)}</span></button>`).join("") || `<p class="vuoto">Lingue, strumenti, armature: con «Aggiungi» le scrivi tu.</p>`;
  const dur = S.durate || {};
  /* si vedono solo le condizioni che hai, più "Aggiungi" che apre l'elenco intero (lo fa il CSS con .raccolte) */
  $("conds").classList.toggle("raccolte", !condAperte);
  $("conds").innerHTML = CONDS.map(c => `<button class="chip${S.conds.includes(c) ? " on" : ""}" data-c="${c}" aria-pressed="${S.conds.includes(c)}">${c}${S.conds.includes(c) && dur[c] ? ` <small>${dur[c]} ${dur[c] === 1 ? "round" : "round"}</small>` : ""}</button>`).join("")
    + `<button class="chip cond-apri solo-telefono" type="button" data-cond-apri aria-expanded="${condAperte}">${condAperte ? "Chiudi l'elenco" : `${icona("piu")}${S.conds.length ? "Aggiungi" : "Aggiungi una condizione"}`}</button>`;
  $("durata").hidden = !scegliDurata;
  if (scegliDurata) $("durata").innerHTML = `<span>${esc(scegliDurata)}: per quanto?</span>` + [[0, "Senza durata"], [1, "Fino al suo prossimo turno"], [10, "1 minuto (10 round)"]]
    .map(([n, t]) => `<button class="btn" data-dur="${n}">${t}</button>`).join("");
  $("concRiga").innerHTML = S.conc ? `<span class="conc-on">Concentrazione: <b>${esc(S.conc)}</b></span><button class="btn link" data-conc-fine>Termina</button>` : "";
  $("exh").textContent = S.exh;
  /* che cosa comportano le condizioni che hai, e l'indebolimento al livello in cui sei */
  const cosaFa = spiega({ conds: S.conds }), cosaInd = spiega({ exh: S.exh })[0];
  $("condSpiega").hidden = !cosaFa.length;
  $("condSpiega").innerHTML = cosaFa.map(x => `<p><b>${esc(x.nome)}</b>${esc(x.testo)}</p>`).join("");
  $("exhTxt").hidden = !cosaInd; $("exhTxt").textContent = cosaInd ? cosaInd.testo : "";
  $("attTxt").textContent = `Sintonia ${S.attuned.length} su ${maxSintonia(S, C)}`;
  /* lo zaino: una riga per oggetto, che dice solo ciò che dal nome non si capisce. Toccandola si apre la sua pagina (js/cose/oggetto.js) */
  const z = gruppiZaino(S), legenda = z.addosso.some(r => r.sintonia) ? ` <span>${losanga(true)}in sintonia</span>` : "";
  /* sotto il primo gruppo, di che cosa è fatta la CA; e la via per tornare al numero scritto a mano, se ce n'era uno diverso */
  const pezzi = pezziCa(X), ca = pezzi ? `<div class="ca-da"><p>CA <b>${X.ca}</b>: ${pezzi.map(([n, v]) => `${esc(n)} <b>${v}</b>`).join(", ")}</p>${caScritta(S, X.voci) == null ? "" : `<button class="btn link" type="button" data-ca-mano>Torna alla CA scritta a mano (${S.ca})</button>`}</div>` : "";
  $("zaino").innerHTML = [["Addosso e in sintonia", z.addosso, legenda], ["Nello zaino", z.zaino, ""]].filter(g => g[1].length)
    .map(([t, v, l], i) => `<h2 class="sez">${t}${l}</h2><section class="lista">${v.map(rigaOggetto).join("")}</section>${i ? "" : ca}`).join("") || `<section class="lista"><p class="vuoto">Lo zaino è vuoto. Con «Aggiungi» cerchi un oggetto e ne leggi la descrizione, o lo scrivi tu.</p></section>`;
  /* ciò che adesso non ha con sé ma può tornare, con com'era quando se n'è andato */
  $("daParteSec").hidden = !(S.daParte || []).length;
  $("daParte").innerHTML = (S.daParte || []).map(v => {
    const nome = rigaZaino(v.t, []).nome, era = [v.indossato && "addosso", v.sintonia && "in sintonia", v.armi.length && "tra gli attacchi"].filter(Boolean);
    const dal = v.dal ? `dal ${new Date(v.dal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "";
    return `<div class="dp-riga"><span class="riga-t"><b>${esc(nome)}</b><small>${esc(aiPunti([dal, era.length ? `era ${elencoNomi(era)}` : ""].filter(Boolean).join(" · ")))}</small></span>
      <button class="bv piccolo oro" type="button" data-riprendi="${v.id}">Riprendi</button><button class="x" type="button" data-scorda="${v.id}" aria-label="Togli per sempre ${esc(nome)}">${icona("chiudi")}</button></div>`;
  }).join("");
}

/* ---------- incantesimi ----------
   In cima, per ogni classe che lancia incantesimi (Petrus: Ranger e Druido), quanti ne ha e il pulsante per sceglierli
   (sceltaIncantesimi.js). Sotto, quelli che ha, divisi per livello con i loro slot; quelli della sottoclasse sono sempre pronti. */
const ICONA_CONC = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>`;
/* gli slot di questo personaggio: [{ liv, max, usati }] */
const slotDi = (L, X) => (C.risorse ? C.risorse(L, X, S) : []).filter(r => /^slot\d$/.test(r.k) && r.max > 0).map(r => ({ liv: +r.k.slice(4), max: r.max, usati: Math.min(r.max, S[r.k] || 0) }));
/* come si lancia, in breve: azione, azione bonus, reazione o un tempo più lungo; poi concentrazione, rituale */
const metaInc = etichettaIncantesimo;
function renderIncantesimi(L, X) {
  const magie = C.magie ? C.magie(L, X, S) : [], altri = altriIncantesimi(S), multi = magie.length > 1;
  $("spellSec").hidden = !magie.length && !altri.length;
  const num = (che, m, testo) => `<button class="in-riga" type="button" data-apri="num:${che}|${m.id}">${testo}</button>`;
  $("spellTxt").innerHTML = magie.map(m => `<span class="mag-num">${multi ? `${esc(m.nome)}: ` : ""}${num("magia", m, `<b>${sg(m.colpire)}</b> per colpire`)} · ${num("cd", m, `<b>CD ${m.cd}</b>`)}</span>`).join("") || (altri.some(i => i.ogg) ? "Te li danno i tuoi oggetti" : altri.length ? "Da un dono o da un talento" : "");
  $("concBanner").innerHTML = S.conc ? `<div class="conc-banner vetro"><span class="icona">${ICONA_CONC}</span><span class="riga-t"><b>${esc(S.conc)}</b><small>Concentrazione in corso</small></span><button class="bv piccolo" data-conc-fine type="button">Termina</button></div>` : "";
  /* di tutte le classi insieme, divisi per livello: gli slot sono in comune */
  const voci = [], visti = new Set();
  magie.forEach(mm => {
    const metti = i => { if (!visti.has(i.n)) { visti.add(i.n); voci.push({ i, id: mm.id, classe: multi ? mm.nome : "" }); } };
    if (mm.trucchetti) mm.trucchetti.scelti.forEach(metti);
    mm.fissi.forEach(metti); mm.scelti.forEach(metti);
  });
  const slot = slotDi(L, X), livelli = [...new Set([...voci.map(v => v.i.liv || 0), ...slot.map(x => x.liv)])].sort((a, b) => a - b);
  const pips = x => `<span class="pips" data-res="slot${x.liv}" data-max="${x.max}"></span>`;
  const attivo = `<span class="inc-attivo">attivo</span>`, concentra = i => `<button class="bv piccolo" data-conc="${esc(i.n)}" type="button">Concentrati</button>`;
  const azione = (i, liv) => S.conc === i.n ? attivo
    : liv ? `<button class="bv piccolo" data-lancia="${esc(i.n)}" data-liv="${liv}"${i.conc ? " data-conc-l" : ""} type="button">Lancia</button>`
    : i.conc ? concentra(i) : "";
  /* toccando un incantesimo si apre la sua pagina: che cosa fa per intero, la CD, Modifica e Togli */
  const riga = (i, id, classe, az) => `<div class="inc-riga"><button class="riga-t apre" type="button" data-apri="inc:${id}:${attr(i.n)}"><b>${esc(i.n)}</b><small>${esc(aiPunti(metaInc(i, classe)))}</small><span class="inc-testo">${esc(aiPunti(i.t))}</span></button><span class="inc-az">${az}</span></div>`;
  /* un livello senza incantesimi: la prima volta dice da dove si scelgono, poi a cosa servono comunque i suoi slot */
  const comeScegliere = "Ancora nessun incantesimo: sceglili qui sopra.";
  const slotLiberi = `Nessun incantesimo di questo livello: gli slot servono ${C.punizione ? "anche per le punizioni o " : ""}per lanciare più in alto quelli che hai.`;
  const quanti = magie.map(mm => {
    const c = conto(mm.scelti.length, mm.limite), t = mm.trucchetti && conto(mm.trucchetti.scelti.length, mm.trucchetti.limite), manca = daScegliere([mm]).length > 0;
    const testo = [t && `Trucchetti ${t.testo}`, `${mm.preparati ? "Preparati" : "Conosciuti"} ${c.testo}`].filter(Boolean).join(" · ");
    const dentro = `<span class="riga-t"><b>${multi ? esc(mm.nome) : perMaster ? "I suoi incantesimi" : "I tuoi incantesimi"}</b><small>${testo}</small></span>`;
    return canWrite ? `<button type="button" class="riga riga-scelta" data-inc="${mm.id}">${dentro}<span class="cosa${manca ? " ora" : ""}">${manca ? "Scegli" : "Cambia"}</span></button>` : `<div class="riga">${dentro}</div>`;
  }).join("");
  /* quelli che non vengono da una classe non spendono gli slot: hanno i loro usi, o le cariche dell'oggetto che li dà. Stanno sotto il suo nome */
  const usi = i => i.k && !i.cariche ? `<span class="pips" data-res="${attr(i.k)}" data-max="${i.max}"></span>` : "";
  const suo = i => S.conc === i.n ? attivo : i.cariche ? `<button class="bv piccolo" type="button" data-lancia-ogg="${attr(i.n)}" data-da="${attr(i.ogg)}">${i.potere ? "Usa" : "Lancia"}</button>` : i.conc ? concentra(i) : "";
  const sottoSuo = i => [metaInc(i), quantoCosta(i), i.cd != null && `CD ${i.cd}`, i.colpire != null && `${sg(i.colpire)} per colpire`].filter(Boolean).join(" · ");
  const rigaSua = (i, apri) => `<div class="inc-riga"><button class="riga-t apre" type="button" data-apri="${apri}"><b>${esc(i.n)}</b><small>${esc(aiPunti(sottoSuo(i)))}</small><span class="inc-testo">${esc(aiPunti(i.t))}</span></button><span class="inc-az">${usi(i)}${suo(i)}</span></div>`;
  const oggetti = perOggetto(S).map(g => `<h2 class="sez"><button class="in-riga" type="button" data-apri="ogg:${g.posto}">${esc(g.nome)}</button>${g.uso ? ` <span class="inc-slot"><button class="in-riga" type="button" data-apri="ogg:${g.posto}" aria-label="Cariche: ${g.uso.restano} su ${g.uso.max}">${g.uso.restano} su ${g.uso.max} cariche</button></span>` : ""}</h2>
    <section class="lista">${g.lista.map((i, n) => rigaSua(i, `oin:${g.posto}.${n}`)).join("")}</section>`).join("");
  const mani = altri.filter(i => !i.ogg), doni = oggetti + (mani.length ? `<h2 class="sez">Da doni e talenti</h2><section class="lista">${mani.map(i => rigaSua(i, `inc::${attr(i.n)}`)).join("")}</section>` : "");
  $("spellList").innerHTML = (quanti ? `<section class="lista mag-quanti">${quanti}</section>` : "") + livelli.map((liv, n) => {
    const x = slot.find(s => s.liv === liv), v = voci.filter(e => (e.i.liv || 0) === liv);
    return `<h2 class="sez">${liv ? `${liv}° livello` : "Trucchetti"} <span class="inc-slot">${x ? `${pips(x)}<button class="in-riga" type="button" data-apri="slot" aria-label="Slot di ${liv}° livello: ${x.max - x.usati} su ${x.max}">${x.max - x.usati} su ${x.max}</button>` : liv ? "" : "a volontà"}</span></h2>
      <section class="lista">${v.length ? v.map(({ i, id, classe }) => riga(i, id, classe, azione(i, liv))).join("")
        : `<div class="inc-riga"><span class="riga-t"><small>${!voci.length && !n ? comeScegliere : slotLiberi}</small></span></div>`}</section>`;
  }).join("") + doni + viaHtml("inc");
}

/* ---------- salvataggio ----------
   Ogni modifica ridisegna subito la scheda; il salvataggio parte mezzo secondo dopo l'ultimo tocco,
   così dieci tocchi veloci diventano una sola scrittura. */
/* una CA scritta che è proprio quella di ciò che si indossa la conta l'app, così segue la scheda (regole/numeri.js). Non mentre la si sta
   cambiando un passo alla volta: tra un numero e l'altro se ne può incontrare uno che torna per caso */
const CA_VISTA = {};
function contaCa(k, subito = false) {
  const St = STATE[k]; if (!St) return;
  if (subito || CA_VISTA[k] === St.ca) Object.assign(St, conAddosso(PERSONAGGI[k], St));
  CA_VISTA[k] = St.ca;
}
function change() {
  /* gli effetti legati alla concentrazione finiscono con lei (o quando ci si concentra su altro) */
  if (S && (S.effetti || []).some(e => e.dura === "conc" && e.perConc !== (S.conc || ""))) S.effetti = S.effetti.filter(e => e.dura !== "conc" || e.perConc === (S.conc || ""));
  const segni = S && segniPuliti(S); if (segni) S.segni = segni;   // dopo un riposo le losanghe ripartono
  contaCa(cur); render(); rinfresca();
  const k = cur;
  if (!LOADED[k] || !canWrite) return;
  clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 500);
}
async function flush(k) {
  delete timers[k];
  if (saving[k]) { pending[k] = true; return; }
  saving[k] = true; setSync("busy", "Salvataggio");
  try { await arch.scrivi("personaggi/" + k, clone(STATE[k])); setSync("ok", "Salvata"); versione(k, STATE[k]); }
  catch (e) {
    if (e && e.solaLettura) { canWrite = false; setSync("err", "Sola lettura"); toast("Questa scheda non è tua: puoi guardarla ma non modificarla", 5000); }
    else { setSync("err", "Non salvata"); toast("Modifica non salvata, riprovo alla prossima", 5000); }
  }
  saving[k] = false;
  if (pending[k]) { pending[k] = false; await flush(k); }
}
/* l'app va in secondo piano o si chiude: quello che aspettava mezzo secondo per essere salvato parte subito
   (chi segna i punti ferita e blocca subito il telefono non deve perdere il cambiamento) */
function salvaInSospeso() { for (const k of Object.keys(timers)) { clearTimeout(timers[k]); flush(k); } }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") salvaInSospeso(); });
addEventListener("pagehide", salvaInSospeso);

/* se il master cambia le regole del tavolo (Tasha), la scheda si ridisegna */
suOpzioni(() => { if (S) { render(); avvisaSalita(); } });
/* il master ha fatto conoscere un oggetto: chi ce l'ha ne legge la descrizione e i numeri lo contano; un avviso lo dice a tutti */
suOggetti((ora, prima) => {
  if (!S) return; render(); rinfresca();
  const v = perMaster ? [] : appenaNoti(prima, ora); if (v.length) toast(v.length === 1 ? `Adesso sapete che cos'è: ${v[0]}` : `Il master vi ha fatto conoscere ${v.length} oggetti`, 6000);
});
/* il master ha scritto o tolto qualcosa nel suo catalogo: lo zaino che sta guardando dice se il gruppo sa che cos'è */
suCatalogo(() => { if (S && perMaster) render(); });
/* una finestra che si è aperta da sola: con una tastiera davanti un Invio di troppo non deve rispondere al posto di chi legge, quindi sul
   computer il fuoco va alla finestra e non al suo pulsante */
function davantiA(finestra, pulsante) { (suComputer() ? $(finestra).firstElementChild : $(pulsante)).focus({ preventScroll: true }); }
/* il master ha dato il via: il passaggio di livello si apre da solo, una volta; poi resta il pulsante "Sali al livello N" */
function avvisaSalita() {
  if (perMaster || !S || !LOADED[cur]) return;
  const t = (opzioni().salite || {})[cur] || 0, chiave = `salita-vista:${arch.campagna && arch.campagna !== CAMPAGNA_BASE ? arch.campagna + ":" : ""}${cur}`;
  /* niente via (o già salito): si dimentica l'avviso visto, così un nuovo via riapre la finestra */
  if (S.level >= t || S.level >= 20) { try { localStorage.removeItem(chiave); } catch (_) {} return; }
  let vista = 0; try { vista = +localStorage.getItem(chiave) || 0; } catch (_) {}
  if (vista >= t) return;
  if (!$("veil").hidden || !$("salitaVeil").hidden || occupata()) return;   // sta facendo altro: riprova al prossimo cambiamento
  try { localStorage.setItem(chiave, t); } catch (_) {}
  $("salitaTit").textContent = `${C.name} sale al livello ${S.level + 1}`; $("salitaOk").textContent = `Sali al livello ${S.level + 1}`;
  $("salitaVeil").hidden = false; davantiA("salitaVeil", "salitaOk");
  try { navigator.vibrate && navigator.vibrate([80, 60, 160]); } catch (_) {}
}
$("salitaOk").onclick = () => { $("salitaVeil").hidden = true; openLevel(); };
$("salitaDopo").onclick = () => { $("salitaVeil").hidden = true; };
$("salitaFascia").onclick = () => openLevel();

const VISTO = {};   // prima lettura di ogni scheda: non è un colpo appena ricevuto

/* ---------- apertura e chiusura ---------- */
export function apriScheda({ archivio, personaggi, scontro, altro, tavolo, bestiario, oggetti, master = false, profilo = null, sezione: daDove = null }) {
  arch = archivio; ids = personaggi.filter(k => PERSONAGGI[k]); canWrite = true; perMaster = master; profiloAtt = profilo;
  onScontro = (scontro && scontro.apri) || (() => {}); onScheda = (scontro && scontro.chiudi) || (() => {}); scontroAdesso = (scontro && scontro.adesso) || (() => null); onAltro = (altro && altro.apri) || (() => {});
  onTavolo = (tavolo && tavolo.apri) || (() => {}); onBestiario = (bestiario && bestiario.apri) || (() => {}); onOggetti = (oggetti && oggetti.apri) || (() => {});
  document.body.classList.toggle("master", master);
  ids.forEach(k => { STATE[k] = clone(PERSONAGGI[k].def); LOADED[k] = false; VISTO[k] = false; });
  costruisciSelettore();
  document.body.classList.add("in-scheda");
  $("vistaScheda").hidden = false;
  const h = (location.hash || "").slice(1);
  go(ids.includes(h) ? h : ids[0]);
  if (ids.length) setSync("busy", "Caricamento"); else setSync("ok", "Pronta");
  const lento = setTimeout(() => { if (cur && !LOADED[cur]) setSync("err", "Archivio lento"); }, 10000);
  ascolti = ids.map(k => arch.ascolta("personaggi/" + k, (dati, info) => {
    if (dati === null && info.daCache) return;            // cache vuota: aspetto il server prima di decidere
    LOADED[k] = true; if (k === cur) clearTimeout(lento);
    if (timers[k] || saving[k]) return;                    // ho modifiche mie in arrivo: non le sovrascrivo
    const prima = STATE[k] && STATE[k].colpito && STATE[k].colpito.t, primaVolta = !VISTO[k]; VISTO[k] = true;
    const prima2 = STATE[k] && STATE[k].curato && STATE[k].curato.t;
    if (dati) STATE[k] = normalizza(PERSONAGGI[k].def, dati);
    PERSONAGGI[k].vediStato(STATE[k]);                     // nome e tratti cambiati con "Modifica scheda" valgono subito, ovunque
    /* correzioni ai dati vecchi (es. un'arma sistemata): se cambiano qualcosa, la scheda si risalva da sola */
    if (PERSONAGGI[k].correggi && PERSONAGGI[k].correggi(STATE[k]) && canWrite) { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 800); }
    contaCa(k, true);
    /* curato da un compagno (pozione data da un altro giocatore) */
    const cu = STATE[k].curato;
    if (!primaVolta && cu && cu.t !== (prima2 || 0) && Date.now() - cu.t < 60000) toast(`${PERSONAGGI[k].name}: +${cu.n} PF${cu.da ? ` da ${cu.da}` : ", segnati dal master"}`, 6000);
    /* colpito da un attacco del master: avviso, e tiro di concentrazione se serve */
    const c = STATE[k].colpito;
    if (!primaVolta && c && c.t !== prima && Date.now() - c.t < 60000) {
      /* giocatore: una finestra che non si può non vedere; se ne ha già una aperta (sta tirando) o è il master, basta l'avviso */
      if (perMaster || occupata()) toast(`${PERSONAGGI[k].name}: −${c.n} PF${c.da ? ` da ${c.da}` : ", segnati dal master"}`, 6000);
      else {
        const t = testoColpito({ da: c.da, n: c.n, restano: STATE[k].hp, massimo: massimo(STATE[k]), nome: ids.length > 1 ? PERSONAGGI[k].name : "", fallimenti: c.fallimenti || 0, totFallimenti: STATE[k].deathF || 0, morto: !!c.morto });
        const f = finestra({ chiave: "colpito", titolo: "Colpito", onClick: e => { if (e.target.closest("[data-colpito-ok]")) f.chiudi(); } });
        f.mostra(`${rivelazione("danno", t.numero, `<b>${esc(t.frase)}</b><br>${esc(t.sotto)}`)}<div class="fondo"><button class="btn up" data-colpito-ok data-invio>Ho capito</button></div>`, { tono: "rosso" });
      }
      try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (_) {}
      if (k === cur) { S = STATE[k]; controllaConcentrazione(c.n); }
    }
    if (k === cur) { S = STATE[k]; render(); rinfresca(); setSync("ok", dati ? "Sincronizzata" : "Pronta"); avvisaSalita(); }
    document.dispatchEvent(new Event("schede:cambiate"));   // il Tavolo del master si aggiorna
  }, () => {
    clearTimeout(lento); canWrite = false; setSync("err", "Non salvata");
    toast("Archivio non raggiungibile: le modifiche non vengono salvate", 6000);
  }));
  /* il master parte dal suo Tavolo, i giocatori dalla scheda; chi rientra da solo (il gruppo è cambiato) resta dov'era */
  const valide = perMaster ? ["tavolo", "bestiario", "oggetti", "altro", ...PAGINE.map(([k]) => k)] : PAGINE.map(([k]) => k);
  vaiA(valide.includes(daDove) ? daDove : perMaster ? "tavolo" : "scheda", false);
}
/** Dove si è adesso: la scheda aperta e la sezione che si vede (servono per rientrare nello stesso punto). */
export const schedaAttuale = () => cur;
export const sezioneAttuale = () => (S || perMaster ? sezione() : null);

/** Salva ciò che è in sospeso e smette di ascoltare l'archivio. */
export async function chiudiScheda() {
  for (const k of Object.keys(timers)) { clearTimeout(timers[k]); await flush(k); }
  ascolti.forEach(stop => stop()); ascolti = []; chiudiPannello();
  $("vistaScheda").hidden = true; document.body.classList.remove("in-scheda", "master", "scorso", "con-pf", "con-avviso");
  chiudiChiSei(); $("navConto").innerHTML = ""; delete $("navConto").dataset.chiave; viaAnnulla(); S = null; cur = null; C = null;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
}

/** Quello che serve allo scontro per l'iniziativa di un personaggio di questo profilo. */
export function datiIniziativa(k) {
  if (!STATE[k] || !PERSONAGGI[k]) return null;
  const X = calcola(PERSONAGGI[k], STATE[k]);
  return { mod: X.ini, des: X.scores.des, vantaggio: !!PERSONAGGI[k].ready(X.L), insp: Math.min(STATE[k].insp || 0, maxIspirazione(PERSONAGGI[k], STATE[k])) };
}

/** Tutto ciò che serve a un personaggio di questo telefono per giocare il suo turno (js/regole/datiTurno.js). */
export const datiAttacco = k => STATE[k] && PERSONAGGI[k] ? datiTurno(PERSONAGGI[k], STATE[k], opzioni()) : null;
/** La scheda com'è adesso, solo da leggere: la pagina «Tocca a te» la confronta prima e dopo, per poter annullare. */
export const statoScheda = k => STATE[k] || null;
/** Una scheda rimessa da una copia (pagina Campagna): questo telefono la ricarica subito. Senza, la prossima modifica
    fatta qui sovrascriverebbe la copia appena rimessa con lo stato vecchio. */
export function ricaricaScheda(k, dati) {
  if (!STATE[k] || !PERSONAGGI[k] || !dati) return;
  clearTimeout(timers[k]); delete timers[k];
  STATE[k] = normalizza(PERSONAGGI[k].def, clone(dati)); contaCa(k, true);
  if (k === cur) { S = STATE[k]; render(); }
}
/** Una copia nello storico di tutte le schede di questo telefono (a fine scontro, per esempio). */
export function salvaVersioni(motivo) { ids.forEach(k => { if (STATE[k] && LOADED[k]) versione(k, STATE[k], motivo, true); }); }
/** Cambia la scheda di un personaggio di questo telefono dallo scontro (azioni del turno, reazione, concentrazione…) e salva. */
export function modificaScheda(k, fn) {
  const St = STATE[k]; if (!St) return;
  fn(St); salvaDopo(k);
}
/** Segna un uso di una risorsa (es. il Dardo caotico dell'armatura), o quante cariche costa un incantesimo di un oggetto, e salva. */
export function usaRisorsa(k, chiave, quanti = 1) {
  const St = STATE[k]; if (!St || !chiave) return;
  St[chiave] = (St[chiave] || 0) + (quanti || 1); salvaDopo(k);
}
/** Un oggetto in meno nell'equipaggiamento (pozione bevuta, acqua santa lanciata). */
export function consumaOggetto(k, nome) {
  const St = STATE[k]; if (!St) return;
  const i = St.inv.findIndex(t => quantita(t).nome.toLowerCase() === quantita(nome).nome.toLowerCase() || t.toLowerCase().includes(nome.toLowerCase()));
  if (i < 0) return;
  const q = quantita(St.inv[i]);
  St.inv = q.n > 1 ? St.inv.map((t, j) => j === i ? conQuantita(q.nome, q.n - 1) : t) : St.inv.filter((_, j) => j !== i);
  salvaDopo(k);
}
/** Un tiro con un'arma a distanza: toglie una munizione dalla sua scorta (se è da contare) e salva.
    Restituisce { nome, restano, finite } per l'avviso, o null se l'arma non usa munizioni da contare. */
export function usaMunizionePg(k, wid) {
  const St = STATE[k], w = St && St.weapons.find(x => x.id === wid); if (!w) return null;
  const r = usaMunizione(St, w, opzioni().munizioniInfinite); if (!r) return null;
  if (!r.finite) { Object.assign(St, r.cambia); salvaDopo(k); }
  return r;
}
/** Cura un personaggio (pozione): PF fino al massimo; da 0 PF si riparte e i tiri contro la morte si azzerano. */
export function curaPg(k, n, da) {
  const St = STATE[k]; if (!St) return null;
  if (St.hp === 0) { St.deathS = 0; St.deathF = 0; }
  St.hp = cura(St, n).hp; St.curato = { n, da, t: Date.now() };
  salvaDopo(k); return St.hp;
}
function salvaDopo(k) { if (k === cur) change(); else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 300); } }
/** PF di un personaggio, per la banda in alto durante lo scontro. */
export function pfDi(k) { const St = STATE[k], P = PERSONAGGI[k]; return St && P ? { nome: P.name, hp: St.hp, max: massimo(St), temp: St.temp || 0, stemma: P.stemma } : null; }
/** Per gli attacchi del master: nome, CA e resistenze di un personaggio (il telefono del master ha tutte le schede). */
export function bersaglioPg(k) {
  const St = STATE[k], P = PERSONAGGI[k]; if (!St || !P) return null;
  if (P.vediStato) P.vediStato(St);
  const X = calcola(P, St);
  return { id: k, nome: P.name, ca: X.ca, res: X.res, hp: St.hp, maxhp: massimo(St) };
}
/** Il master colpisce un personaggio: tolti i PF (prima quelli temporanei) e salvato.
    "colpito" avvisa il telefono del giocatore, che mostra chi l'ha colpito e chiede la concentrazione. */
export function colpisciPg(k, n, da, { critico = false } = {}) {
  const St = STATE[k]; if (!St) return null;
  const r = colpo(St, n, { critico }); Object.assign(St, r.cambia);
  St.colpito = { n, da, t: Date.now(), ...(r.fallimenti ? { fallimenti: r.fallimenti } : {}), ...(r.morto ? { morto: true } : {}) };
  if (k === cur) change(); else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 300); }
  return St.hp;
}
/** Segna uno slot usato (per la Punizione divina) e salva la scheda. */
export function spendiSlot(k, liv) {
  const St = STATE[k]; if (!St) return;
  St["slot" + liv] = (St["slot" + liv] || 0) + 1;
  if (k === cur) change();
  else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 500); }
}

/* ---------- navigazione ----------
   In basso la barra delle sezioni, una capsula di vetro con le parole scritte.
   Giocatori: Scheda · Incantesimi · Privilegi · Zaino (e Scontro quando il master chiama l'iniziativa).
   Master: Tavolo · Scontro · Bestiario · Campagna; le schede dei giocatori si aprono dal Tavolo.
   In alto a destra l'avatar di chi sei: si tocca per aprire il pannello «Chi sei» (js/chiSei.js).
   Sul computer queste due barre non si vedono: c'è quella in alto (js/pc/barra.js), e le parti della scheda stanno sopra la colonna
   di mezzo (js/pc/scheda.js). Le sezioni e il modo di passare dall'una all'altra sono gli stessi. */
let perMaster = false, profiloAtt = null, onTavolo = () => {}, onBestiario = () => {}, onOggetti = () => {}, scontroAdesso = () => null;
/* le icone della barra: tutte dalla stessa raccolta a linea unica (js/icone.js) */
const ICONA = Object.fromEntries(["scheda", "magia", "abilita", "zaino", "scontro", "tavolo", "bestiario", "campagna"].map(k => [k, icona(k)]));
const PAGINE = [["scheda", "Scheda"], ["magia", "Incantesimi"], ["abilita", "Privilegi"], ["zaino", "Zaino"]];
const TITOLI = { scheda: "", magia: "Incantesimi", abilita: "Privilegi", zaino: "Zaino", scontro: "Scontro", tavolo: "Tavolo", bestiario: "Bestiario", oggetti: "Oggetti", altro: "Campagna" };
/* la pagina Incantesimi serve a chi ne lancia: per la classe, per un oggetto o per un dono */
const haMagia = () => !!(C && (altriIncantesimi(S).length || (C.magie && C.magie(S.level, D(), S).length)));
let magiaInBarra = null;   // che cosa dice adesso la barra: la voce Incantesimi è accesa o spenta
const tab = (sez, nome, extra = "") => `<button class="tab" data-sez="${sez}" type="button"${extra}>${ICONA[sez === "altro" ? "campagna" : sez]}<span class="tab-nm">${nome}</span></button>`;
function costruisciSelettore() {
  $("barra").innerHTML = `<span class="lente" aria-hidden="true"></span>` + (perMaster
    ? tab("tavolo", "Tavolo") + tab("scontro", "Scontro", " data-scontro") + tab("bestiario", "Bestiario") + tab("altro", "Campagna")
    : tab("scontro", "Scontro", " data-scontro") + PAGINE.map(([k, n]) => tab(k, n)).join(""));
  /* le voci sono sempre le stesse e sempre allo stesso posto: quelle che non servono adesso sono solo spente */
  if (!perMaster) $("barra").querySelector("[data-scontro]").hidden = true;
}
/** La sezione che si vede adesso. */
function sezione() {
  const v = $("vistaScheda");
  return v.classList.contains("in-altro") ? "altro" : v.classList.contains("in-tavolo") ? "tavolo" : v.classList.contains("in-bestiario") ? "bestiario" : v.classList.contains("in-oggetti") ? "oggetti"
    : v.classList.contains("in-scontro") ? "scontro" : v.dataset.pagina;
}
function go(k) {
  if (!ids.includes(k)) k = ids[0];
  if (!k) { cur = null; C = null; S = null; disegnaNav(); return; }   // il master di una campagna appena nata: nessuna scheda, solo il Tavolo
  if (k !== cur) chiudiPannello();
  cur = k; C = PERSONAGGI[k]; S = STATE[k]; viaAnnulla();
  render(); disegnaNav(); avvisaSalita();
  /* le pagine in alto e la voce Incantesimi seguono il personaggio aperto, anche passando dall'uno all'altro con «indietro» */
  if (sezione() === "magia" && !haMagia()) vaiA("scheda"); else segnaBarra();
  try { if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k); } catch (_) {}
}
/** Passa a una sezione: le pagine della scheda ("scheda", "magia", "abilita", "zaino"), "scontro", "tavolo", "bestiario", "oggetti", "altro". */
function vaiA(sez, chiudiScontro = true) {
  const v = $("vistaScheda");
  if (sez === "magia" && !haMagia()) sez = "scheda";
  if (sez === "oggetti" && !suComputer()) sez = "altro";   // sul telefono il catalogo è una finestra della pagina Campagna
  if (sez === "oggetti" && sezione() !== sez) chiudiPannello();   // la pagina di fianco era di una scheda
  v.classList.remove("in-altro", "in-tavolo", "in-bestiario", "in-oggetti");
  $("vistaAltro").hidden = $("vistaTavolo").hidden = $("vistaBestiario").hidden = $("vistaOggetti").hidden = true;
  if (sez === "scontro") onScontro();
  else {
    if (chiudiScontro) onScheda();
    if (sez === "altro") { v.classList.add("in-altro"); $("vistaAltro").hidden = false; onAltro(); }
    else if (sez === "tavolo") { v.classList.add("in-tavolo"); $("vistaTavolo").hidden = false; onTavolo(); }
    else if (sez === "bestiario") { v.classList.add("in-bestiario"); $("vistaBestiario").hidden = false; onBestiario(); }
    else if (sez === "oggetti") { v.classList.add("in-oggetti"); $("vistaOggetti").hidden = false; onOggetti(); }
    else v.dataset.pagina = sez;
  }
  segnaBarra(); disegnaNav();
}
/* la voce accesa nella barra e la lente sotto di lei: una sola traslazione, misurata in voci (niente scatti) */
function segnaBarra() {
  const sez = sezione(), nellaScheda = PAGINE.some(([k]) => k === sez), qui = perMaster && nellaScheda ? "tavolo" : sez;
  const voci = [...document.querySelectorAll("#barra .tab")].filter(b => !b.hidden);
  voci.forEach(b => b.dataset.sez === qui ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  const i = voci.findIndex(b => b.dataset.sez === qui), barra = $("barra");
  barra.style.setProperty("--n", voci.length); barra.style.setProperty("--i", Math.max(0, i));
  magiaInBarra = haMagia();
  const magia = document.querySelector('#barra [data-sez="magia"]'); if (magia) magia.classList.toggle("spenta", !magiaInBarra);
  /* il master che guarda una scheda: intestazione e pagine della scheda in alto */
  const inScheda = perMaster && nellaScheda;
  $("vistaMaster").hidden = !inScheda; $("segScheda").hidden = !inScheda;
  if (inScheda) {
    $("vmNome").textContent = C.name;
    const pag = PAGINE.filter(([k]) => k !== "magia" || haMagia());
    $("segScheda").innerHTML = `<span class="lente" aria-hidden="true"></span>` + pag.map(([k, n]) => `<button data-pag="${k}" type="button"${k === sez ? ' aria-current="page"' : ""}>${n}</button>`).join("");
    $("segScheda").style.setProperty("--n", pag.length); $("segScheda").style.setProperty("--i", Math.max(0, pag.findIndex(([k]) => k === sez)));
  }
  $("navTit").textContent = TITOLI[sez] || (C ? C.name : "");
  aggiornaNavPf(); segnaTitolo(); segnaPc(!!S && (nellaScheda || (!perMaster && sez === "scontro")));
}
/* sul computer: con una scheda davanti ci sono lo stendardo e le colonne (anche nello scontro, per chi gioca); nelle sezioni del master no */
function segnaPc(conScheda) {
  $("vistaScheda").classList.toggle("con-scheda", conScheda); if (!conScheda && sezione() !== "oggetti") chiudiPannello();   // anche lì le pagine si aprono di fianco
  if (!suComputer()) return;
  disegnaBarraPc();
  if (conScheda) { disegnaSchedaPc(); segnaLosanghe(); }
}
/* il titolo della finestra: per il master è la sezione in cui si trova, non l'ultima scheda aperta */
function segnaTitolo() { document.title = titoloFinestra({ master: perMaster, sezione: sezione(), nome: C ? C.name : "", titoli: TITOLI }); }
document.addEventListener("vista:cambiata", segnaBarra);
/* un turno che passa: la voce «Scontro» cambia nome, il puntino rosso si accende */
document.addEventListener("scontro:cambiato", () => { if (suComputer() && document.body.classList.contains("in-scheda")) segnaPc($("vistaScheda").classList.contains("con-scheda")); });
$("barra").addEventListener("click", e => {
  const b = e.target.closest("[data-sez]"); if (!b) return;
  if (b.classList.contains("spenta")) { toast(b.dataset.sez === "scontro" ? "Nessuno scontro in corso" : `${C.name} non lancia incantesimi. Uno dato da un oggetto si mette da «Aggiungi», sotto il nome`, 4500); return; }
  const prima = sezione(); vaiA(b.dataset.sez);
  /* toccare la sezione in cui sei già riporta in cima, come nelle app del telefono */
  if (prima !== sezione()) window.scrollTo({ top: 0 });
  else window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
$("segScheda").addEventListener("click", e => { const b = e.target.closest("[data-pag]"); if (b) { vaiA(b.dataset.pag); window.scrollTo({ top: 0 }); } });
$("tornaTavolo").onclick = () => { vaiA("tavolo"); window.scrollTo({ top: 0 }); };
/* la finestra passa dal telefono al computer o al contrario (si allarga, l'iPad gira): ogni sezione si rimette com'è fatta lì */
alCambioSchermo(() => {
  sistemaCondivisi(suComputer());
  if (document.body.classList.contains("in-scheda") && !$("vistaScheda").hidden) { render(); vaiA(sezione(), false); }
});
window.addEventListener("hashchange", () => { if (S) go(location.hash.slice(1)); });
/** Il master apre una scheda dal Tavolo. */
export function apriSchedaMaster(k) { lasciando(() => { go(k); vaiA("scheda"); window.scrollTo({ top: 0 }); }); }
/** Per il Tavolo e la pagina Campagna: andare a una sezione. */
export function vaiSezione(sez) { vaiA(sez); window.scrollTo({ top: 0 }); }
/** Per il Tavolo del master: come sta un personaggio (PF, CA, condizioni, concentrazione). */
export function riepilogoPg(k) {
  const St = STATE[k], P = PERSONAGGI[k]; if (!St || !P) return null;
  const X = calcola(P, St);
  return { id: k, nome: P.name, stemma: P.stemma, classe: P.classe, livello: X.L, hp: St.hp, max: massimo(St), maxhp: St.maxhp, tornaA: (St.history || []).length ? St.history[St.history.length - 1].level : null, riduzione: St.riduzione || 0, temp: St.temp || 0,
    finoAl: P.finoAl || 0, ca: X.ca, effetti: (St.effetti || []).filter(e => !e.mano).map(e => e.nome === descrivi(e) ? e.nome : `${e.nome}: ${descrivi(e)}`), conds: (St.conds || []).slice(), durate: { ...(St.durate || {}) }, conc: St.conc || "", morte: statoMorte(St), successi: St.deathS || 0, fallimenti: St.deathF || 0, pp: X.pp,
    ini: X.ini, vel: X.vel, passive: X.passive, ts: X.saves };
}

/* ---------- chi sei: l'avatar in alto a destra (il pannello sta in js/chiSei.js) ---------- */
/* il profilo si rilegge ogni volta: il nome della persona può cambiare mentre la scheda è aperta */
const io = () => (profiloAtt && profiloDi(profiloAtt.id)) || profiloAtt;
function disegnaNav() {
  const p = io(); if (!p) return;
  const multi = !perMaster && ids.length > 1 && !!C, altro = multi && ids.find(k => k !== cur), mio = !perMaster && C ? C.stemma : p.stemma;
  const chiave = JSON.stringify([p.id, p.nome, cur, altro, mio]);
  if ($("navConto").dataset.chiave === chiave) return;   // già disegnato: niente da rifare
  $("navConto").dataset.chiave = chiave;
  $("navConto").innerHTML = (multi ? `<button class="avatar-btn altro" data-passa="${altro}" type="button" aria-label="Passa alla scheda di ${esc(PERSONAGGI[altro].name)}">${avatar(PERSONAGGI[altro].stemma)}</button>` : "") +
    `<button class="avatar-btn" data-conto type="button" aria-haspopup="dialog" aria-label="Chi sei: ${esc(p.nome)}. Personaggi, campagne, cambia profilo">${avatar(mio)}</button>`;
}
/* sulla scheda, sotto la classe: chi gioca questo personaggio (se ha scritto il suo nome) */
const chiGioca = () => { const g = gruppoAttuale(), di = cur && g.personaggi[cur] ? g.personaggi[cur].di : ""; return di ? persona(g, di) : ""; };
function disegnaChi() {
  const nome = chiGioca();
  $("eroeChi").hidden = !nome; $("eroeChi").innerHTML = nome ? `Giocat${C.femminile ? "a" : "o"} da <b>${esc(nome)}</b>` : "";
}
suGruppo(() => { if (!document.body.classList.contains("in-scheda")) return; disegnaNav(); if (S && C) { disegnaChi(); segnaBarra(); } });
/** Passa a un'altra scheda restando sulla stessa pagina: chi gioca tra le sue (Rombosogliola ↔ Ireena), il master tra tutte. */
export function passaA(k) { if (k === cur || !ids.includes(k)) return; lasciando(() => { const sez = sezione(); go(k); if (PAGINE.some(([p]) => p === sez)) vaiA(sez, false); }); }
/** Comincia il turno di un altro dei propri personaggi e l'app ci passa da sola: ma non sotto una finestra aperta (un livello, un tiro, i PF, un
    oggetto da scegliere), che parla ancora di quello di prima. ancora(): vero finché ha senso passarci. */
const FINESTRE = ["veil", "salitaVeil", "concVeil", "pfVeil"];
const quandoSiPuo = appenaLibero({ libero: () => !occupata() && FINESTRE.every(id => $(id).hidden) });
export function passaDaSolo(k, ancora = () => true) { quandoSiPuo(() => passaA(k), () => !!S && k !== cur && ids.includes(k) && ancora()); }
$("navConto").addEventListener("click", e => {
  const p = e.target.closest("[data-passa]"); if (p) { passaA(p.dataset.passa); return; }
  if (e.target.closest("[data-conto]")) apriChiSei();
});

/* scorrendo: il titolo compare in alto con la sfumatura che fa da bordo */
addEventListener("scroll", () => document.body.classList.toggle("scorso", scrollY > 60), { passive: true });
/* i PF in alto: quando la carta dei PF non si vede (altre pagine, scontro, scorrendo) */
let pfVisibile = true;
function aggiornaNavPf() {
  const el = $("navPf"); if (!el) return;
  el.hidden = perMaster || !S || (pfVisibile && sezione() === "scheda");
  /* con i PF in alto non c'è posto per il titolo piccolo: la pagina la dice già la barra in basso */
  document.body.classList.toggle("con-pf", !el.hidden);
}
try { new IntersectionObserver(([en]) => { pfVisibile = en.isIntersecting; aggiornaNavPf(); }, { threshold: 0 }).observe(document.querySelector(".pf")); }
catch (_) { pfVisibile = false; }

/* ---------- effetti in corso ----------
   Bonus che vanno e vengono (regole in regole/modifiche.js): stanno in S.effetti e si applicano sopra i numeri veri, che non cambiano mai.
   I numeri corretti a mano dalla loro pagina stanno nello stesso elenco, ma qui prendono una riga sola: si vedono tutti toccandola. */
function disegnaEffetti() {
  const lista = (S.effetti || []).filter(e => !e.mano), mano = (S.effetti || []).filter(e => e.mano);
  $("effTxt").textContent = lista.length ? (lista.length === 1 ? "1 attivo" : `${lista.length} attivi`) : "";
  $("effLista").innerHTML = (lista.map(e => rigaEffetto(ctx, e)).join("") || (mano.length ? "" : `<p class="aiuto eff-vuoto">Un bonus, una pozione, una maledizione: finché li segni qui i numeri li contano, e tolti tornano com'erano.</p>`))
    + (mano.length ? `<button class="eff-riga apre" type="button" data-apri="mano"><span class="riga-t"><b>${mano.length === 1 ? "Un numero corretto a mano" : `${mano.length} numeri corretti a mano`}</b><small>${esc(mano.map(descrivi).join(" · "))}</small></span></button>` : "");
}

/* ---------- toccare una cosa ----------
   Ogni numero, attacco, risorsa, privilegio della scheda si apre toccandolo: prima che cos'è, poi si corregge o si toglie (js/cose/). */
$("vistaScheda").addEventListener("click", e => {
  const el = e.target.closest("[data-apri]"), via = e.target.closest("[data-eff-togli]"); if (!S || !(el || via)) return;
  /* sul computer si clicca tutta la riga: un comando che ci sta dentro (una losanga, «Lancia», un +) fa il suo mestiere e basta */
  const comando = e.target.closest("button, input, label, .pips"); if (el && comando && comando !== el && el.contains(comando) && !comando.dataset.apri) return;
  if (!canWrite) { toast("Archivio non raggiungibile: adesso non si può modificare", 5000); return; }
  if (via) { const era = (S.effetti || []).find(x => x.id === via.dataset.effTogli); if (era) ctx.conAnnulla(senzaEffetto(S, era.id), `Tolto: ${era.nome}`); return; }
  apriDallaScheda(el.dataset.apri);
});
/** Apre la pagina di una cosa della scheda (js/cose/apri.js dice quali). */
export function apriDallaScheda(che) { if (S) lasciando(() => { apriCosa(ctx, che); cosaAperta(che); }); }
/** La scheda aperta, per chi la deve leggere (la ricerca): le regole, lo stato e i numeri. */
export const schedaDavanti = () => S ? { C, S, X: D() } : null;
document.querySelectorAll("#vistaScheda .piu-sez").forEach(b => { b.innerHTML = `${icona("piu")}<span>${b.textContent}</span>`; });

/* ---------- PF e annulla ---------- */
function hideLast() { lastMove = null; $("float").hidden = true; }
/* cambiando scheda si toglie solo l'avviso con «Annulla» (vale per la scheda di prima); un messaggio semplice finisce da solo */
function viaAnnulla() { if (!$("float").hidden && !$("undoHp").hidden) hideLast(); else lastMove = null; }
const snap = () => ({ who: cur, era: { hp: S.hp, temp: S.temp, riduzione: S.riduzione || 0, riduzioneFino: S.riduzioneFino || "", deathS: S.deathS, deathF: S.deathF }, nuove: [] });
/* prima: { who, era: { voce: com'era }, nuove: [voci che non c'erano] } */
function remember(label, prima) { lastMove = prima; showFloat(label, true); }
/* Danno, Cura, Temporanei: si apre un tastierino grande (niente tastiera del telefono, niente numeri al contrario) */
let pfModo = null, pfVal = "";
const PF_TESTI = { danno: ["Danno", "Quanti PF in meno? Prima si tolgono i temporanei."], cura: ["Cura", "Quanti PF in più? Non si supera il massimo."], temp: ["Punti ferita temporanei", "Quanti PF temporanei ci sono adesso? Zero li toglie."],
  massimo: ["Massimo ridotto", "Di quanto è ridotto il massimo dei PF (un morso, una maledizione)? Scegli se finisce al riposo lungo o resta finché non lo togli. Zero lo toglie."] };
let pfFino = "";
const mostraFino = () => document.querySelectorAll("#pfFino [data-pf-fino]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pfFino === pfFino)));
$("pfFino").addEventListener("click", e => { const b = e.target.closest("[data-pf-fino]"); if (!b) return; pfFino = b.dataset.pfFino; mostraFino(); });
function apriPf(modo) {
  if (!S) return;
  pfModo = modo; pfVal = "";
  $("pfTit").textContent = PF_TESTI[modo][0]; $("pfIntro").textContent = PF_TESTI[modo][1];
  $("pfOk").className = `btn ${modo === "danno" ? "dmg" : modo === "cura" ? "heal" : "up"}`;
  if (modo === "massimo" && S.riduzione) pfVal = String(S.riduzione);
  $("pfFino").hidden = modo !== "massimo"; pfFino = S.riduzioneFino === "riposo" ? "riposo" : ""; mostraFino();
  mostraPf(); $("pfVeil").hidden = false;
}
function mostraPf() {
  $("pfNum").textContent = pfVal || "0"; $("pfOk").disabled = !pfVal && pfModo !== "temp" && pfModo !== "massimo";
  /* sotto il numero: che cosa succede se confermi ("Da 52 a 45 PF", "a terra", "il massimo"…) */
  const a = anteprimaPf(S, pfModo, parseInt(pfVal, 10) || 0);
  $("pfDopo").textContent = a.testo; $("pfDopo").classList.toggle("male", a.tono === "male");
}
function applicaPf(modo, n) {
  const prima = snap();
  if (modo === "danno") {
    if (!n) return;
    /* un avviso solo, con "Annulla" sempre accanto: dice anche se sei finito a terra, i fallimenti presi e la concentrazione persa */
    const r = colpo(S, n); Object.assign(S, r.cambia);
    const persa = controllaConcentrazione(n, { muto: true }); if (persa) prima.era.conc = persa;   // con «Annulla» torna anche quella
    change(); remember(notaDanno({ n, aTerra: S.hp === 0 && prima.era.hp > 0, fallimenti: r.fallimenti, totFallimenti: S.deathF || 0, morto: r.morto, concentrazione: persa }), prima);
  } else if (modo === "cura") {
    if (!n) return;
    if (S.hp === 0) { S.deathS = 0; S.deathF = 0; } S.hp = cura(S, n).hp; change(); remember(`+${n} PF`, prima);
  } else if (modo === "massimo") {
    Object.assign(S, riduci(S, n)); S.riduzioneFino = S.riduzione ? pfFino : ""; change(); remember(S.riduzione ? `Massimo ridotto di ${S.riduzione}${S.riduzioneFino === "riposo" ? ", fino al riposo lungo" : ""}` : "Massimo tornato normale", prima);
  } else { S.temp = n; change(); remember(S.temp ? `+${S.temp} PF temporanei` : "PF temporanei tolti", prima); }
}
$("bDmg").onclick = () => apriPf("danno");
$("bHeal").onclick = () => apriPf("cura");
$("bTemp").onclick = () => apriPf("temp");
$("bMax").onclick = () => apriPf("massimo");
$("pfTasti").addEventListener("click", e => {
  const b = e.target.closest("[data-pf]"); if (!b) return;
  const v = b.dataset.pf;
  if (v === "c") pfVal = ""; else if (v === "x") pfVal = pfVal.slice(0, -1); else if (pfVal.length < 3) pfVal = (pfVal === "0" ? "" : pfVal) + v;
  mostraPf();
});
$("pfNo").onclick = () => { $("pfVeil").hidden = true; };
$("pfOk").onclick = () => { const n = parseInt(pfVal, 10) || 0; $("pfVeil").hidden = true; applicaPf(pfModo, n); };
$("pfVeil").addEventListener("click", e => { if (e.target === $("pfVeil")) $("pfVeil").hidden = true; });
/* dal computer si può anche scrivere con la tastiera */
document.addEventListener("keydown", e => {
  if ($("pfVeil").hidden) return;
  if (/^[0-9]$/.test(e.key) && pfVal.length < 3) { pfVal = (pfVal === "0" ? "" : pfVal) + e.key; mostraPf(); }
  else if (e.key === "Backspace") { pfVal = pfVal.slice(0, -1); mostraPf(); }
  else if (e.key === "Enter") { if (document.activeElement.closest("#pfVeil button")) return; e.preventDefault(); $("pfOk").click(); }   // il pulsante col fuoco si preme da solo
  else if (e.key === "Escape") $("pfVeil").hidden = true;
});
$("undoHp").onclick = () => {
  if (lastMove && lastMove.fai) { const { fai } = lastMove; hideLast(); fai(); return toast("Annullato"); }
  if (!lastMove || lastMove.who !== cur) return hideLast();
  clearTimeout(floatTimer); rimetti(S, lastMove);
  $("concVeil").hidden = true;   // annullato il danno, non c'è più niente da tirare
  hideLast(); change(); toast("Annullato");
};

/* ---------- concentrazione ----------
   Chi si concentra su un incantesimo e subisce danni fa un tiro salvezza su Costituzione: CD 10 o metà dei danni, se di più.
   A 0 PF la concentrazione finisce da sola: la funzione restituisce il nome dell'incantesimo perso (muto: senza avviso, lo dice chi chiama). */
let scegliDurata = null, condAperte = false;
function controllaConcentrazione(n, { muto = false } = {}) {
  if (!S || !S.conc || n <= 0) return "";
  if (S.hp === 0) { const era = S.conc; S.conc = ""; change(); if (!muto) toast(`A 0 PF: concentrazione su ${era} persa`, 5000); return era; }
  const X = D(), cd = cdConcentrazione(n);
  const conVantaggio = vantaggioConcentrazione(S);
  $("concTxt").textContent = `${C.name} ha subito ${n} danni mentre si concentra su ${S.conc}.`;
  $("concCd").textContent = `CD ${cd}`;
  $("concTs").textContent = `il tuo tiro: d20 ${sg(X.saves.cos)}${conVantaggio.length ? `, con vantaggio (${conVantaggio.join(", ")})` : ""}`;
  $("concVeil").hidden = false; davantiA("concVeil", "concTenuta");
  return "";
}
$("concTenuta").onclick = () => { $("concVeil").hidden = true; };
$("concPersa").onclick = () => { $("concVeil").hidden = true; const era = S.conc; S.conc = ""; change(); toast(`Concentrazione su ${era} persa`); };

/** Inizio del turno di un personaggio (lo chiama lo scontro sul telefono di chi lo gioca):
    le condizioni con una durata scendono di un round; quelle arrivate a zero finiscono. Restituisce i nomi finiti. */
export function inizioTurno(k, chiave) {
  const St = STATE[k]; if (!St || !St.durate || !Object.keys(St.durate).length) return [];
  if (chiave && St.turnoContato === chiave) return [];   // già contato (per esempio dopo aver ricaricato la pagina)
  St.turnoContato = chiave || "";
  const finite = [];
  const durate = {};
  for (const [c, n] of Object.entries(St.durate)) { if (n - 1 <= 0) finite.push(c); else durate[c] = n - 1; }
  St.durate = durate;
  if (finite.length) St.conds = St.conds.filter(c => !finite.includes(c));
  if (k === cur) change(); else { clearTimeout(timers[k]); timers[k] = setTimeout(() => flush(k), 500); }
  return finite;
}

/* ---------- riposi ----------
   Che cosa torna e che cosa finisce lo dice regole/riposo.js. L'avviso dice che cosa è successo e lascia «Annulla»: un riposo premuto per
   sbaglio cancellava slot spesi e punti ferita senza rimedio. */
export function riposa(quale) { const era = clone(S), r = riposo(C, S, quale); Object.assign(S, r.campi); change(); ctx.ricorda(r.testo, era); }
$("shortRest").onclick = () => riposa("breve");
$("longRest").onclick = () => riposa("lungo");

/* ---------- passaggio di livello ----------
   Cosa arriva al nuovo livello (dalla classe) e cosa si sceglie: punteggi o talento, stile di combattimento,
   opzioni della classe e della sottoclasse, e quelle del Calderone di Tasha se il master le usa.
   La stessa finestra completa il 1° livello di un personaggio appena creato (pick.primo): lì entrano solo le scelte.
   I conti stanno in regole/scelte.js (le scelte) e regole/salita.js (cosa cambia sulla scheda). */
let pick = null;
/* la scheda «a livello zero»: il passo che parte da lì è quello del 1° livello */
const aZero = () => ({ ...S, level: 0, livelli: null });
/* la scheda da cui si parte: quella vera, o quella a livello zero per il 1° livello da completare */
const daDove = () => pick.primo ? aZero() : S;
/* la sottoclasse che si sta scegliendo in questa finestra (una di quelle scritte): così si vede subito cosa porta */
const sottoInCorso = () => { const v = pick.scelte.sottoclasse; return v && v !== "altra" ? v : undefined; };
/* cosa porta il livello in più nella classe scelta (per chi ha una sola classe, sempre quella) */
const passo = () => C.passo(daDove(), pick.classe, sottoInCorso());
/* chi sceglie: tutte le abilità, quelle in cui ha competenza, quelle già con la maestria e quelle prese in questa stessa finestra */
const chiSceglie = (scelte = pick.scelte) => ({ abilita: SK.map(s => s[0]), competenti: D().skills.filter(x => x.p).map(x => x.n), maestrie: C.maestrie(S),
  appena: Object.keys(scelte).filter(id => /^abilita/.test(id)).flatMap(id => scelte[id] || []) });
/* «Nuova classe…» toccata, e la classe ancora da dire: finché non si sa quale, non c'è niente da raccontare né da chiedere */
const senzaClasse = () => !!pick.nuova && !pick.classe;
/* un personaggio appena creato ha ancora da fare le scelte del 1° livello (stile, nemico prescelto, sottoclasse…)? */
function primoDaFare() {
  if (!S.daCompletare || !canWrite) return false;
  const st = C.passo(aZero(), C.classeId);
  return !!st.stile || attive(st.scelte, {}).some(c => c.tipo !== "cambio-stile");
}
/* le scelte ancora vuote per la classe che sale. L'aumento già scelto resta: vale per qualunque classe.
   Uno stile aggiunto a mano prima del livello che lo dà si trova già scelto */
function daCapo(classe, nuova = false) {
  pick = { primo: pick.primo, asi: pick.asi, nuova, classe, style: null, scelte: {}, testi: {}, msg: {}, togli: "", metti: "" };
  const st = passo(); pick.asi = st.asi ? pick.asi || statoAsi() : null; pick.style = (st.stile && st.stilePronto) || null;
}
function openLevel(primo) {
  primo = primo === true;
  pick = { primo }; daCapo(primo ? C.classeId : C.classiPerLivello(S)[0].id);
  $("lvTitle").textContent = `${C.name}\u00a0· ${primo ? "1°\u00a0livello" : `livello\u00a0${S.level + 1}`}`;
  $("lvIntro").textContent = primo ? "Mancano le scelte del 1° livello. Conferma e la scheda si aggiorna da sola." : "Ecco cosa cambia. Conferma e la scheda si aggiorna da sola.";
  riepilogoLivello(); renderChoice(); $("veil").hidden = false;
  $("veil").firstElementChild.scrollTop = $("lvChoice").scrollTop = 0; $("lvOk").focus({ preventScroll: true });   // si parte sempre dall'alto, anche se l'ultima volta era scorsa
}
/* che cosa darà il livello dopo questo, nella stessa classe: la scheda sale per finta, con la sottoclasse che si sta scegliendo */
function prossimo(st) {
  if (S.level + (pick.primo ? 0 : 1) >= 20) return null;
  const sotto = sottoInCorso(), dopo = pick.primo ? { ...S, sottoclassi: { ...(S.sottoclassi || {}), ...(sotto ? { [st.id]: sotto } : {}) } } : sali(S, st, { sottoclasse: sotto }, C.livelliDopo(S, st.id)).stato;
  return annuncio(C.passo(dopo, st.id));
}
function riepilogoLivello() {
  if (senzaClasse()) { $("lvChanges").innerHTML = ""; $("lvChanges").hidden = true; return; }
  const st = passo(), rows = [];
  /* ciò che porta la sottoclasse scelta in questa finestra si legge sotto il suo nome, non una seconda volta in cima */
  const senza = st.scelte.some(c => c.tipo === "sottoclasse") ? C.passo(daDove(), pick.classe) : st;
  const nuove = pick.primo ? [] : st.novita.slice(0, senza.novita.length), poi = prossimo(st);
  if (pick.primo) {
    const pf = Math.max(0, st.pfExtra - senza.pfExtra);
    if (pf) rows.push(["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pf}`]);
  } else {
    const L = S.level + 1, X = D(), P2 = prof(L), dopo = C.livelliDopo(S, st.id);
    const dadi = dopo ? [C.dadiVita(S), C.dadiVita({ ...S, livelli: dopo })] : [`${S.level}d${st.dado}`, `${L}d${st.dado}`];
    rows.push(["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pfDelLivello(S, st)}`], ["Dadi vita", `${dadi[0]} → ${dadi[1]}`]);
    if (P2 !== X.P) rows.push(["Bonus di competenza", `${sg(X.P)} → ${sg(P2)}`]);
  }
  $("lvChanges").innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join("") +
    nuove.map(([a, b]) => `<li class="new"><span>${esc(a)}</span><span class="nuovo-t">${esc(suComputer() ? b.replace("qui sotto", "qui accanto") : b)}</span></li>`).join("") +   // lì le scelte sono a destra
    (poi ? `<li class="poi"><span>${esc(poi[0])}</span><span class="nuovo-t">${esc(poi[1])}</span></li>` : "");
  $("lvChanges").hidden = !rows.length && !nuove.length && !poi;
}
/* una scelta della classe: lo stesso disegno della finestra delle scelte (scelteFinestra.js) */
const sceltaHtml = (c, chi, st) => disegnaScelta(c, { opzioni: opzioniDi(c, chi), valore: pick.scelte[c.id], testo: pick.testi[c.id] || "", msg: pick.msg[c.id] || "",
  sotto: v => c.tipo === "sottoclasse" ? portaHtml(C, S, st.id, v, st.livello) : "" });
const seg = (attr, voci, attivo) => `<div class="seg">${voci.map(([v, t, dis]) => `<button ${attr}="${esc(v)}" aria-pressed="${attivo === v}"${dis ? " disabled" : ""}>${esc(t)}</button>`).join("")}</div>`;
/* lo stile di combattimento: una riga per stile, con quello che fa. Quello già aggiunto a mano sta tra gli altri, scelto */
const stileDef = st => ({ id: "stile", titolo: S.styles.some(x => x !== st.stilePronto) ? "Stile di combattimento aggiuntivo" : "Stile di combattimento" });
const stiliDa = st => stiliPer(st.id, S.styles.filter(x => x !== st.stilePronto), opzioni().tasha).map(x => ({ id: x.nome, nome: x.nome, testo: x.testo }));
function renderChoice() {
  const opz = opzioni(), st = passo(); let h = "";
  /* prima si sceglie quale classe sale: una delle proprie, oppure una nuova (multiclasse). Si possono prendere tutte: di quelle che il manuale
     non darebbe si legge che cosa servirebbe, come per i talenti. Sul computer sono tutte in vista, con una riga che le presenta */
  const nuove = pick.primo ? [] : C.classiNuove(S);
  if (!pick.primo && (C.multiclasse || nuove.length)) {
    h += `<div class="choice quale-classe"><div class="lbl">Quale classe sale di livello?</div>` +
      seg("data-classe", [...C.classiPerLivello(S).map(c => [c.id, `${c.nome} ${c.livello} → ${c.livello + 1}`]), ...(nuove.length ? [["+", "Nuova classe…"]] : [])], pick.nuova ? "+" : pick.classe);
    if (pick.nuova) {
      const c = nuove.find(x => x.id === pick.classe), largo = suComputer();
      if (!largo) h += `<select id="clNuova" class="sel-talento" aria-label="Classe nuova"><option value="">Scegli la classe…</option>${nuove.map(x =>
        `<option value="${x.id}"${x.ok ? "" : " disabled"}${x === c ? " selected" : ""}>${esc(x.nome)}${x.inArrivo ? " (in arrivo)" : x.manca ? ` (servirebbe ${esc(x.manca)})` : ""}</option>`).join("")}</select>`;
      h += `<div class="hint">${largo || !c ? "Parti dal 1° livello di una seconda classe. Il manuale chiede almeno 13 in certe caratteristiche: dove ti manca qualcosa c'è scritto, e decide il master."
        : c.manca ? `Il manuale chiederebbe ${esc(c.manca)}: se il master è d'accordo, puoi prenderla lo stesso.` : `${esc(c.testo)} Parti dal suo 1° livello.`}</div>`;
    }
    h += `</div>`;
    if (pick.nuova && suComputer()) h += disegnaScelta({ id: "classe-nuova", titolo: "Classe nuova" }, { valore: pick.classe || null,
      opzioni: nuove.filter(x => x.ok).map(x => ({ id: x.id, nome: x.nome, testo: x.testo, nota: x.manca ? `Servirebbe ${x.manca}` : "" })) });
  }
  if (senzaClasse()) { tieniPosto($("veil"), () => { $("lvChoice").innerHTML = h; }); $("lvOk").disabled = true; return; }
  if (st.asi) h += `<div class="choice"><div class="lbl">Aumento dei punteggi o talento</div>${asiHtml(pick.asi, { S, X: D(), magia: C.magiaDa(S.level + 1), armature: C.armature || [], etichette: C.tags, tasha: opz.tasha })}</div>`;
  if (st.stile) h += disegnaScelta(stileDef(st), { opzioni: stiliDa(st), valore: pick.style });
  const chi = chiSceglie();
  attive(st.scelte, pick.scelte).forEach(c => {
    if (c.tipo === "cambio-stile") {
      h += disegnaScelta({ id: "stile-via", titolo: c.titolo }, { opzioni: [{ id: "", nome: "Non cambiare" }, ...S.styles.map(x => ({ id: x, nome: `Cambia ${x}` }))], valore: pick.togli || "" })
        + (pick.togli ? disegnaScelta({ id: "stile-nuovo", titolo: `Al posto di ${pick.togli}` }, { opzioni: stiliPer(st.id, S.styles, opz.tasha).map(x => ({ id: x.nome, nome: x.nome, testo: x.testo })), valore: pick.metti || null }) : "");
      return;
    }
    h += sceltaHtml(c, chi, st);
  });
  if (opz.tasha === false && st.asi) h += `<p class="hint">Le opzioni del Calderone di Tasha sono spente: le accende il master.</p>`;
  tieniPosto($("veil"), () => { $("lvChoice").innerHTML = h; }); $("lvOk").disabled = !choiceDone();
}
function choiceDone() {
  if (senzaClasse()) return false;
  const st = passo();
  if (st.asi && !prontoAsi(pick.asi)) return false;
  if (st.stile && !pick.style) return false;
  if (!raccogli(st.scelte, pick, chiSceglie()).completa) return false;
  if (pick.togli && !pick.metti) return false;
  return true;
}
function confirmLevel() {
  if (pick.asi) pick.asi = riconosciAsi(pick.asi);   // scritto a mano il nome di un talento dell'elenco: diventa quello, e può chiedere altro
  if (!choiceDone()) return renderChoice();
  const st = passo(), r = raccogli(st.scelte, pick, chiSceglie());
  const fatto = { stile: pick.style || null, cambio: { togli: pick.togli, metti: pick.metti }, voci: r.voci, sottoclasse: r.sottoclasse };
  if (pick.primo) {
    /* il 1° livello da completare: entrano le scelte (e i PF della sottoclasse), il livello resta quello */
    versione(cur, clone(S), "prima di completare il 1° livello", true);
    const era = fotografia(), { stato } = completaPrimo(S, st, fatto, C.passo(daDove(), pick.classe).pfExtra);
    Object.assign(S, stato);
    $("veil").hidden = true; change(); mostraLivello(era, st, "Il personaggio è pronto.");
    return;
  }
  versione(cur, clone(S), "prima di salire di livello", true);
  if (st.asi) fatto.asi = voceAsi(pick.asi);
  const era = { ...fotografia(), stile: st.stilePronto }, { stato } = sali(S, st, fatto, C.livelliDopo(S, st.id));
  Object.assign(S, stato);
  $("veil").hidden = true; change(); mostraLivello(era, st, C.multiclasse ? `${st.nome} al ${st.livello}° livello: ecco cosa è cambiato.` : "Ecco cosa è cambiato.", fatto.cambio);
}
/* la carta di fine salita: i numeri di prima a confronto con quelli di adesso, i privilegi nuovi e gli incantesimi da scegliere */
function fotografia() { const X = D(); return { maxhp: S.maxhp, P: X.P, ca: X.ca, perAzione: X.perAzione, ini: X.ini, vel: X.vel, scores: { ...S.scores }, slot: slotDi(X.L, X), talenti: (S.asi || []).length }; }
function mostraLivello(era, st, sopra, cambio) {
  const cose = numeriCambiati(era, fotografia()), nuovi = cheArriva(st, { cambio, gia: era.stile,
    talenti: S.asi.slice(era.talenti).filter(a => a.feat).map(a => (talento(a.feat) || { nome: a.feat }).nome),
    scelte: C.percorso(S).filter(r => r.classe === st.id && r.livello === st.livello && r.valore != null && r.valore !== r.def.predefinita).map(comeNovita) });
  const ancora = !perMaster && S.level < viaFino(opzioni().salite, cur, C.finoAl);
  rivelaLivello(ctx, { sopra, cose, nuovi, ancora: ancora ? () => openLevel() : null, scegliMagia: (classe, parte) => { vaiA("magia"); apriIncantesimi(ctx, classe, parte); } });
}
/* tornare indietro di un livello: i conti stanno in regole/livelli.js; vale per la scheda aperta e, dal Tavolo, per il master */
function applicaLivelloPrima(St) {
  const c = livelloPrima(St); if (!c) return false;
  const { livelli, ...resto } = c; Object.assign(St, resto);
  if (livelli) St.livelli = livelli; else delete St.livelli;
  return true;
}
function undoLevel() {
  if (!applicaLivelloPrima(S)) return;
  change(); toast(`${C.femminile ? "Tornata" : "Tornato"} al livello ${S.level}`);
}
/** Il master, dal Tavolo, fa tornare indietro di un livello un personaggio (un errore nel salire). Si può ripetere. */
export function tornaIndietroPg(k) {
  const St = STATE[k]; if (!St || !applicaLivelloPrima(St)) return null;
  salvaDopo(k); return St.level;
}
$("lvUp").onclick = () => openLevel();
$("primoFascia").onclick = () => openLevel(true);
$("lvCancel").onclick = () => { $("veil").hidden = true; };
$("veil").addEventListener("click", e => { if (e.target === $("veil")) $("veil").hidden = true; });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("veil").hidden) $("veil").hidden = true; });
$("lvOk").onclick = confirmLevel;
function annullaLivello(u) {
  const b = S.history[S.history.length - 1]; if (!b) return;
  if (u.dataset.armed) { delete u.dataset.armed; u.textContent = "Annulla l'ultimo livello"; undoLevel(); }
  else { u.dataset.armed = "1"; u.textContent = invito(`Tocca di nuovo per tornare al ${b.level}`); setTimeout(() => { delete u.dataset.armed; u.textContent = "Annulla l'ultimo livello"; }, 4000); }
}
$("undoLv").onclick = () => annullaLivello($("undoLv"));
$("lvChoice").addEventListener("change", e => {
  if (e.target.id === "clNuova") { daCapo(e.target.value, true); riepilogoLivello(); renderChoice(); }
});
$("lvChoice").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.classe) { const nuova = b.dataset.classe === "+"; daCapo(nuova ? "" : b.dataset.classe, nuova); riepilogoLivello(); }
  else if (pick.asi && asiTocco(pick.asi, b)) { /* cambiato l'aumento o il talento */ }
  else if (b.dataset.sc === "stile") pick.style = b.dataset.v;
  else if (b.dataset.sc === "stile-via") Object.assign(pick, { togli: b.dataset.v, metti: "" });
  else if (b.dataset.sc === "stile-nuovo") pick.metti = b.dataset.v;
  else if (b.dataset.sc === "classe-nuova") { daCapo(b.dataset.v, true); riepilogoLivello(); }
  else if (b.dataset.sc) {
    const c = attive(passo().scelte, pick.scelte).find(x => x.id === b.dataset.sc); if (!c) return;
    const o = opzioniDi(c, chiSceglie()), prima = pick.scelte[c.id], dopo = tocca(c, prima, b.dataset.v, o), n = quanteDi(c, o);
    /* già scelte tutte: lo si dice, invece di non fare niente */
    pick.msg = dopo === prima && aElenco(c) ? { [c.id]: giaTutte(n) } : {};
    const fatte = { ...pick.scelte, [c.id]: dopo }; pick.scelte = ripulisci(passo().scelte, fatte, chiSceglie(fatte));   // cambiata un'abilità, la maestria su quella se ne va
    if (c.tipo === "sottoclasse") riepilogoLivello();   /* la sottoclasse porta novità, scelte e a volte punti ferita */
  }
  else return;
  renderChoice(); if (b.dataset.tal) talentoInVista($("lvChoice"));
});
/* ciò che si scrive a mano (il nome di una sottoclasse, un incantesimo): senza ridisegnare, o il cursore scapperebbe */
$("lvChoice").addEventListener("input", e => {
  if (pick.asi && asiScritto(pick.asi, e.target)) { $("lvOk").disabled = !choiceDone(); return; }
  const id = e.target.dataset && e.target.dataset.scTesto; if (!id) return;
  pick.testi = { ...pick.testi, [id]: e.target.value }; $("lvOk").disabled = !choiceDone();
});

/* ---------- da parte: un oggetto perso, rubato o prestato, che può tornare ---------- */
/* che cosa è cambiato nei numeri rispetto a com'era la scheda, come frase a sé («CA da 21 a 12.») */
const cambiato = era => { const v = inBreve(confronta(C, era, S)); return v ? ` ${v}.` : ""; };
function metti(quale) {
  const arma = quale.arma && S.weapons.find(w => w.id === quale.arma), t = arma ? arma.n : S.inv[quale.i], pezzo = difesaDi(S, t), era = clone(S), r = mettiDaParte(S, quale, Date.now());
  Object.assign(S, conMassimo(era, { ...S, ...r.campi })); change();
  ctx.ricorda(`${r.nome}: da parte.${cambiato(era)} ${pezzo && !Array.isArray(S.indossati) ? "La CA è scritta a mano: correggila da «Modifica»." : "Quando torna, «Riprendi» è in fondo allo zaino."}`, era);
}
function riprendiOggetto(id) {
  const era = clone(S), r = riprendi(S, id, C); if (!r) return;
  Object.assign(S, conMassimo(era, { ...S, ...r.campi })); change();
  const come = [r.indossato && "addosso", r.sintonia && "in sintonia"].filter(Boolean);
  ctx.ricorda(`${r.nome}: di nuovo con te${come.length ? `, ${elencoNomi(come)}` : ""}.${cambiato(era)}${r.sintoniaPiena ? ` La sintonia no: hai già ${maxSintonia(S, C)} oggetti.` : ""}`, era);
}
/* un comando che non si annulla: il primo tocco chiede, il secondo (entro pochi secondi) conferma */
function dueTocchi(b) {
  if (b.dataset.armed) return true;
  const prima = b.innerHTML;
  b.dataset.armed = "1"; b.textContent = "Togli?"; b.classList.add("armed");
  setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.innerHTML = prima; b.classList.remove("armed"); } }, 3500);
  return false;
}

/* la prima scelta rimasta indietro: fatta quella, si passa alla prossima */
function primaScelta() { const r = mancanti(C.percorso(S))[0]; if (r) apriScelta(ctx, chiaveRiga(r), { avanti: true }); }
/* una condizione che finisce prima del tempo, dalla sua × (computer) */
function togliCondizione(c) {
  const durate = { ...(S.durate || {}) }; delete durate[c]; if (scegliDurata === c) scegliDurata = null;
  ctx.conAnnulla({ conds: S.conds.filter(x => x !== c), durate }, `Tolta: ${c}`);
}
/** Dalla ricerca: mette una condizione (e chiede per quanto dura, nella colonna di destra) o toglie quella che c'è. */
export function segnaCondizione(c) {
  if (S.conds.includes(c)) return togliCondizione(c);
  lasciando(() => { chiudiPannello(); scegliDurata = c; ctx.conAnnulla({ conds: [...S.conds, c] }, `Segnata: ${c}`); });
}

/* ---------- tocchi sulla scheda ---------- */
$("vistaScheda").addEventListener("click", e => {
  if (!S) return;
  /* losanghe: si tocca una disponibile per spenderla, una usata per riaverla; le altre restano come sono (regole/losanghe.js) */
  const p = e.target.closest(".pip[data-k]");
  if (p) {
    Object.assign(S, toccaScheda(S, p.dataset.k, +p.closest(".pips").dataset.max, +p.dataset.i, p.hasAttribute("data-avere"))); change(); return;
  }
  /* "Lancia": lo slot si spende da solo (il più basso libero, dal livello dell'incantesimo in su) e la concentrazione si segna */
  const la = e.target.closest("[data-lancia]");
  if (la) {
    const X = D(), liv = +la.dataset.liv, slot = slotDi(X.L, X).find(x => x.liv >= liv && x.usati < x.max);
    if (!slot) { toast(slotDi(X.L, X).some(x => x.liv >= liv) ? "Slot finiti per questo livello: tornano col riposo lungo" : `Non hai ancora slot di ${liv}° livello`, 4000); return; }
    const era = clone(S), conc = la.hasAttribute("data-conc-l"), prima = S.conc;
    S["slot" + slot.liv] = (S["slot" + slot.liv] || 0) + 1;
    if (conc) S.conc = la.dataset.lancia;
    change();
    ctx.ricorda(`${la.dataset.lancia} · slot di ${slot.liv}°${conc ? (prima && prima !== S.conc ? ` · finisce ${prima}` : " · concentrazione") : ""}`, era);   // un tocco per sbaglio non costa uno slot
    return;
  }
  /* un incantesimo di un oggetto: spende le cariche dell'oggetto; se non bastano lo dice e non succede niente */
  const lo = e.target.closest("[data-lancia-ogg]");
  if (lo) {
    const g = perOggetto(S).find(x => x.k === lo.dataset.da), i = g && g.lista.find(x => x.n === lo.dataset.lanciaOgg); if (!i) return;
    const r = spendiCariche(S, i); if (r.perche) { toast(r.perche, 4000); return; }
    const era = clone(S), prima = S.conc; Object.assign(S, r.campi); if (i.conc) S.conc = i.n; change();
    ctx.ricorda(`${i.n} · ${quantoCosta(i)}, ${neRestaAncora(r.restano)}${i.conc ? (prima && prima !== i.n ? ` · finisce ${prima}` : " · concentrazione") : ""}`, era);
    return;
  }
  const dp = e.target.closest(".pip[data-dk]");
  if (dp) { Object.assign(S, toccaScheda(S, dp.dataset.dk, 3, +dp.dataset.i, true)); change(); return; }
  if (e.target.closest("[data-cond-apri]")) { condAperte = !condAperte; render(); return; }
  const c = e.target.closest(".chip[data-c]");
  if (c) {
    const n = c.dataset.c;
    if (S.conds.includes(n)) { S.conds = S.conds.filter(x => x !== n); if (S.durate) delete S.durate[n]; scegliDurata = null; change(); }
    else { S.conds = [...S.conds, n]; scegliDurata = n; condAperte = false; change(); }   // scelta la condizione, l'elenco del telefono si richiude
    return;
  }
  const du = e.target.closest("[data-dur]");
  if (du && scegliDurata) { const n = +du.dataset.dur; S.durate = { ...(S.durate || {}) }; if (n) S.durate[scegliDurata] = n; else delete S.durate[scegliDurata]; scegliDurata = null; change(); return; }
  if (e.target.closest("[data-conc-fine]")) { ctx.conAnnulla({ conc: "" }, `Finita la concentrazione su ${S.conc}`); return; }
  const cc = e.target.closest("[data-conc]");
  if (cc) { ctx.conAnnulla({ conc: cc.dataset.conc }, `Concentrazione: ${cc.dataset.conc}${S.conc && S.conc !== cc.dataset.conc ? ` · finisce ${S.conc}` : ""}`); return; }
  const ic = e.target.closest("[data-inc]");
  if (ic) { apriIncantesimi(ctx, ic.dataset.inc); return; }
  const sce = e.target.closest("[data-scelta]");
  if (sce) { apriScelta(ctx, sce.dataset.scelta); return; }
  if (e.target.closest("#scelteFascia")) return primaScelta();
  const po = e.target.closest("[data-pool]");
  if (po) { const k = po.dataset.pool; S[k] = Math.max(0, Math.min(+po.dataset.max, (S[k] || 0) - +po.dataset.n)); change(); return; }
  const ex = e.target.closest("[data-exh]");
  if (ex) { S.exh = Math.max(0, Math.min(6, S.exh + +ex.dataset.exh)); change(); return; }
  const mu = e.target.closest("[data-mun]");
  if (mu) {
    const id = mu.dataset.mun, d = +mu.dataset.d;
    if (id === "comuni") S.ammo = Math.max(0, (S.ammo || 0) + d);
    else { const m = (S.munizioni || []).find(x => x.id === id); if (m) Object.assign(S, neRestano(S, id, m.n + d)); }   // anche nello zaino, se sta lì
    change(); return;
  }
  const ca = e.target.closest("[data-coin-apri]");
  if (ca) { monetaAperta = apriMoneta(monetaAperta, ca.dataset.coinApri); segnaMonete($("purse"), S.coins, monetaAperta); return; }
  const co = e.target.closest("[data-coin]");
  if (co) { const k = co.dataset.coin; S.coins[k] = Math.max(0, (S.coins[k] || 0) + +co.dataset.step); change(); return; }
  if (e.target.closest("[data-ca-mano]")) { delete S.indossati; delete S.caContata; change(); toast(`La CA torna quella scritta a mano: ${D().ca}`, 3600); return; }
  const ri = e.target.closest("[data-riprendi]");
  if (ri) { riprendiOggetto(ri.dataset.riprendi); return; }
  const sco = e.target.closest("[data-scorda]");
  if (sco) { if (dueTocchi(sco)) { S.daParte = scorda(S, sco.dataset.scorda); change(); } return; }
});
COINS.forEach(([k]) => $("c_" + k).addEventListener("input", e => { S.coins[k] = Math.max(0, parseInt(e.target.value, 10) || 0); change(); }));
$("notes").addEventListener("input", e => { S.notes = e.target.value; change(); });

/* ---------- la versione per computer (js/pc/) ----------
   Disegna sugli stessi dati e chiama questi comandi: le regole di che cosa cambia restano qui, in un posto solo. */
avviaSchedaPc({ ctx, sezione, haMagia, tenuto, togliCondizione, applicaPf, riposa, primaScelta, annullaLivello, chiGioca: () => document.body.classList.contains("master") ? chiGioca() : "", vaiA: sez => vaiA(sez), sali: primo => openLevel(primo),
  scrive: () => canWrite, livello: datiLivello, condizioni: () => ({ aperte: condAperte, durata: scegliDurata }), apriMassimo: () => apriPf("massimo"), cambia: (campi, testo) => ctx.conAnnulla(campi, testo),
  /* la voce dello scontro, tra le parti della scheda: solo per chi lo gioca */
  scontro: () => { const q = perMaster ? null : scontroAdesso(); return q ? (q.tocca ? "Tocca a te" : q.tira ? "Iniziativa" : "Scontro") : ""; },
  /* quando si gioca a turni la colonna di sinistra fa posto al loro ordine: { round } */
  turni: () => { const q = perMaster ? null : scontroAdesso(); return q && q.round ? { round: q.round } : null; } });
avviaBarraPc({ campagna: () => gruppoAttuale().nome, conto: apriChiSei, passa: k => passaA(k), vai: sez => lasciando(() => vaiA(sez)),
  io: () => { const p = io(); return p && { nome: p.persona || p.nome, stemma: p.stemma }; },
  scheda: () => $("vistaScheda").classList.contains("con-scheda"),
  personaggi: () => perMaster && !$("vistaScheda").classList.contains("con-scheda") ? [] : ids.map(k => ({ k, nome: PERSONAGGI[k].name, stemma: PERSONAGGI[k].stemma, qui: k === cur })),
  voci: () => {
    if (!perMaster) return [];
    const sez = sezione(), qui = PAGINE.some(([k]) => k === sez) ? "tavolo" : sez;
    return ["tavolo", "scontro", "bestiario", "oggetti", "altro"].map(k => ({ k, nome: TITOLI[k], qui: k === qui, avviso: k === "scontro" && sez !== "scontro" && !!scontroAdesso() }));
  } });
sistemaCondivisi(suComputer());
