/* La scheda del personaggio. È la logica della scheda originale, quasi riga per riga:
   cambia solo da dove arrivano i dati (archivio.js) e quali personaggi mostra (dipende dal profilo). */
import { AB, ABN, STYLES, CONDS, COINS, mod, prof, sg, clone, calcola, attacchiOrdinati, normalizza, quantita, conQuantita, aggiungiOggetto } from "./regole/base.js";
import { talento, talentiDisponibili, requisiti } from "./regole/talenti.js";
import { stiliPer } from "./regole/stili.js";
import { INCANTESIMI_ATTACCO, extraDisponibili, dadiIncantesimo, raggiIncantesimo, notaIncantesimo, usabileInCombattimento, etichettaIncantesimo } from "./regole/magia.js";
import { opzioni, suOpzioni } from "./campagna.js";
import { scorte, usaMunizione, munizioneDi, aggiungiScorta } from "./regole/munizioni.js";
import { massimo, danno, cura, riduci, dopoRiposoLungo, segmentiBarra } from "./regole/pf.js";
import { colpo, statoMorte, avvisoMorte, notaDanno, anteprimaPf } from "./regole/morte.js";
import { pulisciIdentita, pulisciNumeri, pulisciPrivilegi } from "./regole/identita.js";
import { SK, ABL } from "./regole/base.js";
import { COSE, TIPI_DANNO, conModifiche, descrivi, aggiungiEffetto, togliEffetto, dopoRiposoLungo as effettiDopoRiposo } from "./regole/modifiche.js";
import { riconosci, indossa, chiave, dedotti } from "./regole/armature.js";
import { cambiaSintonia, cambiaQuantita, togliOggetto, rigaZaino, mettiDaParte, riprendi, scorda, SINTONIA_MAX } from "./regole/zaino.js";
import { puoSalire, livelloPrima, viaFino } from "./regole/livelli.js";
import { attive, aElenco, opzioniDi, quanteDi, tocca, raccogli } from "./regole/scelte.js";
import { mancanti } from "./regole/percorso.js";
import { conto, daScegliere } from "./regole/magieScelte.js";
import { sali, completaPrimo, pfDelLivello } from "./regole/salita.js";
import { effettoAttivo, bonusColpire } from "./regole/effetti.js";
import { spiega } from "./regole/condizioni.js";
import { titoloFinestra } from "./regole/schermo.js";
import { PERSONAGGI, gruppoAttuale, profilo as profiloDi, suGruppo } from "./personaggi/index.js";
import { elencoNomi, persona } from "./regole/gruppo.js";
import { CAMPAGNA_BASE } from "./regole/campagne.js";
import { apriChiSei, chiudiChiSei } from "./chiSei.js";
import { stemma, avatar } from "./stemmi.js";
import { icona } from "./icone.js";
import { versione } from "./copie.js";
import { finestra, rivelazione } from "./passi.js";
import { apriIncantesimi } from "./sceltaIncantesimi.js";
import { apriScelta, chiaveRiga, elencoScelte, giaTutte, portaHtml, rivelaLivello, sceltaHtml as disegnaScelta } from "./scelteFinestra.js";
import { testoColpito } from "./regole/battaglia.js";

const $ = id => document.getElementById(id);
function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML; }

/* ---------- stato ----------
   ids: i personaggi di questo profilo · cur: quello mostrato · C: le sue regole · S: il suo stato */
let arch = null, ids = [], cur = null, C = null, S = null;
const STATE = {}, LOADED = {};
let ascolti = [], canWrite = true, editW = false;
let zainoAperto = null;   // telefono: il posto dell'oggetto dello zaino con i comandi aperti
let zainoAppena = false;  // l'ha appena aperta un tocco: i comandi entrano con un piccolo movimento (non a ogni ridisegno)
const FRECCIA_GIU = icona("giu", "freccia");
const saving = {}, pending = {}, timers = {};
let lastMove = null, floatTimer = null, onScontro = () => {}, onScheda = () => {}, onAltro = () => {};

function D() { return calcola(C, S); }
/* ciò che serve alle finestre che cambiano la scheda: le regole, lo stato di adesso, i numeri e come si salva.
   motivo: se c'è, prima si tiene una copia nello storico */
const ctx = {
  get C() { return C; }, get S() { return S; }, get X() { return D(); },
  salva(N, motivo) { if (motivo) versione(cur, clone(S), motivo, true); Object.assign(S, N); change(); },
  avvisa: (t, ms) => toast(t, ms),
};

function showFloat(t, undo, ms) {
  $("floatTxt").textContent = t; $("undoHp").hidden = !undo; $("float").classList.toggle("plain", !undo); $("float").hidden = false;
  clearTimeout(floatTimer); floatTimer = setTimeout(hideLast, ms || (undo ? 8000 : 3200));
}
export function toast(t, ms) { showFloat(t, false, ms); }
function setSync(state, txt) { const el = $("sync"); el.className = "dot " + state; el.title = txt; $("syncTxt").textContent = txt; }

/* le monete: ogni moneta ha il suo riquadro con il campo e i pulsanti sempre in vista, anche sul telefono (scelta di Cosimo:
   le tessere compatte della v37 nascondevano i pulsanti dietro un tocco in più) */
$("purse").innerHTML = COINS.map(([k, name, steps]) => `<div class="coin${k === "mo" ? " big" : ""}">
  <span class="disc ${k}" title="${name}">${k.toUpperCase()}</span>
  <input id="c_${k}" type="number" inputmode="numeric" min="0" aria-label="Monete di ${name.toLowerCase()}">
  <div class="act">${steps.map(s => `<button class="btn" data-coin="${k}" data-step="${s}" aria-label="${s > 0 ? "Aggiungi" : "Togli"} ${Math.abs(s)} ${name.toLowerCase()}">${s > 0 ? "+" : "−"}${Math.abs(s)}</button>`).join("")}</div></div>`).join("");

