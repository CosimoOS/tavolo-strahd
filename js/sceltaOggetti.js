/* La finestra per trovare un oggetto: quelli che il master ha descritto, quelli dell'app divisi per reparto, o uno scritto a mano.
   Toccando il nome si legge che cos'è; il + lo mette nello zaino, e la finestra resta aperta per prenderne altri.
   Sul computer (css/pc.css) i reparti stanno a sinistra, fermi, e delle righe si legge già l'inizio della descrizione.
   Con scegli la stessa finestra serve a dire che cos'è un oggetto che c'è già («È questo»). I conti stanno in regole/oggetti.js.

   ctx: la scheda aperta (js/cose/pagina.js) */
import { icona } from "./icone.js";
import { finestra } from "./passi.js";
import { conMouse, suComputer } from "./schermo.js";
import { conAttaccoDi } from "./regole/attacchi.js";
import { clone } from "./regole/base.js";
import { CATEGORIE, cercaOggetti, definizione, nomeOggetto, reparti, sottoOggetto } from "./regole/oggetti.js";
import { conMassimo } from "./regole/pf.js";
import { aiPunti } from "./regole/testo.js";
import { aggiungiAlloZaino, righeZaino } from "./regole/zaino.js";
import { apriOggettoNuovo } from "./cose/oggetto.js";
import { esc } from "./cose/pagina.js";

const MASSIMO = 80;   // cercando, le righe che si mostrano: di più non servono a nessuno
const SUBITO = 24;    // le righe scritte aprendo: ne riempiono due schermi. Le altre arrivano dopo, a foglio già fermo, così non lo rallentano
const attesa = ms => new Promise(r => setTimeout(r, ms));

/** cerca: già scritto; scegli(o): con «È questo» (o ciò che dice questo) si torna a chi ha aperto la finestra; titolo: in cima, se non è il nome
    di chi ha lo zaino; prima: com'era quando la si è lasciata. */