/* ---------- disegno della scheda ---------- */
function render() {
  if (!S) return;
  const X = D(), L = X.L;
  segnaTitolo();
  $("charName").textContent = C.name; $("klassName").textContent = C.classe; $("subclass").textContent = C.sub;
  $("subclass").hidden = !C.sub; $("subclass").previousSibling.textContent = C.sub ? " · " : "";
  disegnaChi();
  if ($("crest").dataset.tipo !== C.stemma) { $("crest").innerHTML = stemma(C.stemma, { piena: true }); $("crest").dataset.tipo = C.stemma; }
  $("tags").innerHTML = C.tags.map(t => `<span>${esc(t)}</span>`).join("") + `<button class="tag-mod" type="button" data-modifica-scheda>Modifica</button>`;
  /* i livelli li concede il master (Campagna): il pulsante c'è solo con il suo via, o se ha acceso la salita libera */
  const concesso = viaFino(opzioni().salite, cur, C.finoAl), viaDelMaster = !perMaster && !opzioni().salitaLibera && L < concesso;
  /* con il via del master non c'è il pulsantino: una fascia grande in cima alla scheda (e la finestra che si apre da sola) */
  $("lvV").textContent = L; $("lvUp").hidden = viaDelMaster || !puoSalire({ livello: L, concesso, libera: opzioni().salitaLibera, master: perMaster });
  $("primoFascia").hidden = !primoDaFare();
  $("salitaFascia").hidden = !viaDelMaster || !$("primoFascia").hidden; $("salitaFasciaTxt").textContent = `Sali al livello ${L + 1}`;
  const mancano = concesso - L, daMaster = ((opzioni().salite || {})[cur] || 0) >= concesso;
  $("salitaFasciaSu").textContent = daMaster ? (mancano > 1 ? `Il master ti ha concesso ${mancano} livelli` : "Il master ti ha concesso un livello") : `Parte dal ${concesso}°: ancora ${mancano} ${mancano === 1 ? "livello" : "livelli"}`;
  /* una scelta rimasta indietro (Petrus al 2° da druido, senza circolo): una fascia in cima finché non si fa */
  const righe = C.percorso ? C.percorso(S) : [], daFare = mancanti(righe);
  $("scelteFascia").hidden = !daFare.length || !canWrite || !$("primoFascia").hidden;
  $("scelteFascia").innerHTML = daFare.length ? `<span><small>${daFare.length === 1 ? "Ti resta una scelta da fare" : `Ti restano ${daFare.length} scelte da fare`}</small><b>${esc(daFare[0].def.titolo)}</b></span>${icona("destra")}` : "";
  $("scelteSec").hidden = !righe.length; $("scelteTxt").textContent = daFare.length ? `${daFare.length} da fare` : "";
  $("scelteLista").innerHTML = elencoScelte(righe, canWrite);
  $("undoLv").hidden = !S.history.length || (!perMaster && !opzioni().salitaLibera && !concesso);
  $("caV").textContent = X.ca; $("iniV").textContent = sg(X.ini); $("iniL").textContent = C.ready(L) ? "Iniz. vant." : "Iniziativa"; $("spdV").textContent = X.vel;
  $("caV").parentNode.classList.toggle("cambiato", !!X.segni.ca); $("spdV").parentNode.classList.toggle("cambiato", !!X.segni.vel); $("iniV").parentNode.classList.toggle("cambiato", !!X.segni.ini);
  disegnaEffetti(X);
  $("ppNum").textContent = X.pp;
  $("resist").hidden = !X.res.length && !S.temp && !S.riduzione;
  $("resist").innerHTML = (S.temp ? `<span class="tmp">+${S.temp} PF temporanei</span>` : "") +
    (S.riduzione ? `<span class="perso">Massimo ridotto di ${S.riduzione} (vero ${S.maxhp})</span>` : "") + X.res.map(r => `<span>Resiste: ${esc(r.toLowerCase())}</span>`).join("");
  $("bcV").textContent = sg(X.P); $("ppV").textContent = "Percezione passiva " + X.pp;
  $("reTxt").textContent = `Azione bonus · 1d10 + ${L} PF · ${C.reUses(L) > 1 ? "2 usi per riposo" : "riposo breve"}`; $("rePips").dataset.max = C.reUses(L);
  $("dvName").textContent = C.multiclasse ? `Dadi vita ${C.dadiVita(S)}` : `Dadi vita d${C.hitDie}`;
  $("dvTxt").textContent = `Durante un riposo breve · ${C.multiclasse ? "ogni dado" : "1d" + C.hitDie} ${sg(X.M.cos)} PF ciascuno`;
  $("dvPips").dataset.max = L;
  $("reRow").hidden = C.secondWind === false;
  /* gli slot degli incantesimi stanno nella pagina Incantesimi, accanto al loro livello */
  $("extraRes").innerHTML = (C.risorse ? C.risorse(L, X, S) : []).filter(r => r.max > 0 && !/^slot\d$/.test(r.k)).map(r => `<div class="res">
      <div class="what"><div>${esc(r.nome)}</div><small>${esc(r.testo)}</small></div>
      <div class="act"><div class="pips" data-res="${r.k}" data-max="${r.max}"></div></div></div>`).join("") + (C.riserve ? C.riserve(L) : []).map(r => {
      const resto = Math.max(0, r.max - (S[r.k] || 0));
      return `<div class="res riserva"><div class="what"><div>${esc(r.nome)} <b class="num">${resto}</b><small class="di"> / ${r.max}</small></div><small>${esc(r.testo)}</small></div>
        <div class="act">${[-5, -1, 1].map(n => `<button class="btn step" data-pool="${r.k}" data-n="${n}" data-max="${r.max}" aria-label="${n < 0 ? "Spendi" : "Restituisci"} ${Math.abs(n)}">${n < 0 ? "−" : "+"}${Math.abs(n)}</button>`).join("")}</div></div>`;
    }).join("");
  $("atkNota").hidden = !(C.atkNota && C.atkNota(L)); $("atkNota").textContent = C.atkNota ? C.atkNota(L) : "";
  /* munizioni: le speciali per nome; le comuni solo se il master ha spento "Munizioni comuni infinite" */
  $("munRow").innerHTML = scorte(S, opzioni().munizioniInfinite).map(m => `<div class="ammo">${editW && m.id !== "comuni" ? `<input class="mun-nome" data-munnome="${m.id}" value="${esc(m.nome)}" aria-label="Nome delle munizioni">` : `<span>${esc(m.nome)}</span>`}
    <button class="btn step" data-mun="${m.id}" data-d="-1" aria-label="Togli una: ${esc(m.nome)}">−</button><b class="num">${m.n}</b>
    <button class="btn step" data-mun="${m.id}" data-d="1" aria-label="Aggiungi una: ${esc(m.nome)}">+</button>
    ${editW && m.id !== "comuni" ? `<button class="x" data-mundel="${m.id}" aria-label="Togli la scorta ${esc(m.nome)}">×</button>` : ""}</div>`).join("");
  renderIncantesimi(L, X);
  $("aiRow").hidden = !C.surge; $("aiPips").dataset.max = C.surges(L) || 1;
  $("inspRow").hidden = !C.insp; $("armorSec").hidden = !C.armor || !(C.incantesimiOggetto || []).some(o => !o.richiede || S.attuned.some(a => o.richiede.test(a)));
  $("indRow").hidden = !C.indom(L); $("indPips").dataset.max = C.indom(L) || 1; $("indName").textContent = C.indName;
  const cm = C.critMin(L);
  $("atkTxt").textContent = `${C.attacks(L) > 1 ? `${C.attacks(L)} per azione · ` : ""}${cm === 20 ? "critico con 20" : `critico ${cm}–20`}`;
  $("inspTxt").textContent = `${S.insp || 0} su 4 · vantaggio a un tiro`;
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

  $("abil").innerHTML = AB.map(k => `<div class="ab${X.segni[k] ? " cambiato" : ""}" data-eff-cosa="${k}" role="button" tabindex="0" aria-label="${ABN[k]}: tocca per cambiarla"><div class="shield"><div class="lbl">${ABN[k]}</div><div class="mod">${sg(X.M[k])}</div><div class="sc">${X.scores[k]}</div></div><div class="ts${C.saves.includes(k) ? " p" : ""}">TS ${sg(X.saves[k])}</div></div>`).join("");
  $("skills").innerHTML = X.skills.map(s => `<div class="sk${s.p ? " p" : ""}"><span class="n">${s.n} <small>${ABN[s.a]}</small></span><span class="num">${sg(s.v)}</span></div>`).join("");
  $("atkBody").innerHTML = attacchiOrdinati(X).map(a => `<div class="att-riga${editW ? " modifica" : ""}"><span class="riga-t"><b>${esc(a.n)}${a.magic ? `<span class="plus">+${a.magic}</span>` : ""}</b><small>${esc(a.d)}</small></span>
    <span class="att-num"><span class="oro" title="Per colpire">${sg(a.hit)}</span><span title="Danni">${a.dice[0]}d${a.dice[1]}${a.mod ? sg(a.mod) : ""}</span></span>${editW ? `<button class="btn link" type="button" data-da-parte-arma="${a.id}" aria-label="Metti da parte ${esc(a.n)}">Da parte</button><button class="x" data-wdel="${a.id}" aria-label="Togli ${esc(a.n)}">×</button>` : ""}</div>`).join("");
  $("wEdit").textContent = editW ? "Fatto" : "Modifica armi e munizioni"; $("munNuova").hidden = !editW; $("wForm").hidden = !editW;

  $("feats").innerHTML = C.feats(L, X, S)
    .map(([t, p]) => `<div class="feat"><b>${esc(t)}</b><p>${esc(p)}</p></div>`).join("");
  $("kv").innerHTML = C.kv.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("");

  /* le losanghe: VUOTE = ancora disponibili, piene = già usate (scelta di Cosimo). Solo l'ispirazione va al contrario:
     piena = ce l'hai. Sulla scheda si contano gli usi spesi */
  document.querySelectorAll("#vistaScheda .pips[data-res]").forEach(el => {
    const k = el.dataset.res, max = +el.dataset.max, avere = el.hasAttribute("data-avere");
    const usati = Math.min(max, S[k] || 0), pieni = avere ? usati : max - usati; let h = "";
    for (let i = 0; i < max; i++) { const on = i < pieni, piena = avere ? on : !on; h += `<button class="pip${piena ? " on" : ""}" data-k="${k}" data-i="${i}"${avere ? " data-avere" : ""} aria-label="${on ? (avere ? "Ce l'hai: tocca per usarla" : "Disponibile: tocca per spenderla") : (avere ? "Non ce l'hai" : "Già usata: tocca per riaverla")}"></button>`; }
    el.innerHTML = h;
  });
  document.querySelectorAll(".pips[data-death]").forEach(el => {
    const k = el.dataset.death === "s" ? "deathS" : "deathF"; let h = "";
    for (let i = 0; i < 3; i++) h += `<button class="pip${i < S[k] ? " mark" : ""}" data-dk="${k}" data-i="${i}" aria-label="Tiro contro morte ${i + 1}"></button>`;
    el.innerHTML = h;
  });
  const dur = S.durate || {};
  /* sul telefono si vedono solo le condizioni che hai, più "Aggiungi" che apre l'elenco intero (lo fa il CSS con .raccolte);
     sul computer restano tutte in vista come prima */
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
  COINS.forEach(([k]) => { const el = $("c_" + k); if (document.activeElement !== el) el.value = S.coins[k] || 0; });
  const full = S.attuned.length >= 3;
  $("attTxt").textContent = `Sintonia ${S.attuned.length}/3`;
  /* Ogni riga ha due vesti. Sul computer i comandi stanno tutti in fila, come sempre. Sul telefono la riga mostra solo
     nome e quantità: toccandola si apre e sotto compaiono i comandi (quantità, sintonia, togli). Le sceglie il CSS. */
  if (zainoAperto != null && zainoAperto >= S.inv.length) zainoAperto = null;
  /* Armature e scudi (riconosciuti dal nome) si possono indossare: da lì in poi la CA la calcola l'app. */
  const addosso = S.indossati || [];
  $("caDa").hidden = !X.voci;
  if (X.voci) $("caDa").innerHTML = `<p><b>CA ${X.ca}</b> da ciò che indossi: ${X.voci.map(([n, v]) => `${esc(n)} ${v}`).join(" · ")}${X.segni.ca ? " · più gli effetti in corso" : ""}</p><button class="btn link" type="button" data-ca-mano>Torna alla CA scritta a mano (${S.ca})</button>`;
  $("inv").innerHTML = S.inv.map((t, i) => {
    const r = rigaZaino(t, S.attuned), on = r.sintonia, aperta = zainoAperto === i;
    const pezzo = riconosci(t), su = pezzo && addosso.includes(chiave(t));
    const cosE = pezzo ? (pezzo.tipo === "scudo" ? `scudo · +${pezzo.base + pezzo.bonus} alla CA` : `armatura · CA ${pezzo.base + pezzo.bonus}${pezzo.des === "si" ? " + Des" : pezzo.des === "max2" ? " + Des (max 2)" : ""}`) : "";
    const porta = (cls) => pezzo ? `<button class="${cls} porta${su ? " on" : ""}" data-porta="${i}" type="button" aria-pressed="${su}">${su ? "Addosso" : "Indossa"}</button>` : "";
    return `<li class="${on ? "magic" : ""}${aperta ? " aperta" : ""}"><button class="att${on ? " on" : ""}" data-att="${i}" ${!on && full ? "disabled" : ""} aria-pressed="${on}" title="${on ? "In sintonia" : "Metti in sintonia"}">${on ? "◆" : "◇"}</button><span class="nome-ogg">${esc(r.nome)}${pezzo ? `<small>${cosE}</small>` : ""}</span>${porta("btn link")}
      <span class="qta${r.n > 1 ? " piu" : ""}">${r.n > 1 ? `<button class="btn step" data-qta-ogg="${i}" data-d="-1" aria-label="Uno in meno">−</button><b class="num">${r.n}</b>` : ""}<button class="btn step" data-qta-ogg="${i}" data-d="1" aria-label="Uno in più">+</button></span>
      <button class="btn link via" data-da-parte="${i}" type="button" aria-label="Metti da parte ${esc(r.nome)}">Da parte</button>
      <button class="x" data-del="${i}" aria-label="Togli ${esc(r.nome)}">×</button>
      <button class="apri-ogg" data-apri-ogg="${i}" type="button" aria-expanded="${aperta}">${on ? `<i class="rombo" aria-hidden="true">◆</i>` : ""}<span class="no">${esc(r.nome)}${su ? `<small>addosso</small>` : ""}</span>${on ? `<span class="visually-hidden"> in sintonia</span>` : ""}${r.n > 1 ? `<b class="num quanti">×${r.n}</b>` : ""}${FRECCIA_GIU}</button>
      ${aperta ? `<div class="comandi-ogg${zainoAppena ? " entra" : ""}${pezzo ? " con-porta" : ""}">${pezzo ? `<p class="cos-e">${cosE}</p>` : ""}
        ${pezzo && r.n === 1 ? "" : `<span class="passo-q"><button type="button" data-qta-ogg="${i}" data-d="-1" aria-label="Uno in meno"${r.n > 1 ? "" : " disabled"}>−</button><b class="num" aria-live="polite">${r.n}</b><button type="button" data-qta-ogg="${i}" data-d="1" aria-label="Uno in più">+</button></span>`}
        ${porta("bv piccolo")}<button class="bv piccolo sint${on ? " on" : ""}${!on && full ? " piena" : ""}" data-att="${i}" type="button" aria-pressed="${on}">${on ? "◆" : "◇"} Sintonia</button>
        <button class="bv piccolo via" data-da-parte="${i}" type="button">Metti da parte</button><button class="bv piccolo rosso" data-del="${i}" type="button">Togli</button></div>` : ""}</li>`;
  }).join("");
  zainoAppena = false;
  /* ciò che adesso non ha con sé ma può tornare, con com'era quando se n'è andato */
  $("daParteSec").hidden = !(S.daParte || []).length;
  $("daParte").innerHTML = (S.daParte || []).map(v => {
    const nome = rigaZaino(v.t, []).nome, era = [v.indossato && "addosso", v.sintonia && "in sintonia", v.armi.length && "tra gli attacchi"].filter(Boolean);
    const dal = v.dal ? `dal ${new Date(v.dal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : "";
    return `<div class="dp-riga"><span class="riga-t"><b>${esc(nome)}</b><small>${esc([dal, era.length ? `era ${elencoNomi(era)}` : ""].filter(Boolean).join(" · "))}</small></span>
      <button class="bv piccolo oro" type="button" data-riprendi="${v.id}">Riprendi</button><button class="x" type="button" data-scorda="${v.id}" aria-label="Togli per sempre ${esc(nome)}">×</button></div>`;
  }).join("");
  if (document.activeElement !== $("notes")) $("notes").value = S.notes;
  aggiornaNavPf();
  document.dispatchEvent(new Event("scheda:aggiornata"));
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
  const magie = C.magie ? C.magie(L, X, S) : [];
  $("spellSec").hidden = !magie.length;
  $("spellTxt").innerHTML = magie.map(m => `${magie.length > 1 ? `${esc(m.nome)}: ` : ""}<b>${sg(m.colpire)}</b> per colpire · <b>CD ${m.cd}</b>`).join(" · ") || (C.armor ? "Quelli dell'Armatura Cremesi" : "");
  $("concBanner").innerHTML = S.conc ? `<div class="conc-banner vetro"><span class="icona">${ICONA_CONC}</span><span class="riga-t"><b>${esc(S.conc)}</b><small>Concentrazione in corso</small></span><button class="bv piccolo" data-conc-fine type="button">Termina</button></div>` : "";
  if (!magie.length) { $("spellList").innerHTML = ""; return; }
  /* di tutte le classi insieme, divisi per livello: gli slot sono in comune */
  const voci = [], visti = new Set(), multi = magie.length > 1;
  magie.forEach(mm => {
    const metti = i => { if (!visti.has(i.n)) { visti.add(i.n); voci.push({ i, classe: multi ? mm.nome : "" }); } };
    if (mm.trucchetti) mm.trucchetti.scelti.forEach(metti);
    mm.fissi.forEach(metti); mm.scelti.forEach(metti);
  });
  const slot = slotDi(L, X), livelli = [...new Set([...voci.map(v => v.i.liv || 0), ...slot.map(x => x.liv)])].sort((a, b) => a - b);
  const pips = x => `<span class="pips" data-res="slot${x.liv}" data-max="${x.max}"></span>`;
  const azione = (i, liv) => S.conc === i.n ? `<span class="inc-attivo">attivo</span>`
    : liv ? `<button class="bv piccolo" data-lancia="${esc(i.n)}" data-liv="${liv}"${i.conc ? " data-conc-l" : ""} type="button">Lancia</button>`
    : i.conc ? `<button class="bv piccolo" data-conc="${esc(i.n)}" type="button">Concentrati</button>` : "";
  /* un livello senza incantesimi: la prima volta dice da dove si scelgono, poi a cosa servono comunque i suoi slot */
  const comeScegliere = "Ancora nessun incantesimo: sceglili qui sopra.";
  const slotLiberi = `Nessun incantesimo di questo livello: gli slot servono ${C.punizione ? "anche per le punizioni o " : ""}per lanciare più in alto quelli che hai.`;
  const quanti = magie.map(mm => {
    const c = conto(mm.scelti.length, mm.limite), t = mm.trucchetti && conto(mm.trucchetti.scelti.length, mm.trucchetti.limite), manca = daScegliere([mm]).length > 0;
    const testo = [t && `Trucchetti ${t.testo}`, `${mm.preparati ? "Preparati" : "Conosciuti"} ${c.testo}`].filter(Boolean).join(" · ");
    const dentro = `<span class="riga-t"><b>${multi ? esc(mm.nome) : "I tuoi incantesimi"}</b><small>${testo}</small></span>`;
    return canWrite ? `<button type="button" class="riga riga-scelta" data-inc="${mm.id}">${dentro}<span class="cosa${manca ? " ora" : ""}">${manca ? "Scegli" : "Cambia"}</span></button>` : `<div class="riga">${dentro}</div>`;
  }).join("");
  $("spellList").innerHTML = `<section class="lista mag-quanti">${quanti}</section>` + livelli.map((liv, n) => {
    const x = slot.find(s => s.liv === liv), v = voci.filter(e => (e.i.liv || 0) === liv);
    return `<h2 class="sez">${liv ? `${liv}° livello` : "Trucchetti"} <span class="inc-slot">${x ? `${pips(x)}${x.max - x.usati} su ${x.max}` : liv ? "" : "a volontà"}</span></h2>
      <section class="lista">${v.length ? v.map(({ i, classe }) => `<div class="inc-riga"><span class="riga-t"><b>${esc(i.n)}</b><small>${esc(metaInc(i, classe))}</small><p>${esc(i.t)}</p></span><span class="inc-az">${azione(i, liv)}</span></div>`).join("")
        : `<div class="inc-riga"><span class="riga-t"><small>${!voci.length && !n ? comeScegliere : slotLiberi}</small></span></div>`}</section>`;
  }).join("");
}

/* ---------- salvataggio ----------
   Ogni modifica ridisegna subito la scheda; il salvataggio parte mezzo secondo dopo l'ultimo tocco,
   così dieci tocchi veloci diventano una sola scrittura. */
function change() {
  /* gli effetti legati alla concentrazione finiscono con lei (o quando ci si concentra su altro) */
  if (S && (S.effetti || []).some(e => e.dura === "conc" && e.perConc !== (S.conc || ""))) S.effetti = S.effetti.filter(e => e.dura !== "conc" || e.perConc === (S.conc || ""));
  render();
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
/* il master ha dato il via: il passaggio di livello si apre da solo, una volta; poi resta il pulsante "Sali al livello N" */
function avvisaSalita() {
  if (perMaster || !S || !LOADED[cur]) return;
  const t = (opzioni().salite || {})[cur] || 0, chiave = `salita-vista:${arch.campagna && arch.campagna !== CAMPAGNA_BASE ? arch.campagna + ":" : ""}${cur}`;
  /* niente via (o già salito): si dimentica l'avviso visto, così un nuovo via riapre la finestra */
  if (S.level >= t || S.level >= 20) { try { localStorage.removeItem(chiave); } catch (_) {} return; }
  let vista = 0; try { vista = +localStorage.getItem(chiave) || 0; } catch (_) {}
  if (vista >= t) return;
  if (!$("veil").hidden || !$("salitaVeil").hidden || document.body.classList.contains("passi-aperta")) return;   // sta facendo altro: riprova al prossimo cambiamento
  try { localStorage.setItem(chiave, t); } catch (_) {}
  $("salitaTit").textContent = `${C.name} sale al livello ${S.level + 1}`; $("salitaOk").textContent = `Sali al livello ${S.level + 1}`;
  $("salitaVeil").hidden = false; $("salitaOk").focus();
  try { navigator.vibrate && navigator.vibrate([80, 60, 160]); } catch (_) {}
}
$("salitaOk").onclick = () => { $("salitaVeil").hidden = true; openLevel(); };
$("salitaDopo").onclick = () => { $("salitaVeil").hidden = true; };
$("salitaFascia").onclick = () => openLevel();

const VISTO = {};   // prima lettura di ogni scheda: non è un colpo appena ricevuto

/* ---------- apertura e chiusura ---------- */
export function apriScheda({ archivio, personaggi, scontro, altro, tavolo, bestiario, master = false, profilo = null, sezione: daDove = null }) {
  arch = archivio; ids = personaggi.filter(k => PERSONAGGI[k]); canWrite = true; perMaster = master; profiloAtt = profilo;
  onScontro = (scontro && scontro.apri) || (() => {}); onScheda = (scontro && scontro.chiudi) || (() => {}); onAltro = (altro && altro.apri) || (() => {});
  onTavolo = (tavolo && tavolo.apri) || (() => {}); onBestiario = (bestiario && bestiario.apri) || (() => {});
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
    /* curato da un compagno (pozione data da un altro giocatore) */
    const cu = STATE[k].curato;
    if (!primaVolta && cu && cu.t !== (prima2 || 0) && Date.now() - cu.t < 60000) toast(`${PERSONAGGI[k].name}: +${cu.n} PF da ${cu.da}`, 6000);
    /* colpito da un attacco del master: avviso, e tiro di concentrazione se serve */
    const c = STATE[k].colpito;
    if (!primaVolta && c && c.t !== prima && Date.now() - c.t < 60000) {
      /* giocatore: una finestra che non si può non vedere; se ne ha già una aperta (sta tirando) o è il master, basta l'avviso */
      if (perMaster || document.body.classList.contains("passi-aperta")) toast(`${PERSONAGGI[k].name}: −${c.n} PF da ${c.da}`, 6000);
      else {
        const t = testoColpito({ da: c.da, n: c.n, restano: STATE[k].hp, massimo: massimo(STATE[k]), nome: ids.length > 1 ? PERSONAGGI[k].name : "", fallimenti: c.fallimenti || 0, totFallimenti: STATE[k].deathF || 0, morto: !!c.morto });
        const f = finestra({ chiave: "colpito", titolo: "Colpito", onClick: e => { if (e.target.closest("[data-colpito-ok]")) f.chiudi(); } });
        f.mostra(`${rivelazione("danno", t.numero, `<b>${esc(t.frase)}</b><br>${esc(t.sotto)}`)}<div class="fondo"><button class="btn up" data-colpito-ok>Ho capito</button></div>`, { tono: "rosso" });
      }
      try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (_) {}
      if (k === cur) { S = STATE[k]; controllaConcentrazione(c.n); }
    }
    if (k === cur) { S = STATE[k]; render(); setSync("ok", dati ? "Sincronizzata" : "Pronta"); avvisaSalita(); }
    document.dispatchEvent(new Event("schede:cambiate"));   // il Tavolo del master si aggiorna
  }, () => {
    clearTimeout(lento); canWrite = false; setSync("err", "Non salvata");
    toast("Archivio non raggiungibile: le modifiche non vengono salvate", 6000);
  }));
  /* il master parte dal suo Tavolo, i giocatori dalla scheda; chi rientra da solo (il gruppo è cambiato) resta dov'era */
  const valide = perMaster ? ["tavolo", "bestiario", "altro", ...PAGINE.map(([k]) => k)] : PAGINE.map(([k]) => k);
  vaiA(valide.includes(daDove) ? daDove : perMaster ? "tavolo" : "scheda", false);
}
/** Dove si è adesso: la scheda aperta e la sezione che si vede (servono per rientrare nello stesso punto). */
export const schedaAttuale = () => cur;
export const sezioneAttuale = () => (S || perMaster ? sezione() : null);

/** Salva ciò che è in sospeso e smette di ascoltare l'archivio. */
export async function chiudiScheda() {
  for (const k of Object.keys(timers)) { clearTimeout(timers[k]); await flush(k); }
  ascolti.forEach(stop => stop()); ascolti = [];
  $("vistaScheda").hidden = true; document.body.classList.remove("in-scheda", "master", "scorso", "con-pf");
  chiudiChiSei(); $("navConto").innerHTML = ""; delete $("navConto").dataset.chiave; viaAnnulla(); S = null; cur = null; C = null;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
}

/** Quello che serve allo scontro per l'iniziativa di un personaggio di questo profilo. */
export function datiIniziativa(k) {
  if (!STATE[k] || !PERSONAGGI[k]) return null;
  const X = calcola(PERSONAGGI[k], STATE[k]);
  return { mod: X.ini, des: X.scores.des, vantaggio: !!PERSONAGGI[k].ready(X.L), insp: PERSONAGGI[k].insp ? (STATE[k].insp || 0) : 0 };
}

/** Quello che serve per attaccare dal telefono: armi con bonus e danni, da che numero è critico,
    e gli slot liberi per la Punizione divina (se il personaggio ce l'ha). */
export function datiAttacco(k) {
  if (!STATE[k] || !PERSONAGGI[k]) return null;
  const P = PERSONAGGI[k], St = STATE[k], X = calcola(P, St), L = X.L;
  const slot = (P.risorse ? P.risorse(L, X, St) : []).filter(r => /^slot\d$/.test(r.k))
    .map(r => ({ liv: +r.k.slice(4), max: r.max, liberi: Math.max(0, r.max - (St[r.k] || 0)) }));
  const liberi = liv => (slot.find(s => s.liv === liv) || {}).liberi || 0;
  /* 1. le armi */
  /* Arma magica attiva: +1 a colpire e ai danni con l'arma incantata */
  const eff = effettoAttivo(St), piu = a => bonusColpire(eff, a.id);
  const armi = attacchiOrdinati(X).map(a => ({ ...a, hit: a.hit + piu(a), mod: a.mod + piu(a) })).map(a => ({ n: a.n, tipo: "arma", wid: a.id, munizione: munizioneDi(St, a, opzioni().munizioniInfinite), hit: a.hit, t: (a.t || "").toLowerCase(), nota: a.note || "", distanza: !!a.ranged,
    parti: [{ n: a.dice[0], f: a.dice[1], mod: a.mod, t: (a.t || "").toLowerCase() }], dice: a.dice, mod: a.mod, magic: a.magic }));
  /* 2. gli incantesimi d'attacco che conosce o ha preparato (trucchetti compresi) */
  const magie = P.magie ? P.magie(L, X, St) : [], noti = new Set(), schede = {};
  const incantesimi = [];
  magie.forEach(m => {
    const suoi = [...m.scelti, ...m.fissi, ...(m.trucchetti ? m.trucchetti.scelti : [])];
    suoi.forEach(i => { schede[i.n] = i; });
    suoi.map(i => i.n).forEach(n => {
      noti.add(n);
      const e = INCANTESIMI_ATTACCO[n]; if (!e || incantesimi.some(i => i.n === n)) return;
      incantesimi.push({ n, tipo: e.tipo, hit: m.colpire + X.bonus.colpire, cd: m.cd, ts: e.ts, meta: !!e.meta, area: !!e.area, slot: e.slot || 0,
        parti: dadiIncantesimo(e, L, P.bonusIncantesimo ? P.bonusIncantesimo(n, X, St) : 0), raggi: raggiIncantesimo(e, L), nota: notaIncantesimo(e, L),
        etichetta: e.trucchetto ? "trucchetto" : "incantesimo", disponibile: !e.slot || liberi(e.slot) > 0 });
    });
  });
  /* 3. incantesimi di un oggetto (l'Armatura Cremesi), finché è in sintonia e ha usi */
  const oggetto = (P.incantesimiOggetto || []).filter(o => !o.richiede || St.attuned.some(a => o.richiede.test(a)))
    .map(o => ({ ...o, ...(o.hit != null ? { hit: o.hit + X.bonus.colpire } : {}), etichetta: "incantesimo", daOggetto: true, disponibile: !o.uso || (St[o.uso] || 0) < o.max, usiRimasti: o.uso ? o.max - (St[o.uso] || 0) : null }));
  /* 4. acqua santa da lanciare, se ce l'ha */
  const acqua = St.inv.some(t => /acqua santa/i.test(t)) ? [{ n: "Acqua santa", tipo: "attacco", hit: X.M.des + X.bonus.colpire, consuma: "Acqua santa", etichetta: "oggetto", armaImprovvisata: true,
    parti: [{ n: 2, f: 6, t: "radianti" }], nota: "lanciata a 6 m: solo contro non morti e immondi", disponibile: true }] : [];
  /* gli extra ai danni che può accendere quando colpisce con un'arma */
  const extra = extraDisponibili({ noti, scelte: St.scelte || [], liberi, diClasse: P.extraDanni ? P.extraDanni(L, X, St) : [] });
  /* le azioni del turno: quanti attacchi per azione (Attacco extra), Azione impetuosa, azioni bonus e reazioni */
  const lancio = (i, come) => ({ n: i.n, liv: i.liv || 0, conc: !!i.conc, testo: i.t, tipo: "incantesimo", come,
    slot: i.liv ? slot.filter(x => x.liv >= i.liv) : [], disponibile: !i.liv || slot.some(x => x.liv >= i.liv && x.liberi > 0) });
  const incTesti = Object.values(schede);
  const bonus = [
    ...(P.secondWind ? [{ n: "Recuperare energie", tipo: "cura", testo: `Recuperi 1d10 + ${L} PF.`, dado: 10, piu: L, uso: "re",
      disponibile: (St.re || 0) < Math.max(1, P.reUses(L)), usiRimasti: Math.max(0, Math.max(1, P.reUses(L)) - (St.re || 0)) }] : []),
    ...incTesti.filter(i => /^azione bonus/i.test(i.t || "")).map(i => lancio(i, "bonus")),
  ];
  const reazioni = [
    ...(P.feats ? P.feats(L, X, St) : []).filter(([n, t]) => /\breazion/i.test(t || "")).map(([n, t]) => ({ n: n.replace(/^Talento: /, ""), testo: t, tipo: "privilegio" })),
    ...(St.styles || []).filter(n => /\breazion/i.test(STYLES[n] || "")).map(n => ({ n, testo: STYLES[n], tipo: "stile" })),
    ...incTesti.filter(i => /^reazione/i.test(i.t || "")).map(i => lancio(i, "reazione")),
  ];
  return { nome: P.name, livello: L, critMin: P.critMin(L), morte: { stato: statoMorte(St), s: St.deathS || 0, f: St.deathF || 0, turno: St.morteTurno || "" }, attacchi: armi, opzioni: [...armi, ...incantesimi, ...oggetto, ...acqua], extra,
    punizione: !!P.punizione && L >= 2, slot, inv: St.inv.slice(), usabili: St.inv.filter(usabileInCombattimento),
    perAzione: P.attacks(L), impetuose: P.surge ? { max: P.surges(L), usate: St.ai || 0 } : null,
    az: St.az || null, reazione: St.reazione || null, bonus, reazioni, conc: St.conc || "", effetto: eff, insp: P.insp ? (St.insp || 0) : 0 };
}
/** Una scheda rimessa da una copia (pagina Campagna): questo telefono la ricarica subito. Senza, la prossima modifica
    fatta qui sovrascriverebbe la copia appena rimessa con lo stato vecchio. */
export function ricaricaScheda(k, dati) {
  if (!STATE[k] || !PERSONAGGI[k] || !dati) return;
  clearTimeout(timers[k]); delete timers[k];
  STATE[k] = normalizza(PERSONAGGI[k].def, clone(dati));
  if (k === cur) { S = STATE[k]; render(); }
}
/** Una copia nello storico di tutte le schede di questo telefono (a fine scontro, per esempio). */
export function salvaVersioni(motivo) { ids.forEach(k => { if (STATE[k] && LOADED[k]) versione(k, STATE[k], motivo, true); }); }
/** Cambia la scheda di un personaggio di questo telefono dallo scontro (azioni del turno, reazione, concentrazione…) e salva. */
export function modificaScheda(k, fn) {
  const St = STATE[k]; if (!St) return;
  fn(St); salvaDopo(k);
}
/** Segna un uso di una risorsa (es. il Dardo caotico dell'armatura) e salva. */
export function usaRisorsa(k, chiave) {
  const St = STATE[k]; if (!St || !chiave) return;
  St[chiave] = (St[chiave] || 0) + 1; salvaDopo(k);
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
   Giocatori: Scheda · Incantesimi · Abilità · Zaino (e Scontro quando il master chiama l'iniziativa).
   Master: Tavolo · Scontro · Bestiario · Campagna; le schede dei giocatori si aprono dal Tavolo.
   In alto a destra l'avatar di chi sei: si tocca per aprire il pannello «Chi sei» (js/chiSei.js). */
let perMaster = false, profiloAtt = null, onTavolo = () => {}, onBestiario = () => {};
const IC = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
/* le icone della barra: tutte dalla stessa raccolta a linea unica (js/icone.js) */
const ICONA = Object.fromEntries(["scheda", "magia", "abilita", "zaino", "scontro", "tavolo", "bestiario", "campagna"].map(k => [k, icona(k)]));
const PAGINE = [["scheda", "Scheda"], ["magia", "Incantesimi"], ["abilita", "Abilità"], ["zaino", "Zaino"]];
const TITOLI = { scheda: "", magia: "Incantesimi", abilita: "Abilità", zaino: "Zaino", scontro: "Scontro", tavolo: "Tavolo", bestiario: "Bestiario", altro: "Campagna" };
/* la pagina Incantesimi serve a chi lancia incantesimi (o ha l'Armatura Cremesi) */
const haMagia = () => !!(C && (C.armor || (C.magie && C.magie(S.level, D(), S).length)));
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
  return v.classList.contains("in-altro") ? "altro" : v.classList.contains("in-tavolo") ? "tavolo" : v.classList.contains("in-bestiario") ? "bestiario"
    : v.classList.contains("in-scontro") ? "scontro" : v.dataset.pagina;
}
function go(k) {
  if (!ids.includes(k)) k = ids[0];
  if (!k) { cur = null; C = null; S = null; disegnaNav(); return; }   // il master di una campagna appena nata: nessuna scheda, solo il Tavolo
  cur = k; C = PERSONAGGI[k]; S = STATE[k]; editW = false; zainoAperto = null; viaAnnulla();
  render(); disegnaNav(); avvisaSalita();
  /* le pagine in alto e la voce Incantesimi seguono il personaggio aperto, anche passando dall'uno all'altro con «indietro» */
  if (sezione() === "magia" && !haMagia()) vaiA("scheda"); else segnaBarra();
  try { if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k); } catch (_) {}
}
/** Passa a una sezione: le pagine della scheda ("scheda", "magia", "abilita", "zaino"), "scontro", "tavolo", "bestiario", "altro". */
function vaiA(sez, chiudiScontro = true) {
  const v = $("vistaScheda");
  if (sez === "magia" && !haMagia()) sez = "scheda";
  v.classList.remove("in-altro", "in-tavolo", "in-bestiario");
  $("vistaAltro").hidden = $("vistaTavolo").hidden = $("vistaBestiario").hidden = true;
  if (sez === "scontro") onScontro();
  else {
    if (chiudiScontro) onScheda();
    if (sez === "altro") { v.classList.add("in-altro"); $("vistaAltro").hidden = false; onAltro(); }
    else if (sez === "tavolo") { v.classList.add("in-tavolo"); $("vistaTavolo").hidden = false; onTavolo(); }
    else if (sez === "bestiario") { v.classList.add("in-bestiario"); $("vistaBestiario").hidden = false; onBestiario(); }
    else v.dataset.pagina = sez;
  }
  segnaBarra(); disegnaNav();
}
/* la voce accesa nella barra e la lente sotto di lei: una sola traslazione, misurata in voci (niente scatti) */
function segnaBarra() {
  const sez = sezione(), qui = perMaster && PAGINE.some(([k]) => k === sez) ? "tavolo" : sez;
  const voci = [...document.querySelectorAll("#barra .tab")].filter(b => !b.hidden);
  voci.forEach(b => b.dataset.sez === qui ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  const i = voci.findIndex(b => b.dataset.sez === qui), barra = $("barra");
  barra.style.setProperty("--n", voci.length); barra.style.setProperty("--i", Math.max(0, i));
  const magia = document.querySelector('#barra [data-sez="magia"]'); if (magia) magia.classList.toggle("spenta", !haMagia());
  /* il master che guarda una scheda: intestazione e pagine della scheda in alto */
  const inScheda = perMaster && PAGINE.some(([k]) => k === sez);
  $("vistaMaster").hidden = !inScheda; $("segScheda").hidden = !inScheda;
  if (inScheda) {
    $("vmNome").textContent = C.name;
    const pag = PAGINE.filter(([k]) => k !== "magia" || haMagia());
    $("segScheda").innerHTML = `<span class="lente" aria-hidden="true"></span>` + pag.map(([k, n]) => `<button data-pag="${k}" type="button"${k === sez ? ' aria-current="page"' : ""}>${n}</button>`).join("");
    $("segScheda").style.setProperty("--n", pag.length); $("segScheda").style.setProperty("--i", Math.max(0, pag.findIndex(([k]) => k === sez)));
  }
  $("navTit").textContent = TITOLI[sez] || (C ? C.name : "");
  aggiornaNavPf(); segnaTitolo();
}
/* il titolo della finestra: per il master è la sezione in cui si trova, non l'ultima scheda aperta */
function segnaTitolo() { document.title = titoloFinestra({ master: perMaster, sezione: sezione(), nome: C ? C.name : "", titoli: TITOLI }); }
document.addEventListener("vista:cambiata", segnaBarra);
$("barra").addEventListener("click", e => {
  const b = e.target.closest("[data-sez]"); if (!b) return;
  if (b.classList.contains("spenta")) { toast(b.dataset.sez === "scontro" ? "Nessuno scontro in corso" : `${C.name} non lancia incantesimi`); return; }
  const prima = sezione(); vaiA(b.dataset.sez);
  /* toccare la sezione in cui sei già riporta in cima, come nelle app del telefono */
  if (prima !== sezione()) window.scrollTo({ top: 0 });
  else window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
$("segScheda").addEventListener("click", e => { const b = e.target.closest("[data-pag]"); if (b) { vaiA(b.dataset.pag); window.scrollTo({ top: 0 }); } });
$("tornaTavolo").onclick = () => { vaiA("tavolo"); window.scrollTo({ top: 0 }); };
window.addEventListener("hashchange", () => { if (S) go(location.hash.slice(1)); });
/** Il master apre una scheda dal Tavolo. */
export function apriSchedaMaster(k) { go(k); vaiA("scheda"); window.scrollTo({ top: 0 }); }
/** Per il Tavolo e la pagina Campagna: andare a una sezione. */
export function vaiSezione(sez) { vaiA(sez); window.scrollTo({ top: 0 }); }
/** Per il Tavolo del master: come sta un personaggio (PF, CA, condizioni, concentrazione). */
export function riepilogoPg(k) {
  const St = STATE[k], P = PERSONAGGI[k]; if (!St || !P) return null;
  const X = calcola(P, St);
  return { id: k, nome: P.name, stemma: P.stemma, classe: P.classe, livello: X.L, hp: St.hp, max: massimo(St), maxhp: St.maxhp, tornaA: (St.history || []).length ? St.history[St.history.length - 1].level : null, riduzione: St.riduzione || 0, temp: St.temp || 0,
    finoAl: P.finoAl || 0, ca: X.ca, effetti: (St.effetti || []).map(e => e.nome === descrivi(e) ? e.nome : `${e.nome}: ${descrivi(e)}`), conds: (St.conds || []).slice(), conc: St.conc || "", pp: X.pp };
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
function disegnaChi() {
  const g = gruppoAttuale(), di = cur && g.personaggi[cur] ? g.personaggi[cur].di : "", nome = di ? persona(g, di) : "";
  $("eroeChi").hidden = !nome; $("eroeChi").innerHTML = nome ? `Giocat${C.femminile ? "a" : "o"} da <b>${esc(nome)}</b>` : "";
}
suGruppo(() => { if (!document.body.classList.contains("in-scheda")) return; disegnaNav(); if (S && C) disegnaChi(); });
/** Passa a un'altra delle proprie schede (Rombosogliola ↔ Ireena) restando sulla stessa pagina. */
export function passaA(k) { if (k === cur || !ids.includes(k)) return; const sez = sezione(); go(k); if (PAGINE.some(([p]) => p === sez)) vaiA(sez, false); }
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
   Bonus temporanei e valori messi a mano (regole in regole/modifiche.js): stanno in S.effetti e si applicano sopra
   i numeri veri, che non cambiano mai. Si aggiungono da qui, o toccando CA, velocità o una caratteristica. */
const DURATE = { sempre: "finché lo togli", riposo: "fino al riposo lungo", conc: "con la concentrazione" };
function disegnaEffetti(X) {
  const lista = S.effetti || [];
  $("effTxt").textContent = lista.length ? (lista.length === 1 ? "1 attivo" : `${lista.length} attivi`) : "";
  $("effLista").innerHTML = lista.length ? lista.map(e => {
    const spento = e.dura === "oggetto" && !attivoOggetto(e);
    const cosa = descrivi(e), dura = e.dura === "oggetto" ? (spento ? `spento: non porti ${maiuscola(e.oggetto)}` : `finché porti ${maiuscola(e.oggetto)}`) : e.dura === "conc" && e.perConc ? `finché dura ${e.perConc}` : DURATE[e.dura] || DURATE.sempre;
    return `<div class="eff-riga${spento ? " spento" : ""}"><span class="riga-t"><b>${esc(e.nome)}</b><small>${e.nome === cosa ? "" : `${esc(cosa)} · `}${esc(dura)}</small></span><button class="btn link" type="button" data-eff-togli="${esc(e.id)}" aria-label="Togli ${esc(e.nome)}">Togli</button></div>`;
  }).join("") : `<p class="aiuto eff-vuoto">Nessun effetto. Qui segni un bonus, una pozione o un numero da correggere: la scheda torna com'era quando lo togli.</p>`;
}
/** Un effetto legato a un oggetto vale solo finché lo porti: indossato o in sintonia, e ancora nello zaino. */
const attivoOggetto = e => S.inv.some(t => chiave(t) === e.oggetto) && ((S.indossati || []).includes(e.oggetto) || S.attuned.some(a => chiave(a) === e.oggetto));
/** Il nome di un oggetto come è scritto nello zaino (se non c'è più, quello ricordato). */
const maiuscola = k => { const t = S.inv.find(x => chiave(x) === k); return t ? rigaZaino(t, []).nome : String(k || "").charAt(0).toUpperCase() + String(k || "").slice(1); };
let EF = null;
const cosaDi = id => COSE.find(c => c.id === id) || COSE[0];
const normaleDi = (id, X) => id === "ca" ? conModifiche({ ...S, effetti: (S.effetti || []).filter(e => e.cosa !== "ca") }, C.caBonus(X.L)).ca : id === "vel" ? parseFloat(String(S.speed || "9").replace(",", ".")) || 0 : S.scores[id];
function apriEffetto(cosa = "ca", come = "piu") {
  if (!S) return;
  const c = cosaDi(cosa), X = D();
  EF = { cosa: c.id, come: c.fisso ? come : "piu", n: come === "fisso" && c.fisso ? normaleDi(c.id, X) : (c.passo || 1), testo: "", nome: "", dura: "sempre", oggetto: "" };
  EF.f = finestra({ chiave: "effetto", titolo: "Nuovo effetto", onClick: clicEffetto, onChiudi: () => { EF = null; } });
  disegnaEffetto();
}
function disegnaEffetto(nuovo = true) {
  if (!EF) return;
  const c = cosaDi(EF.cosa), X = D(), passo = c.passo || 1, num = n => String(Math.round(n * 10) / 10).replace(".", ",");
  let corpo;
  if (c.testo) {
    const tipi = EF.cosa === "nores" ? X.res : TIPI_DANNO.filter(t => !X.res.some(r => r.toLowerCase() === t.toLowerCase()));
    corpo = tipi.length ? `<div class="lbl">${EF.cosa === "nores" ? "Quale resistenza non hai più?" : "A quale danno resisti?"}</div>${seg("data-ef-testo", tipi.map(t => [t, t]), EF.testo)}`
      : `<p class="aiuto">${EF.cosa === "nores" ? "Adesso non hai resistenze da togliere." : "Resisti già a tutto."}</p>`;
  } else {
    const normale = normaleDi(EF.cosa, X), u = c.unita || "";
    const dopo = c.fisso ? ` <small>${EF.come === "fisso" ? `al posto di ${num(normale)}${u}` : `da ${num(normale)}${u} a ${num(normale + EF.n)}${u}`}</small>` : "";
    corpo = `${c.fisso ? seg("data-ef-come", [["piu", "Bonus o malus"], ["fisso", "Valore fisso"]], EF.come) : ""}
      <div class="ef-num"><button type="button" class="btn step" data-ef-d="-1" aria-label="Meno">−</button><b class="num" aria-live="polite">${EF.come === "fisso" ? num(EF.n) : (EF.n < 0 ? "−" : "+") + num(Math.abs(EF.n))}${u}</b><button type="button" class="btn step" data-ef-d="1" aria-label="Più">+</button></div>
      <p class="aiuto centrato ef-esito">${esc(c.nome)}${dopo}</p>`;
  }
  const numeroOk = c.testo ? !!EF.testo : EF.come === "fisso" || EF.n !== 0, ok = numeroOk && (EF.dura !== "oggetto" || !!EF.oggetto);
  const durate = [["sempre", "Finché lo tolgo"], ["riposo", "Fino al riposo lungo"], ...(S.conc ? [["conc", `Finché dura ${S.conc}`]] : []), ...(S.inv.length ? [["oggetto", "Finché porto un oggetto"]] : [])];
  const oggetti = [...new Map(S.inv.map(t => [chiave(t), rigaZaino(t, []).nome])).entries()];
  const quale = EF.dura === "oggetto" ? `<div class="lbl">Quale oggetto?</div>${seg("data-ef-ogg", oggetti, EF.oggetto)}<p class="aiuto">L'effetto vale mentre lo indossi o è in sintonia; se lo togli o lo perdi si spegne da solo, e torna quando lo riprendi.</p>` : "";
  EF.f.mostra(`<div class="lbl">Cosa cambia</div>${seg("data-ef-cosa", COSE.map(x => [x.id, x.nome]), EF.cosa)}
    ${corpo}
    <div class="lbl">Quanto dura</div>${seg("data-ef-dura", durate, EF.dura)}${quale}
    <label class="campo-m ef-nome"><span class="lbl">Nome (se vuoi)</span><input id="efNome" type="text" maxlength="40" autocomplete="off" placeholder="Scudo della fede, pozione, senza armatura…" value="${esc(EF.nome)}"></label>
    <div class="fondo"><button class="btn up" type="button" data-ef-ok${ok ? "" : ` disabled data-perche="${!numeroOk ? (c.testo ? "Scegli prima il tipo di danno" : "Un bonus di zero non cambia niente") : "Scegli prima l'oggetto"}"`}>Aggiungi</button></div>`, { nuovoPasso: nuovo });
  $("efNome").oninput = e => { if (EF) EF.nome = e.target.value; };
}
function clicEffetto(e) {
  if (!EF) return;
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset, c = cosaDi(EF.cosa), passo = c.passo || 1;
  if (d.efCosa) { const n = cosaDi(d.efCosa); EF.cosa = n.id; EF.come = "piu"; EF.n = n.passo || 1; EF.testo = ""; }
  else if (d.efCome) { EF.come = d.efCome; EF.n = d.efCome === "fisso" ? normaleDi(EF.cosa, D()) : passo; }
  else if (d.efD) { EF.n = Math.round((EF.n + (+d.efD) * passo) * 10) / 10; if (EF.come === "fisso") EF.n = Math.max(0, EF.n); }
  else if (d.efTesto) EF.testo = d.efTesto;
  else if (d.efDura) EF.dura = d.efDura;
  else if (d.efOgg) EF.oggetto = d.efOgg;
  else if (b.hasAttribute("data-ef-ok")) {
    const nuovo = { nome: EF.nome, cosa: EF.cosa, come: c.testo ? "piu" : EF.come, dura: EF.dura, ...(c.testo ? { testo: EF.testo } : { n: EF.n }), ...(EF.dura === "conc" ? { perConc: S.conc || "" } : {}), ...(EF.dura === "oggetto" ? { oggetto: EF.oggetto } : {}) };
    S.effetti = aggiungiEffetto(S, nuovo);
    const fatto = S.effetti[S.effetti.length - 1]; EF.f.chiudi(); change(); toast(`Effetto aggiunto: ${fatto.nome}`);
    return;
  } else return;
  disegnaEffetto(false);
}
$("effNuovo").onclick = () => apriEffetto();
$("effLista").addEventListener("click", e => {
  const b = e.target.closest("[data-eff-togli]"); if (!b || !S) return;
  const era = (S.effetti || []).find(x => x.id === b.dataset.effTogli);
  S.effetti = togliEffetto(S, b.dataset.effTogli); change(); if (era) toast(`Tolto: ${era.nome}`);
});
/* toccare CA, velocità o una caratteristica apre l'effetto già impostato su quel numero, come valore fisso */
function toccoNumero(e) {
  const el = e.target.closest("[data-eff-cosa]"); if (!el || !S || perMaster && !canWrite) return;
  if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault(); apriEffetto(el.dataset.effCosa, "fisso");
}
$("vistaScheda").addEventListener("click", toccoNumero);
$("vistaScheda").addEventListener("keydown", toccoNumero);

/* ---------- modifica scheda ----------
   Chi è il personaggio (nome, tratti, competenze) e i suoi numeri veri, scritti a mano. Le regole e i controlli
   stanno in regole/identita.js. I numeri veri sono diversi dagli effetti in corso: questi restano finché non li ricambi. */
let MS = null;
const rigaKv = (a = "", b = "") => `<div class="ms-kv"><input type="text" data-ms-kv="a" maxlength="30" autocomplete="off" placeholder="Titolo" aria-label="Titolo" value="${attr(a)}"><input type="text" data-ms-kv="b" maxlength="160" autocomplete="off" placeholder="Testo" aria-label="Testo" value="${attr(b)}"></div>`;
/* un privilegio scritto a mano: il nome e, sotto, cosa fa */
const rigaPriv = (a = "", b = "") => `<div class="ms-kv ms-priv"><input type="text" data-ms-priv="a" maxlength="60" autocomplete="off" placeholder="Nome del privilegio" aria-label="Nome del privilegio" value="${attr(a)}"><textarea data-ms-priv="b" maxlength="600" rows="2" placeholder="Cosa fa" aria-label="Cosa fa">${esc(b)}</textarea></div>`;
/* maestria: si sceglie tra le abilità con competenza; quelle prese salendo di livello restano accese e non si toccano da qui */
function maestrieHtml(competenti, accese) {
  const salendo = C.maestrie({ ...S, chi: { ...(S.chi || {}), maestrie: [] } });
  if (!competenti.length) return `<span class="hint">Prima accendi un'abilità qui sopra.</span>`;
  return competenti.map(n => salendo.includes(n)
    ? `<button type="button" aria-pressed="true" disabled title="Scelta salendo di livello">${esc(n)}</button>`
    : `<button type="button" data-ms-ma="${attr(n)}" aria-pressed="${accese.includes(n)}">${esc(n)}</button>`).join("");
}
function apriModifica() {
  if (!S) return;
  if (!canWrite) { toast("Archivio non raggiungibile: adesso non si può modificare", 5000); return; }
  MS = { f: finestra({ chiave: "modifica", titolo: "Modifica scheda", onClick: clicModifica, onChiudi: () => { MS = null; },
    modificata: () => !!MS && JSON.stringify(leggiModifica()) !== MS.inizio }) };
  const num = (id, etichetta, valore, extra = "") => `<label class="campo-m"><span class="lbl">${etichetta}</span><input type="text" inputmode="decimal" autocomplete="off" ${id} value="${esc(valore)}"${extra}></label>`;
  MS.f.mostra(`<label class="campo-m"><span class="lbl">Nome</span><input id="msNome" type="text" maxlength="30" autocomplete="off" value="${attr(C.name)}"></label>
    <label class="campo-m"><span class="lbl">In breve</span><input id="msTags" type="text" maxlength="80" autocomplete="off" value="${attr(C.tags.join(", "))}"></label>
    <p class="hint">Razza, background e simili, separati da una virgola: sono le etichette sotto il nome.</p>
    <h3 class="ms-tit">Caratteristiche</h3>
    <div class="ms-griglia">${AB.map(k => num(`data-ms-sc="${k}"`, ABL[k], S.scores[k])).join("")}</div>
    <h3 class="ms-tit">Numeri</h3>
    <div class="ms-griglia">${num(`id="msMax"`, "PF massimi", S.maxhp)}${num(`id="msCa"`, Array.isArray(S.indossati) ? "CA scritta a mano" : "CA di base", S.ca)}${num(`id="msVel"`, "Velocità (m)", String(S.speed || "9 m").replace(/\s*m$/, ""))}</div>
    <p class="hint">Sono i numeri veri del personaggio. Un bonus che va e viene (un incantesimo, una pozione) si segna in Effetti in corso.${Array.isArray(S.indossati) ? " Adesso la CA la calcola l'app da ciò che indossi (pagina Zaino): quella scritta qui resta da parte." : ""}</p>
    <h3 class="ms-tit">Resistenze</h3>
    <div class="seg ms-abilita">${[...new Set([...TIPI_DANNO, ...S.res])].map(t => `<button type="button" data-ms-res="${esc(t)}" aria-pressed="${S.res.includes(t)}">${esc(t)}</button>`).join("")}</div>
    <p class="hint">Quelle che il personaggio ha di suo. Se una viene da un oggetto, segnala in Effetti in corso con «Finché porto un oggetto».</p>
    <h3 class="ms-tit">Abilità con competenza</h3>
    <div class="seg ms-abilita">${SK.map(([n]) => `<button type="button" data-ms-sk="${esc(n)}" aria-pressed="${C.skills.includes(n)}">${esc(n)}</button>`).join("")}</div>
    <h3 class="ms-tit">Maestria</h3>
    <div class="seg ms-abilita" id="msMaestrie">${maestrieHtml(SK.map(x => x[0]).filter(n => C.skills.includes(n)), (S.chi || {}).maestrie || [])}</div>
    <p class="hint">Nelle abilità con la maestria la competenza vale doppio.</p>
    <h3 class="ms-tit">Competenze e altro</h3>
    <div id="msKv">${C.kv.map(([a, b]) => rigaKv(a, b)).join("")}</div>
    <button class="btn link ms-riga" type="button" data-ms-riga>Aggiungi una riga</button>
    <p class="hint">Armature, armi, lingue, aspetto. Per togliere una riga, svuotala.</p>
    <h3 class="ms-tit">Privilegi in più</h3>
    <div id="msPriv">${(S.privilegi || []).map(([a, b]) => rigaPriv(a, b)).join("")}</div>
    <button class="btn link ms-riga" type="button" data-ms-priv-nuovo>Aggiungi un privilegio</button>
    <p class="hint">Un dono, un tratto, un privilegio che l'app non conosce: compare in fondo ai privilegi della scheda. Per toglierlo, svuotalo.</p>
    <div class="fondo"><button class="btn up" type="button" data-ms-ok>Salva</button></div>`);
  MS.inizio = JSON.stringify(leggiModifica());   // com'era all'apertura: se alla × è diverso, la finestra chiede prima di chiudere
}
/* ciò che c'è scritto adesso nella finestra, già ripulito: è quello che "Salva" scriverebbe */
function leggiModifica() {
  const corpo = document.querySelector("#passi .passi-corpo"), premuti = a => [...corpo.querySelectorAll(`[${a}][aria-pressed="true"]`)];
  return {
    chi: pulisciIdentita({
      name: $("msNome").value, tags: $("msTags").value, skills: premuti("data-ms-sk").map(x => x.dataset.msSk),
      maestrie: premuti("data-ms-ma").map(x => x.dataset.msMa),
      kv: [...corpo.querySelectorAll("#msKv .ms-kv")].map(r => [r.querySelector('[data-ms-kv="a"]').value, r.querySelector('[data-ms-kv="b"]').value]),
    }),
    privilegi: pulisciPrivilegi([...corpo.querySelectorAll("#msPriv .ms-priv")].map(r => [r.querySelector('[data-ms-priv="a"]').value, r.querySelector('[data-ms-priv="b"]').value])),
    numeri: pulisciNumeri(S, {
      scores: Object.fromEntries([...corpo.querySelectorAll("[data-ms-sc]")].map(i => [i.dataset.msSc, i.value])),
      maxhp: $("msMax").value, ca: $("msCa").value, speed: $("msVel").value, res: premuti("data-ms-res").map(x => x.dataset.msRes),
    }),
  };
}
function clicModifica(e) {
  if (!MS) return;
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.msSk || b.dataset.msRes || b.dataset.msMa) {
    b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    /* cambiata una competenza: la maestria si sceglie solo tra quelle accese */
    if (b.dataset.msSk) { const v = leggiModifica().chi; $("msMaestrie").innerHTML = maestrieHtml(SK.map(x => x[0]).filter(n => v.skills.includes(n)), v.maestrie); }
    return;
  }
  if (b.hasAttribute("data-ms-riga")) { $("msKv").insertAdjacentHTML("beforeend", rigaKv()); $("msKv").lastElementChild.querySelector("input").focus(); return; }
  if (b.hasAttribute("data-ms-priv-nuovo")) { $("msPriv").insertAdjacentHTML("beforeend", rigaPriv()); $("msPriv").lastElementChild.querySelector("input").focus(); return; }
  if (!b.hasAttribute("data-ms-ok")) return;
  if (!$("msNome").value.trim()) { toast("Il nome non può restare vuoto"); $("msNome").focus(); return; }
  const { chi, numeri, privilegi } = leggiModifica();
  S.chi = { ...(S.chi || {}), ...chi }; Object.assign(S, numeri); S.privilegi = privilegi;
  C.vediStato(S); MS.f.chiudi(); change(); toast("Scheda aggiornata");
}
$("vistaScheda").addEventListener("click", e => { if (e.target.closest("[data-modifica-scheda]")) apriModifica(); });

/* ---------- PF e annulla ---------- */
function hideLast() { lastMove = null; $("float").hidden = true; }
/* cambiando scheda si toglie solo l'avviso con «Annulla» (vale per la scheda di prima); un messaggio semplice finisce da solo */
function viaAnnulla() { if (!$("float").hidden && !$("undoHp").hidden) hideLast(); else lastMove = null; }
const snap = () => ({ who: cur, hp: S.hp, temp: S.temp, riduzione: S.riduzione || 0, riduzioneFino: S.riduzioneFino || "", deathS: S.deathS, deathF: S.deathF });
function remember(label, prima) { lastMove = prima; showFloat(label, true); }
/* Danno, Cura, Temporanei: si apre un tastierino grande (niente tastiera del telefono, niente numeri al contrario) */
let pfModo = null, pfVal = "";
const PF_TESTI = { danno: ["Danno", "Quanti PF perdi? Prima si tolgono i temporanei."], cura: ["Cura", "Quanti PF recuperi? Non si supera il massimo."], temp: ["Punti ferita temporanei", "Quanti PF temporanei hai adesso? Zero li toglie."],
  massimo: ["Massimo ridotto", "Di quanto è ridotto il tuo massimo dei PF (un morso, una maledizione)? Scegli se finisce al riposo lungo o resta finché non lo togli. Zero lo toglie."] };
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
    const persa = controllaConcentrazione(n, { muto: true }); if (persa) prima.conc = persa;
    change(); remember(notaDanno({ n, aTerra: S.hp === 0 && prima.hp > 0, fallimenti: r.fallimenti, totFallimenti: S.deathF || 0, morto: r.morto, concentrazione: persa }), prima);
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
  else if (e.key === "Enter") $("pfOk").click();
  else if (e.key === "Escape") $("pfVeil").hidden = true;
});
$("undoHp").onclick = () => {
  if (!lastMove || lastMove.who !== cur) return hideLast();
  clearTimeout(floatTimer);
  Object.assign(S, { hp: lastMove.hp, temp: lastMove.temp, riduzione: lastMove.riduzione, riduzioneFino: lastMove.riduzioneFino || "", deathS: lastMove.deathS, deathF: lastMove.deathF });
  if (lastMove.conc) S.conc = lastMove.conc;   // il colpo annullato aveva fatto perdere la concentrazione: torna anche quella
  hideLast(); change(); toast("Annullato");
};