export function apriOggetti(ctx, { cerca = "", scegli = null, questo = "È questo", titolo = "", indietro = null, prima = null } = {}) {
  const tutti = reparti(), z = prima || { rep: tutti[0].id, cerca, aperti: new Set(), y: 0 };
  let coda = [], sveglia = 0;                          // le righe ancora da scrivere: [oggetto, con la categoria, il titolo del gruppo se ne comincia uno]
  let mostrati = [];                                   // gli oggetti nelle righe, nell'ordine in cui si vedono: ogni pulsante dice il suo posto
  const corpo = () => document.querySelector(suComputer() ? "#passi .mag-lista" : "#passi .passi-corpo"), torna = () => apriOggetti(ctx, { scegli, questo, titolo, indietro, prima: z });
  /* quanti ne ha già, contando insieme «Torcia» e «Torce ×10» */
  function neHa(o) { return righeZaino(ctx.S).reduce((n, r) => n + ((r.d ? r.d.n : nomeOggetto(r.t)) === o.n ? r.n : 0), 0); }
  const sotto = (o, categoria) => { const n = scegli || ctx.catalogo ? 0 : neHa(o); return [o.raro || o.sint ? sottoOggetto(o) : categoria ? CATEGORIE[o.tipo] : "", o.costo, n && `ne hai ${n}`].filter(Boolean).join(" · "); };
  function riga(o, categoria) {
    const n = mostrati.push(o) - 1, aperta = z.aperti.has(o.n), s = sotto(o, categoria);
    return `<div class="mag-riga${aperta ? " aperta" : ""}"><button type="button" class="mag-apri" data-ro-apri="${n}" aria-expanded="${aperta}"><b>${esc(o.n)}</b><small>${esc(aiPunti(s))}</small></button>
      ${scegli ? `<button type="button" class="btn mag-questo" data-ro-metti="${n}">${esc(questo)}</button>` : `<button type="button" class="mag-tasto" data-ro-metti="${n}" aria-pressed="false" aria-label="Metti nell'inventario: ${esc(o.n)}">${icona("piu", "si-piu")}${icona("fatto", "si-fatto")}</button>`}
      <div class="mag-testo"${aperta || suComputer() ? "" : " hidden"}><p>${esc(o.t || "Nessuna descrizione.")}</p></div></div>`;
  }
  const righe = v => v.map(([o, categoria, titolo]) => `${titolo === undefined ? "" : `</div>${titolo ? `<h2 class="sez">${esc(titolo)}</h2>` : ""}<div class="mag-gruppo">`}${riga(o, categoria)}`).join("");
  /* i gruppi uno dopo l'altro: le prime righe adesso, le altre in coda. tutto: si torna a una lista già scorsa, e deve esserci fino in fondo */
  function gruppi(v, categoria) {
    const l = v.flatMap(g => g.lista.map((o, i) => i ? [o, categoria] : [o, categoria, g.nome])); coda = l.splice(intera ? l.length : SUBITO);
    clearTimeout(sveglia); if (coda.length) sveglia = setTimeout(ilResto, 480);
    return l.length ? `${righe(l).slice(6)}</div>` : "";   // il primo </div> non chiude niente
  }
  function ilResto() {
    clearTimeout(sveglia); const ultimo = [...document.querySelectorAll("#passi .mag-ogg .mag-gruppo")].pop(); if (!coda.length || !ultimo || !d.aperta) return;
    const nuove = document.createElement("div"); nuove.innerHTML = `<div>${righe(coda.splice(0, 60))}</div>`;
    const [stesso, ...altri] = nuove.children; ultimo.append(...stesso.children); ultimo.after(...altri);
    if (coda.length) sveglia = setTimeout(ilResto, 30);
  }
  let intera = !!prima;
  function lista() {
    mostrati = []; coda = []; const parola = z.cerca.trim();
    const scrivi = scegli ? "" : `<button type="button" class="bv mag-scrivi" data-ro-nuovo>${icona("piu")}${parola ? `Scrivi tu che cos'è «${esc(parola)}»` : "Scrivi un oggetto tuo"}</button>`;
    if (!parola) return gruppi((tutti.find(r => r.id === z.rep) || tutti[0]).gruppi) + scrivi;
    const v = cercaOggetti(parola), uguale = v.some(o => o.n.toLowerCase() === parola.toLowerCase());
    /* un nome che l'app capisce anche se non è nell'elenco: «Spada lunga +1», «Pergamena di palla di fuoco» */
    const capito = !uguale && definizione({}, parola), suo = capito && !v.some(o => o.n === capito.n) ? [{ ...capito, n: nomeOggetto(parola) }] : [];
    const trovati = [...suo, ...v.slice(0, MASSIMO)];
    const com = !scegli && !uguale && !suo.length ? `<button type="button" class="bv mag-scrivi" data-ro-come>${icona("piu")}Metti «${esc(parola)}» così com'è</button>` : "";
    return `${trovati.length ? gruppi([{ nome: "", lista: trovati }], true) : `<p class="mag-niente">Nessun oggetto con «${esc(parola)}». ${scegli ? "Prova con una parola sola, o torna indietro e scrivi tu che cos'è." : "Se è una cosa della vostra storia, scrivila tu."}</p>`}
      ${v.length > MASSIMO ? `<p class="mag-niente">Ce ne sono altri ${v.length - MASSIMO}: scrivi qualche lettera in più.</p>` : ""}${com}${scrivi}`;
  }
  /* sul computer i reparti restano in vista anche cercando: ci si torna con un clic */
  const cercando = () => !!z.cerca.trim(), schede = () => tutti.map(r => `<button type="button" data-ro-rep="${r.id}" aria-pressed="${r.id === z.rep && !(suComputer() && cercando())}">${esc(r.nome)}</button>`).join("");
  function disegna(nuovo = true) {
    d.mostra(`<div class="mag mag-ogg">
      <div class="mag-testa"><label class="mag-cerca">${icona("cerca")}<input type="search" data-ro-cerca value="${esc(z.cerca)}" placeholder="Cerca un oggetto" aria-label="Cerca un oggetto" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label>
        <div class="mag-da" role="group" aria-label="Reparto"${cercando() && !suComputer() ? " hidden" : ""}>${schede()}</div></div>
      <div class="mag-lista">${lista()}</div></div>`, { nuovoPasso: nuovo, indietro: !!indietro });
    const su = document.querySelector(`#passi [data-ro-rep="${z.rep}"]`); if (su && su.offsetParent) su.scrollIntoView({ block: "nearest", inline: "center" });
  }
  /* nello zaino: se è un'arma va anche tra gli attacchi; una dotazione si apre in quello che contiene */
  function metti(che) {
    const era = clone(ctx.S), q = aggiungiAlloZaino(ctx.S, che); if (!q.nomi.length) return;
    const N = { ...ctx.S, ...q.campi }, M = q.nomi.length > 1 ? N : conAttaccoDi(N, q.nomi[0]);
    ctx.salva(conMassimo(era, M)); ctx.ricorda(q.nomi.length > 1 ? `Nell'inventario: ${q.nomi.length} cose` : `Nell'inventario${M === N ? "" : " e tra gli attacchi"}: ${nomeOggetto(q.nomi[0])}`, era);
  }

  const d = finestra({
    chiave: "oggetti", titolo: titolo || (scegli || ctx.catalogo ? ctx.C.name : suComputer() ? `Inventario di ${ctx.C.name}` : "Inventario"), onIndietro: indietro,
    rinfresca: () => { const y = corpo().scrollTop; intera = true; d.pezzo(".mag-lista", lista()); intera = false; corpo().scrollTop = y; },   // «ne hai 1» dopo «Annulla»
    onInput: e => {
      if (!e.target.matches("[data-ro-cerca]")) return; z.cerca = e.target.value;
      if (suComputer()) d.pezzo(".mag-da", schede()); else document.querySelector("#passi .mag-da").hidden = cercando();
      d.pezzo(".mag-lista", lista());
    },
    onClick: async e => {
      const riga = e.target.closest(".mag-riga"), b = e.target.closest("button") || (riga && suComputer() && !String(getSelection()) ? riga.querySelector(".mag-apri") : null); if (!b) return; const k = b.dataset;
      if (k.roApri) {
        const o = mostrati[+k.roApri], su = !z.aperti.has(o.n), r = b.closest(".mag-riga"); if (su) z.aperti.add(o.n); else z.aperti.delete(o.n);
        r.classList.toggle("aperta", su); b.setAttribute("aria-expanded", su); r.querySelector(".mag-testo").hidden = !su && !suComputer(); return;
      }
      if (k.roRep) { z.rep = k.roRep; if (suComputer()) z.cerca = ""; disegna(false); corpo().scrollTop = 0; return; }
      if ("roNuovo" in k) { z.y = corpo().scrollTop; return apriOggettoNuovo(ctx, { nome: z.cerca.trim(), indietro: torna, finito: v => { if (scegli) return scegli(v); Object.assign(z, { cerca: "", y: 0 }); torna(); ctx.avvisa(`${ctx.catalogo ? "Aggiunto" : "Nell'inventario"}: ${v.nome.trim()}`, 4000); } }); }
      if ("roCome" in k) { metti(z.cerca); z.cerca = ""; return disegna(false); }
      if (!k.roMetti) return;
      const o = mostrati[+k.roMetti]; if (scegli) return scegli(o);
      metti(o); const piccolo = b.closest(".mag-riga").querySelector(".mag-apri small"); piccolo.textContent = aiPunti(sotto(o, !!z.cerca.trim()));
      b.setAttribute("aria-pressed", "true"); await attesa(1100); b.setAttribute("aria-pressed", "false");   // la spunta dice che è fatto, poi si può prenderne un altro
    },
  });
  disegna(!prima); intera = false; if (prima) corpo().scrollTop = z.y; else if (conMouse()) document.querySelector("#passi [data-ro-cerca]").focus();
}