/* ---------- concentrazione ----------
   Chi si concentra su un incantesimo e subisce danni fa un tiro salvezza su Costituzione: CD 10 o metà dei danni, se di più.
   A 0 PF la concentrazione finisce da sola: la funzione restituisce il nome dell'incantesimo perso (muto: senza avviso, lo dice chi chiama). */
let scegliDurata = null, condAperte = false;
function controllaConcentrazione(n, { muto = false } = {}) {
  if (!S || !S.conc || n <= 0) return "";
  if (S.hp === 0) { const era = S.conc; S.conc = ""; change(); if (!muto) toast(`A 0 PF: concentrazione su ${era} persa`, 5000); return era; }
  const X = D(), cd = Math.max(10, Math.floor(n / 2));
  const guerra = (S.asi || []).some(a => a.feat === "incantatore-guerra");
  $("concTxt").textContent = `${C.name} ha subito ${n} danni mentre si concentra su ${S.conc}.`;
  $("concCd").textContent = `CD ${cd}`;
  $("concTs").textContent = `il tuo tiro: d20 ${sg(X.saves.cos)}${guerra ? ", con vantaggio (Incantatore da guerra)" : ""}`;
  $("concVeil").hidden = false; $("concTenuta").focus();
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

/* ---------- riposi ---------- */
/* le risorse e le riserve del personaggio (slot, Incanalare divinità, ki…) si ricaricano col riposo che indicano */
const ricarica = riposo => (C.tornaCon ? C.tornaCon(riposo, S.level, D(), S) : []).forEach(k => S[k] = 0);
$("shortRest").onclick = () => {
  S.re = 0; S.ai = 0; ricarica("breve"); change();
  toast(C.surge || C.risorse ? "Riposo breve: risorse ricaricate" : "Riposo breve: Recuperare energie ricaricato");
};
$("longRest").onclick = () => {
  const back = Math.max(1, Math.floor(S.level / 2));
  ricarica("lungo"); S.conc = "";
  Object.assign(S, dopoRiposoLungo(S)); S.effetti = effettiDopoRiposo(S); S.re = 0; S.ai = 0; S.ind = 0; S.dv = Math.max(0, S.dv - back); S.dardo = 0; S.fulmine = 0; S.deathS = 0; S.deathF = 0; if (S.exh > 0) S.exh--;
  hideLast(); change(); toast(`Riposo lungo: PF pieni, ${back} dadi vita recuperati${S.riduzione ? ` · il massimo resta ridotto di ${S.riduzione}` : ""}`, S.riduzione ? 5000 : undefined);
};

/* ---------- passaggio di livello ----------
   Cosa arriva al nuovo livello (dalla classe) e cosa si sceglie: punteggi o talento, stile di combattimento,
   opzioni della classe e della sottoclasse, e quelle del Calderone di Tasha se il master le usa.
   La stessa finestra completa il 1° livello di un personaggio appena creato (pick.primo): lì entrano solo le scelte.
   I conti stanno in regole/scelte.js (le scelte) e regole/salita.js (cosa cambia sulla scheda). */
let pick = null;
const NC = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
const attr = t => esc(t).replace(/"/g, "&quot;");
/* la scheda «a livello zero»: il passo che parte da lì è quello del 1° livello */
const aZero = () => ({ ...S, level: 0, livelli: null });
/* la scheda da cui si parte: quella vera, o quella a livello zero per il 1° livello da completare */
const daDove = () => pick.primo ? aZero() : S;
/* la sottoclasse che si sta scegliendo in questa finestra (una di quelle scritte): così si vede subito cosa porta */
const sottoInCorso = () => { const v = pick.scelte.sottoclasse; return v && v !== "altra" ? v : undefined; };
/* cosa porta il livello in più nella classe scelta (per chi ha una sola classe, sempre quella) */
const passo = () => C.passo(daDove(), pick.classe, sottoInCorso());
/* chi sceglie: tutte le abilità, quelle in cui ha competenza e quelle già con la maestria */
const chiSceglie = () => ({ abilita: SK.map(s => s[0]), competenti: D().skills.filter(x => x.p).map(x => x.n), maestrie: C.maestrie(S) });
/* un personaggio appena creato ha ancora da fare le scelte del 1° livello (stile, nemico prescelto, sottoclasse…)? */
function primoDaFare() {
  if (!S.daCompletare || !canWrite) return false;
  const st = C.passo(aZero(), C.classeId);
  return !!st.stile || attive(st.scelte, {}).some(c => c.tipo !== "cambio-stile");
}
function openLevel(primo) {
  primo = primo === true;
  pick = { primo, classe: primo ? C.classeId : C.classiPerLivello(S)[0].id, sel: [], feat: "", featAb: null, abilita: [], style: null, scelte: {}, testi: {}, msg: {}, togli: "", metti: "" };
  pick.mode = passo().asi ? "two" : null;
  $("lvTitle").textContent = primo ? `${C.name} · 1° livello` : `${C.name} · livello ${S.level + 1}`;
  $("lvIntro").textContent = primo ? "Mancano le scelte del 1° livello. Conferma e la scheda si aggiorna da sola." : "Ecco cosa cambia. Conferma e la scheda si aggiorna da sola.";
  riepilogoLivello(); renderChoice(); $("veil").hidden = false; $("lvOk").focus();
}
function riepilogoLivello() {
  const st = passo(), rows = []; let nuove = st.novita;
  if (pick.primo) {
    /* al 1° livello da completare cambia solo ciò che porta la sottoclasse scelta qui */
    const base = C.passo(daDove(), pick.classe), pf = Math.max(0, st.pfExtra - base.pfExtra);
    if (pf) rows.push(["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pf}`]);
    nuove = st.novita.slice(base.novita.length);
  } else {
    const L = S.level + 1, X = D(), P2 = prof(L), dopo = C.livelliDopo(S, st.id);
    const dadi = dopo ? [C.dadiVita(S), C.dadiVita({ ...S, livelli: dopo })] : [`${S.level}d${st.dado}`, `${L}d${st.dado}`];
    rows.push(["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pfDelLivello(S, st)}`], ["Dadi vita", `${dadi[0]} → ${dadi[1]}`]);
    if (P2 !== X.P) rows.push(["Bonus di competenza", `${sg(X.P)} → ${sg(P2)}`]);
  }
  $("lvChanges").innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join("") +
    nuove.map(([a, b]) => `<li class="new"><span>${esc(a)}</span><span class="nuovo-t">${esc(b)}</span></li>`).join("");
  $("lvChanges").hidden = !rows.length && !nuove.length;
}
/* una scelta della classe: lo stesso disegno della finestra «Le tue scelte» (scelteFinestra.js) */
const sceltaHtml = (c, chi, st) => disegnaScelta(c, { opzioni: opzioniDi(c, chi), valore: pick.scelte[c.id], testo: pick.testi[c.id] || "", msg: pick.msg[c.id] || "",
  sotto: v => c.tipo === "sottoclasse" ? portaHtml(C, S, st.id, v, st.livello) : "" });
const seg = (attr, voci, attivo) => `<div class="seg">${voci.map(([v, t, dis]) => `<button ${attr}="${esc(v)}" aria-pressed="${attivo === v}"${dis ? " disabled" : ""}>${esc(t)}</button>`).join("")}</div>`;
function sezioneTalento(L) {
  const presi = S.asi.filter(a => a.feat).map(a => a.feat);
  const lista = talentiDisponibili({ scores: S.scores, presi, magia: C.magiaDa(L), armature: C.armature || [], tasha: opzioni().tasha });
  const t = talento(pick.feat);
  let h = `<select id="featSel" class="sel-talento" aria-label="Talento"><option value="">Scegli un talento…</option>
    ${["PHB", "Tasha"].map(f => { const v = lista.filter(x => x.fonte === f); return v.length ? `<optgroup label="${f === "PHB" ? "Manuale del Giocatore" : "Calderone di Tasha"}">${v.map(x => `<option value="${x.id}"${x.id === pick.feat ? " selected" : ""}>${esc(x.nome)}</option>`).join("")}</optgroup>` : ""; }).join("")}</select>`;
  if (t) {
    h += `<p class="desc-talento">${esc(t.testo)}${requisiti(t) ? `<small>Requisiti: ${esc(requisiti(t))}</small>` : ""}</p>`;
    if (t.piu1 && t.piu1.length > 1) h += `<div class="lbl">+1 a quale caratteristica?</div>` + seg("data-fab", t.piu1.map(k => [k, `${NC[k]} ${S.scores[k]}`, S.scores[k] >= 20]), pick.featAb);
    const nAb = (t.effetti || {}).abilita;
    if (nAb) {
      const X = D(), libere = X.skills.filter(x => !x.p).map(x => x.n);
      h += `<div class="lbl">Competenza in ${nAb === 1 ? "un'abilità" : nAb + " abilità"} (${pick.abilita.length}/${nAb})</div><div class="seg">${libere.map(n => `<button data-fsk="${esc(n)}" aria-pressed="${pick.abilita.includes(n)}"${!pick.abilita.includes(n) && pick.abilita.length >= nAb ? " disabled" : ""}>${esc(n)}</button>`).join("")}</div>`;
    }
  }
  return h;
}
function renderChoice() {
  const L = S.level + 1, opz = opzioni(), st = passo(); let h = "";
  /* prima si sceglie quale classe sale: una delle proprie, oppure una nuova (multiclasse, con i requisiti del manuale) */
  const nuove = pick.primo ? [] : C.classiNuove(S);
  if (!pick.primo && (C.multiclasse || nuove.length)) {
    h += `<div class="choice"><div class="lbl">Quale classe sale di livello?</div>` +
      seg("data-classe", [...C.classiPerLivello(S).map(c => [c.id, `${c.nome} ${c.livello} → ${c.livello + 1}`]), ...(nuove.length ? [["+", "Nuova classe…"]] : [])], pick.nuova ? "+" : pick.classe);
    if (pick.nuova) h += `<select id="clNuova" class="sel-talento" aria-label="Classe nuova"><option value="">Scegli la classe…</option>${nuove.map(c =>
        `<option value="${c.id}"${c.ok ? "" : " disabled"}${c.id === pick.classe ? " selected" : ""}>${esc(c.nome)}${c.inArrivo ? " (in arrivo)" : c.manca ? ` (serve ${esc(c.manca)})` : ""}</option>`).join("")}</select>
      <div class="hint">Multiclasse: parti dal 1° livello della classe nuova. Serve almeno 13 nelle caratteristiche richieste, anche per la classe che hai già.</div>`;
    h += `</div>`;
  }
  if (st.asi) {
    h += `<div class="choice"><div class="lbl">Aumento dei punteggi o talento</div>` +
      seg("data-mode", [["two", "+1 a due"], ["one", "+2 a una"], ["feat", "Talento"]], pick.mode);
    if (pick.mode === "feat") h += sezioneTalento(L);
    else {
      const need = pick.mode === "one" ? 1 : 2, step = pick.mode === "one" ? 2 : 1;
      h += `<div class="abpick">${AB.map(k => {
        const sc = S.scores[k], on = pick.sel.includes(k), dis = !on && (sc + step > 20 || pick.sel.length >= need);
        return `<button data-ab="${k}" aria-pressed="${on}" ${dis ? "disabled" : ""}>${ABN[k]} ${sc}${on ? " → " + (sc + step) : ""}</button>`;
      }).join("")}</div><div class="hint">${pick.mode === "one" ? "Scegli una caratteristica." : "Scegli due caratteristiche diverse."} Massimo 20.</div>`;
    }
    h += `</div>`;
  }
  if (st.stile) {
    const v = stiliPer(st.id, S.styles, opz.tasha);
    h += `<div class="choice"><div class="lbl">${S.styles.length ? "Stile di combattimento aggiuntivo" : "Stile di combattimento"}</div>` +
      seg("data-style", v.map(x => [x.nome, x.nome + (x.fonte === "Tasha" ? " ·T" : "")]), pick.style) +
      `<div class="hint">${pick.style ? esc(STYLES[pick.style]) : "Scegline uno."}</div></div>`;
  }
  const chi = chiSceglie();
  attive(st.scelte, pick.scelte).forEach(c => {
    if (c.tipo === "cambio-stile") {
      const nuovi = stiliPer(st.id, S.styles, opz.tasha);
      h += `<div class="choice"><div class="lbl">${esc(c.titolo)} <small>facoltativo</small></div>
        <div class="due-sel"><select id="stTogli" aria-label="Stile da togliere"><option value="">Non cambiare</option>${S.styles.map(x => `<option${pick.togli === x ? " selected" : ""}>${esc(x)}</option>`).join("")}</select>
        <select id="stMetti" aria-label="Stile nuovo"${pick.togli ? "" : " disabled"}><option value="">…con</option>${nuovi.map(x => `<option${pick.metti === x.nome ? " selected" : ""}>${esc(x.nome)}</option>`).join("")}</select></div></div>`;
      return;
    }
    h += sceltaHtml(c, chi, st);
  });
  if (opz.tasha === false && st.asi) h += `<p class="hint">Le opzioni del Calderone di Tasha sono spente: le accende il master.</p>`;
  $("lvChoice").innerHTML = h; $("lvOk").disabled = !choiceDone();
}
function choiceDone() {
  if (pick.nuova && !C.classiNuove(S).some(c => c.ok && c.id === pick.classe)) return false;
  const st = passo();
  if (st.asi) {
    if (pick.mode === "feat") {
      const t = talento(pick.feat); if (!t) return false;
      if (t.piu1 && t.piu1.length > 1 && !pick.featAb) return false;
      if ((t.effetti || {}).abilita && pick.abilita.length !== t.effetti.abilita) return false;
    } else if (pick.sel.length !== (pick.mode === "one" ? 1 : 2)) return false;
  }
  if (st.stile && !pick.style) return false;
  if (!raccogli(st.scelte, pick, chiSceglie()).completa) return false;
  if (pick.togli && !pick.metti) return false;
  return true;
}
function confirmLevel() {
  if (!choiceDone()) return;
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
  if (st.asi) fatto.asi = pick.mode === "feat" ? { feat: pick.feat, scelta: pick.featAb, abilita: pick.abilita } : { abil: pick.sel, step: pick.mode === "one" ? 2 : 1 };
  const era = fotografia(), { stato } = sali(S, st, fatto, C.livelliDopo(S, st.id));
  Object.assign(S, stato);
  $("veil").hidden = true; change(); mostraLivello(era, st, C.multiclasse ? `${st.nome} al ${st.livello}° livello: ecco cosa è cambiato.` : "Ecco cosa è cambiato.");
}
/* la carta di fine salita: i numeri di prima a confronto con quelli di adesso, i privilegi nuovi e gli incantesimi da scegliere */
function fotografia() { const X = D(); return { maxhp: S.maxhp, P: X.P, scores: { ...S.scores }, slot: slotDi(X.L, X), scelte: C.percorso(S).length, talenti: (S.asi || []).length }; }
function mostraLivello(era, st, sopra) {
  const X = D(), cose = [], cambia = (nome, a, b) => { if (a !== b) cose.push([nome, `${a} → ${b}`]); };
  cambia("Punti ferita massimi", era.maxhp, S.maxhp); cambia("Bonus di competenza", sg(era.P), sg(X.P));
  AB.forEach(k => cambia(ABL[k], era.scores[k], S.scores[k]));
  slotDi(X.L, X).forEach(x => cambia(`Slot di ${x.liv}° livello`, (era.slot.find(y => y.liv === x.liv) || { max: 0 }).max, x.max));
  /* ciò che è arrivato: i privilegi del livello (la sottoclasse per nome) e il talento preso */
  const talento1 = S.asi.slice(era.talenti).filter(a => a.feat).map(a => (talento(a.feat) || { nome: a.feat }).nome);
  const scelte = C.percorso(S).filter(r => r.classe === st.id && r.livello === st.livello && r.valore != null && r.valore !== r.def.predefinita).map(r => r.etichetta);
  /* «Circolo druidico», «Aumento dei punteggi»: sono domande, e la risposta è già scritta qui accanto */
  const domande = new Set(st.scelte.filter(c => c.tipo === "sottoclasse").map(c => c.titolo));
  const nuovi = [...new Set([...st.novita.map(n => n[0]).filter(n => !/^Aumento dei punteggi/.test(n) && !domande.has(n)), ...talento1, ...scelte])];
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
$("undoLv").onclick = () => {
  const u = $("undoLv"), b = S.history[S.history.length - 1]; if (!b) return;
  if (u.dataset.armed) { delete u.dataset.armed; u.textContent = "Annulla l'ultimo"; undoLevel(); }
  else { u.dataset.armed = "1"; u.textContent = `Tocca di nuovo per tornare al ${b.level}`; setTimeout(() => { delete u.dataset.armed; u.textContent = "Annulla l'ultimo"; }, 4000); }
};
$("lvChoice").addEventListener("change", e => {
  if (e.target.id === "clNuova") { pick = { ...pick, classe: e.target.value, style: null, scelte: {}, testi: {}, msg: {}, togli: "", metti: "" }; pick.mode = passo().asi ? (pick.mode || "two") : null; riepilogoLivello(); renderChoice(); }
  if (e.target.id === "featSel") { pick.feat = e.target.value; pick.featAb = null; pick.abilita = []; renderChoice(); }
  if (e.target.id === "stTogli") { pick.togli = e.target.value; if (!pick.togli) pick.metti = ""; renderChoice(); }
  if (e.target.id === "stMetti") { pick.metti = e.target.value; renderChoice(); }
});
$("lvChoice").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.classe) { const nuova = b.dataset.classe === "+"; pick = { ...pick, nuova, classe: nuova ? "" : b.dataset.classe, style: null, scelte: {}, testi: {}, msg: {}, togli: "", metti: "" }; pick.mode = passo().asi ? (pick.mode || "two") : null; riepilogoLivello(); }
  else if (b.dataset.mode) { pick.mode = b.dataset.mode; pick.sel = []; }
  else if (b.dataset.ab) { const k = b.dataset.ab; pick.sel = pick.sel.includes(k) ? pick.sel.filter(x => x !== k) : [...pick.sel, k]; }
  else if (b.dataset.style) pick.style = b.dataset.style;
  else if (b.dataset.fab) pick.featAb = b.dataset.fab;
  else if (b.dataset.fsk) { const n = b.dataset.fsk; pick.abilita = pick.abilita.includes(n) ? pick.abilita.filter(x => x !== n) : [...pick.abilita, n]; }
  else if (b.dataset.sc) {
    const c = attive(passo().scelte, pick.scelte).find(x => x.id === b.dataset.sc); if (!c) return;
    const o = opzioniDi(c, chiSceglie()), prima = pick.scelte[c.id], dopo = tocca(c, prima, b.dataset.v, o), n = quanteDi(c, o);
    /* già scelte tutte: lo si dice, invece di non fare niente */
    pick.msg = dopo === prima && aElenco(c) ? { [c.id]: giaTutte(n) } : {};
    pick.scelte = { ...pick.scelte, [c.id]: dopo };
    if (c.tipo === "sottoclasse") riepilogoLivello();   /* la sottoclasse porta novità, scelte e a volte punti ferita */
  }
  else return;
  renderChoice();
});
/* ciò che si scrive a mano (il nome di una sottoclasse, un incantesimo): senza ridisegnare, o il cursore scapperebbe */
$("lvChoice").addEventListener("input", e => {
  const id = e.target.dataset && e.target.dataset.scTesto; if (!id) return;
  pick.testi = { ...pick.testi, [id]: e.target.value }; $("lvOk").disabled = !choiceDone();
});

/* ---------- armi ---------- */
$("wEdit").onclick = () => { editW = !editW; render(); };
$("wForm").addEventListener("submit", e => {
  e.preventDefault();
  const n = $("wName").value.trim(); if (!n) { $("wName").focus(); toast("Scrivi prima il nome dell'arma"); return; }
  const dice = $("wDice").value.split("d").map(Number), ranged = $("wRanged").checked, mun = ranged ? $("wMun").value : "";
  const arma = { id: "w" + Date.now().toString(36), n, t: $("wType").value, note: $("wNote").value.trim(), ab: $("wAb").value, dice, magic: +$("wMagic").value || 0, ranged };
  if (mun === "+") {   /* munizioni speciali nuove, con il loro nome e quante sono */
    const nome = $("wMunNome").value.trim(); if (!nome) { $("wMunNome").focus(); toast("Scrivi prima il nome delle munizioni"); return; }
    const sc = aggiungiScorta(S, nome, parseInt($("wMunN").value, 10)); S.munizioni = sc.munizioni; arma.mun = sc.id;
  } else if (mun) arma.mun = mun;
  else if (ranged) arma.ammo = true;
  S.weapons = [...S.weapons, arma];
  if (!S.inv.includes(n)) S.inv.push(n);
  $("wForm").reset(); $("wMunWrap").hidden = true; $("wMunNuove").hidden = true; change(); toast(`${n}: aggiunta`);
});
/* un'arma a distanza: con quali munizioni? comuni (con la nostra regola non si contano) o speciali, anche nuove */
$("wRanged").addEventListener("change", e => {
  $("wMunWrap").hidden = !e.target.checked; if (!e.target.checked) return;
  $("wAb").value = "des";
  $("wMun").innerHTML = `<option value="">Comuni${opzioni().munizioniInfinite ? " (infinite, non si contano)" : ""}</option>` +
    (S.munizioni || []).map(m => `<option value="${esc(m.id)}">${esc(m.nome)} (${m.n})</option>`).join("") + `<option value="+">Nuove munizioni speciali…</option>`;
  $("wMunNuove").hidden = true;
});
$("wMun").addEventListener("change", e => { $("wMunNuove").hidden = e.target.value !== "+"; if (e.target.value === "+") $("wMunNome").focus(); });

/* ---------- da parte: un oggetto perso, rubato o prestato, che può tornare ---------- */
const seCambiaCa = era => { const ora = D().ca; return ora === era ? "" : ` CA da ${era} a ${ora}.`; };
function metti(quale) {
  const arma = quale.arma && S.weapons.find(w => w.id === quale.arma), t = arma ? arma.n : S.inv[quale.i], pezzo = riconosci(t), era = D().ca;
  /* la CA scritta a mano è proprio quella di ciò che portava: da qui in poi la conta l'app, così cambia quando l'armatura non c'è */
  if (pezzo && !Array.isArray(S.indossati)) { const d = dedotti({ inv: S.inv, ca: S.ca, des: mod(S.scores.des), stili: S.styles }); if (d && d.includes(chiave(t))) S.indossati = d; }
  const r = mettiDaParte(S, quale, Date.now());
  Object.assign(S, r.campi); zainoAperto = null; change();
  toast(`${r.nome}: da parte.${seCambiaCa(era)} ${pezzo && !Array.isArray(S.indossati) ? "La CA è scritta a mano: correggila da «Modifica»." : "Quando torna, «Riprendi» è in fondo allo zaino."}`, 5200);
}
function riprendiOggetto(id) {
  const era = D().ca, r = riprendi(S, id); if (!r) return;
  Object.assign(S, r.campi); change();
  const come = [r.indossato && "addosso", r.sintonia && "in sintonia"].filter(Boolean);
  toast(`${r.nome}: di nuovo con te${come.length ? `, ${elencoNomi(come)}` : ""}.${seCambiaCa(era)}${r.sintoniaPiena ? ` La sintonia no: hai già ${SINTONIA_MAX} oggetti.` : ""}`, 5200);
}
/* un comando che non si annulla: il primo tocco chiede, il secondo (entro pochi secondi) conferma */
function dueTocchi(b) {
  if (b.dataset.armed) return true;
  const prima = b.textContent;
  b.dataset.armed = "1"; b.textContent = "Togli?"; b.classList.add("armed");
  setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = prima; b.classList.remove("armed"); } }, 3500);
  return false;
}

/* ---------- tocchi sulla scheda ---------- */
$("vistaScheda").addEventListener("click", e => {
  if (!S) return;
  /* losanghe: si tocca una disponibile per spenderla (con quelle dopo), una usata per riaverla */
  const p = e.target.closest(".pip[data-k]");
  if (p) {
    const k = p.dataset.k, i = +p.dataset.i, max = +p.closest(".pips").dataset.max, avere = p.hasAttribute("data-avere");
    const pieni = avere ? (S[k] || 0) : max - (S[k] || 0), nuovi = i < pieni ? i : i + 1;
    S[k] = avere ? nuovi : max - nuovi; change(); return;
  }
  /* "Lancia": lo slot si spende da solo (il più basso libero, dal livello dell'incantesimo in su) e la concentrazione si segna */
  const la = e.target.closest("[data-lancia]");
  if (la) {
    const X = D(), liv = +la.dataset.liv, slot = slotDi(X.L, X).find(x => x.liv >= liv && x.usati < x.max);
    if (!slot) { toast(slotDi(X.L, X).some(x => x.liv >= liv) ? "Slot finiti per questo livello: tornano col riposo lungo" : `Non hai ancora slot di ${liv}° livello`, 4000); return; }
    S["slot" + slot.liv] = (S["slot" + slot.liv] || 0) + 1;
    const conc = la.hasAttribute("data-conc-l"), prima = S.conc;
    if (conc) S.conc = la.dataset.lancia;
    change();
    toast(`${la.dataset.lancia} · slot di ${slot.liv}°${conc ? (prima && prima !== S.conc ? ` · finisce ${prima}` : " · concentrazione") : ""}`, 4000);
    return;
  }
  const dp = e.target.closest(".pip[data-dk]");
  if (dp) { const k = dp.dataset.dk, i = +dp.dataset.i; S[k] = (i < S[k]) ? i : i + 1; change(); return; }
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
  if (e.target.closest("[data-conc-fine]")) { S.conc = ""; change(); toast("Concentrazione terminata"); return; }
  const cc = e.target.closest("[data-conc]");
  if (cc) { S.conc = cc.dataset.conc; change(); toast(`Concentrazione: ${S.conc}`); return; }
  const ic = e.target.closest("[data-inc]");
  if (ic) { apriIncantesimi(ctx, ic.dataset.inc); return; }
  const sce = e.target.closest("[data-scelta]");
  if (sce) { apriScelta(ctx, sce.dataset.scelta); return; }
  if (e.target.closest("#scelteFascia")) { const r = mancanti(C.percorso(S))[0]; if (r) apriScelta(ctx, chiaveRiga(r), { avanti: true }); return; }
  const po = e.target.closest("[data-pool]");
  if (po) { const k = po.dataset.pool; S[k] = Math.max(0, Math.min(+po.dataset.max, (S[k] || 0) - +po.dataset.n)); change(); return; }
  const ex = e.target.closest("[data-exh]");
  if (ex) { S.exh = Math.max(0, Math.min(6, S.exh + +ex.dataset.exh)); change(); return; }
  const mu = e.target.closest("[data-mun]");
  if (mu) {
    const id = mu.dataset.mun, d = +mu.dataset.d;
    if (id === "comuni") S.ammo = Math.max(0, (S.ammo || 0) + d);
    else S.munizioni = (S.munizioni || []).map(m => m.id === id ? { ...m, n: Math.max(0, m.n + d) } : m);
    change(); return;
  }
  if (e.target.closest("[data-mun-aggiungi]")) {
    const nome = $("munNuovaNome").value.trim();
    if (!nome) { $("munNuovaNome").focus(); toast("Scrivi prima il nome delle munizioni"); return; }
    S.munizioni = aggiungiScorta(S, nome, parseInt($("munNuovaN").value, 10) || 0).munizioni;
    $("munNuovaNome").value = ""; $("munNuovaN").value = ""; change(); toast(`${nome}: aggiunte. Per usarle, scegli quale arma le tira`, 4000); return;
  }
  const md = e.target.closest("[data-mundel]");
  if (md) {   /* una scorta tolta: le armi che la usavano tornano alle munizioni comuni */
    const id = md.dataset.mundel;
    S.munizioni = (S.munizioni || []).filter(m => m.id !== id);
    S.weapons = S.weapons.map(w => w.mun === id ? (({ mun, ...resto }) => ({ ...resto, ammo: true }))(w) : w);
    change(); return;
  }
  const co = e.target.closest("[data-coin]");
  if (co) { const k = co.dataset.coin; S.coins[k] = Math.max(0, (S.coins[k] || 0) + +co.dataset.step); change(); return; }
  const at = e.target.closest("[data-att]");
  if (at && !at.disabled) {
    const r = cambiaSintonia(S.attuned, S.inv[+at.dataset.att]);
    if (r.esito === "piena") { toast(`Hai già ${SINTONIA_MAX} oggetti in sintonia: toglila prima a uno`, 3200); return; }
    S.attuned = r.inSintonia; change(); return;
  }
  const ind = e.target.closest("[data-porta]");
  if (ind) {
    const t = S.inv[+ind.dataset.porta], prima = Array.isArray(S.indossati), era = D().ca;
    S.indossati = indossa(S.indossati || [], t); change();
    const ora = D().ca, messo = S.indossati.includes(chiave(t)), nome = rigaZaino(t, []).nome;
    toast(`${messo ? "Indossi" : "Hai tolto"}: ${nome}. ${prima ? (ora === era ? `CA ${ora}` : `CA da ${era} a ${ora}`) : `Da adesso la CA la calcola l'app da ciò che indossi: ${ora}`}`, prima ? 3200 : 5200);
    return;
  }
  if (e.target.closest("[data-ca-mano]")) { delete S.indossati; change(); toast(`La CA torna quella scritta a mano: ${D().ca}`, 3600); return; }
  const wd = e.target.closest("[data-wdel]");
  if (wd) {
    if (dueTocchi(wd)) { S.weapons = S.weapons.filter(w => w.id !== wd.dataset.wdel); change(); }
    return;
  }
  const qo = e.target.closest("[data-qta-ogg]");
  if (qo && !qo.disabled) {
    const r = cambiaQuantita({ inv: S.inv, inSintonia: S.attuned }, +qo.dataset.qtaOgg, +qo.dataset.d);
    S.inv = r.inv; S.attuned = r.inSintonia; change(); return;
  }
  const dp0 = e.target.closest("[data-da-parte],[data-da-parte-arma]");
  if (dp0) { metti(dp0.dataset.daParteArma ? { arma: dp0.dataset.daParteArma } : { i: +dp0.dataset.daParte }); return; }
  const ri = e.target.closest("[data-riprendi]");
  if (ri) { riprendiOggetto(ri.dataset.riprendi); return; }
  const sco = e.target.closest("[data-scorda]");
  if (sco) { if (dueTocchi(sco)) { S.daParte = scorda(S, sco.dataset.scorda); change(); } return; }
  const del = e.target.closest("[data-del]");
  if (del) {
    const r = togliOggetto({ inv: S.inv, inSintonia: S.attuned }, +del.dataset.del);
    S.inv = r.inv; S.attuned = r.inSintonia; zainoAperto = null; change(); toast(`Tolto dallo zaino: ${r.tolto}`); return;
  }
  /* telefono: toccare la riga di un oggetto la apre (e chiude quella che era aperta) */
  const ao = e.target.closest("[data-apri-ogg]");
  if (ao) { const i = +ao.dataset.apriOgg; zainoAperto = zainoAperto === i ? null : i; zainoAppena = zainoAperto != null; render(); return; }
});
COINS.forEach(([k]) => $("c_" + k).addEventListener("input", e => { S.coins[k] = Math.max(0, parseInt(e.target.value, 10) || 0); change(); }));
$("addForm").addEventListener("submit", e => {
  e.preventDefault(); const v = $("newItem").value.trim();
  if (!v) { $("newItem").focus(); toast("Scrivi prima il nome dell'oggetto"); return; }
  S.inv = aggiungiOggetto(S.inv, v); $("newItem").value = "";
  const w = $("isWeapon").checked; $("isWeapon").checked = false; change();
  if (w) {
    editW = true; render(); $("wName").value = v; $("wForm").scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => $("wDice").focus({ preventScroll: true }), 350);
    toast(`${v}: completa i dati dell'arma`, 4000);
  }
});
$("notes").addEventListener("input", e => { S.notes = e.target.value; change(); });


/* munizioni: in "Modifica armi e munizioni" il nome si riscrive sul posto */
document.addEventListener("change", e => {
  const n = e.target.closest?.("[data-munnome]"); if (!n || !S) return;
  const nome = n.value.trim(); if (!nome) { render(); return; }
  S.munizioni = (S.munizioni || []).map(m => m.id === n.dataset.munnome ? { ...m, nome } : m); change(); toast("Nome cambiato");
});
