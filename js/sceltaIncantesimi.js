/* La finestra per scegliere trucchetti e incantesimi: dall'elenco della propria classe, da quello di tutte le altre,
   o scritti a mano (js/cose/incantesimo.js). Il numero previsto dalla classe avvisa ma non blocca, e si può cambiare.
   Ogni tocco si salva subito sulla scheda. I conti stanno in regole/magieScelte.js.
   Sul computer (css/pc.css) a sinistra restano i conti e quelli scelti, a destra scorre l'elenco: di ognuno si legge già che cosa fa,
   e si clicca la riga per metterlo o toglierlo.

   ctx: la scheda aperta { C: le regole del personaggio, S: il suo stato, X: i suoi numeri, salva(statoNuovo) } */
import { finestra } from "./passi.js";
import { invito, suComputer } from "./schermo.js";
import { icona } from "./icone.js";
import { conto, metti, togli, cercaIncantesimi, riportaIncantesimo, togliMio } from "./regole/magieScelte.js";
import { conLimite } from "./regole/aMano.js";
import { etichettaIncantesimo, livelloDi } from "./regole/magia.js";
import { aiPunti } from "./regole/testo.js";
import { ELENCO } from "./classi/incantesimi.js";
import { CLASSI } from "./classi/index.js";
import { apriIncantesimo } from "./cose/incantesimo.js";
import { apriPagina } from "./cose/pagina.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const NOME = { trucchetti: "Trucchetti", preparati: "Preparati", conosciuti: "Conosciuti" };

/** prima: com'era la finestra quando la si è lasciata per scriverne uno, o per cambiare quanti sceglierne. */
export function apriIncantesimi(ctx, classe, parte, prima = null) {
  /* cosa si sta guardando: la classe, trucchetti o incantesimi, il suo elenco o tutti, cosa si cerca, le righe aperte, fin dove si è scorso */
  const z = prima || { classe, parte: parte || "", da: "suo", cerca: "", aperti: new Set(), y: 0 };
  const corpo = () => document.querySelector(suComputer() ? "#passi .mag-lista" : "#passi .passi-corpo"), torna = () => apriIncantesimi(ctx, z.classe, z.parte, z);
  const magie = () => ctx.C.magie(ctx.S.level, ctx.X, ctx.S);
  const m = () => { const tutte = magie(); return tutte.find(x => x.id === z.classe) || tutte[0]; };
  const pezzo = mm => z.parte === "trucchetti" && mm.trucchetti ? mm.trucchetti : mm;
  const inizio = m();
  if (!inizio) return;
  z.classe = inizio.id;
  if (!z.parte) z.parte = inizio.trucchetti && conto(inizio.trucchetti.scelti.length, inizio.trucchetti.limite).mancano ? "trucchetti" : "incantesimi";
  if (!inizio.trucchetti) z.parte = "incantesimi";

  /* ---------- i pezzi della finestra ---------- */
  function parti(mm) {
    const voce = (k, nome, p) => { const c = conto(p.scelti.length, p.limite);
      return `<button type="button" data-mag-parte="${k}" aria-pressed="${z.parte === k}"><span>${nome}</span><b class="num${c.mancano ? " manca" : c.inPiu ? " inpiu" : ""}">${c.testo}</b></button>`; };
    return (mm.trucchetti ? voce("trucchetti", NOME.trucchetti, mm.trucchetti) : "") + voce("incantesimi", mm.preparati ? NOME.preparati : NOME.conosciuti, mm);
  }
  function nota(mm) {
    const p = pezzo(mm), c = conto(p.scelti.length, p.limite), tr = z.parte === "trucchetti";
    const quanti = ` <button type="button" class="btn link" data-mag-quanti>Cambia quanti</button>`;
    if (c.inPiu) return `${c.inPiu === 1 ? "Uno" : c.inPiu} in più di quelli previsti: va bene se te ${c.inPiu === 1 ? "lo dà" : "li danno"} un oggetto, un talento o il master.${quanti}`;
    if (c.mancano) return `Ne puoi scegliere ancora ${c.mancano === 1 ? "uno" : c.mancano}.${!tr && mm.regola ? ` ${esc(mm.regola)}` : ""}${quanti}`;
    return (tr ? "Si lanciano a volontà. Se ne impara uno nuovo solo salendo di livello." : mm.regola ? `${esc(mm.regola)} Se ne imparano di nuovi salendo di livello.` : mm.preparati ? "Si possono cambiare dopo ogni riposo lungo." : "Se ne imparano di nuovi salendo di livello: in quel momento puoi anche cambiarne uno.") + quanti;
  }
  const scelti = mm => { const p = pezzo(mm);
    return p.scelti.length ? p.scelti.map(i => `<button type="button" class="mag-scelto" data-mag-n="${esc(i.n)}" aria-pressed="true" aria-label="Togli ${esc(i.n)}">${esc(i.n)}${icona("chiudi")}</button>`).join("")
      : `<span class="mag-vuoto">${suComputer() ? "Ancora nessuno: clicca nell'elenco quelli che vuoi." : `Ancora nessuno: ${invito("tocca")} ${icona("piu")} accanto a quelli che vuoi.`}</span>`; };
  /* di chi è un incantesimo che non sta nell'elenco della propria classe */
  const diChi = i => i.mio ? "scritto da te" : (i.classi || []).map(k => (CLASSI[k] || {}).nome || k).join(", ");
  function riga(i, suo, sceltiQui, conLivello) {
    const on = sceltiQui.has(i.n), pc = suComputer(), aperta = pc || z.aperti.has(i.n);
    return `<div class="mag-riga${aperta ? " aperta" : ""}">${pc ? `<span class="mag-apri">` : `<button type="button" class="mag-apri" data-mag-apri="${esc(i.n)}" aria-expanded="${aperta}">`}<b>${esc(i.n)}</b>
        <small>${esc(aiPunti([conLivello ? livelloDi(i) : "", etichettaIncantesimo(i), suo.has(i.n) ? "" : diChi(i)].filter(Boolean).join(" · ")))}</small>${pc ? "</span>" : "</button>"}
      <button type="button" class="mag-tasto" data-mag-n="${esc(i.n)}" aria-pressed="${on}" aria-label="${on ? "Togli" : "Aggiungi"} ${esc(i.n)}">${icona("piu", "si-piu")}${icona("fatto", "si-fatto")}</button>
      <div class="mag-testo"${aperta ? "" : " hidden"}><p>${esc(i.t || "Nessuna descrizione.")}</p>${i.mio ? `<button type="button" class="btn link" data-mag-modifica="${esc(i.n)}">Modifica</button><button type="button" class="btn link" data-mag-cancella="${esc(i.n)}">${ELENCO.some(e => e.n === i.n) ? "Riporta com'era" : "Cancella"}</button>` : ""}</div></div>`;
  }
  function lista(mm) {
    const tr = z.parte === "trucchetti", p = pezzo(mm), giusto = i => tr ? !i.liv : i.liv > 0;
    const suoi = p.lista.filter(i => giusto(i) && (tr || i.liv <= mm.max)), suo = new Set(suoi.map(i => i.n)), fissi = new Set(mm.fissi.map(i => i.n));
    const miei = (ctx.S.incantesimiMiei || []).filter(i => !i.extra && giusto(i)).map(i => ({ ...i, mio: true })), qui = new Set(p.scelti.map(i => i.n));
    const base = [...miei, ...(z.da === "tutti" ? ELENCO.filter(i => giusto(i) && !fissi.has(i.n)) : suoi)].filter((i, n, a) => a.findIndex(x => x.n === i.n) === n);
    const trovati = cercaIncantesimi(base, z.cerca), scrivi = suComputer() ? "" : `<button type="button" class="bv mag-scrivi" data-mag-scrivi>${icona("piu")}Scrivi${tr ? " un trucchetto tuo" : " un incantesimo tuo"}</button>`;
    if (!trovati.length) {
      /* si cerca un trucchetto tra gli incantesimi (o il contrario): lo si dice e ci si va con un tocco */
      const altrove = mm.trucchetti && cercaIncantesimi(ELENCO.filter(i => !giusto(i)), z.cerca)[0], altra = tr ? "incantesimi" : "trucchetti";
      return `<p class="mag-niente">Nessun ${tr ? "trucchetto" : "incantesimo"} con «${esc(z.cerca)}»${z.da === "suo" ? " nel tuo elenco" : ""}.</p>
      ${altrove ? `<button type="button" class="bv mag-scrivi" data-mag-parte="${altra}" data-tutti>${esc(altrove.n)} è tra ${tr ? "gli incantesimi" : "i trucchetti"}</button>` : ""}
      ${z.da === "suo" ? `<button type="button" class="bv mag-scrivi" data-mag-da="tutti">Cerca in tutte le classi</button>` : ""}${scrivi}`;
    }
    const gruppo = (titolo, v, conLivello) => v.length ? `${titolo ? `<h2 class="sez">${titolo}</h2>` : ""}<div class="mag-gruppo">${v.map(i => riga(i, suo, qui, conLivello)).join("")}</div>` : "";
    const pronti = mm.fissi.filter(giusto), sempre = pronti.length && !z.cerca ? `<p class="mag-fissi">${pronti.length === 1 ? "Sempre pronto, non conta" : "Sempre pronti, non contano"}: ${esc(pronti.map(i => i.n).join(", "))}.</p>` : "";
    /* cercando si vede un solo elenco, i più vicini in cima; altrimenti un gruppo per livello */
    if (z.cerca || tr) return sempre + gruppo("", trovati, !tr) + scrivi;
    const livelli = [...new Set(trovati.map(i => i.liv))].sort((a, b) => a - b);
    return sempre + livelli.map(l => gruppo(`${l}° livello${l > mm.max ? ` <small>più alto di quelli che puoi ${mm.preparati ? "preparare" : "conoscere"}</small>` : ""}`, trovati.filter(i => i.liv === l), false)).join("") + scrivi;
  }
  function disegna(nuovo = true) {
    const mm = m(), tutte = magie();
    d.mostra(`<div class="mag">
      ${tutte.length > 1 ? `<div class="seg mag-classi" role="group" aria-label="Classe">${tutte.map(x => `<button type="button" data-mag-classe="${x.id}" aria-pressed="${x.id === mm.id}">${esc(x.nome)}</button>`).join("")}</div>` : ""}
      <div class="mag-testa"><div class="mag-parti">${parti(mm)}</div>
        <label class="mag-cerca">${icona("cerca")}<input type="search" data-mag-cerca value="${esc(z.cerca)}" placeholder="Cerca per nome o effetto" aria-label="Cerca un incantesimo" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label></div>
      <p class="mag-nota" aria-live="polite">${nota(mm)}</p>
      <div class="mag-scelti">${scelti(mm)}</div>
      <div class="mag-da" role="group" aria-label="Da quale elenco">${[["suo", `Elenco: ${mm.nome}`], ["tutti", "Tutte le classi"]].map(([k, n]) => `<button type="button" data-mag-da="${k}" aria-pressed="${z.da === k}">${esc(n)}</button>`).join("")}</div>
      ${suComputer() ? `<button type="button" class="btn mag-tuo" data-mag-scrivi>${icona("piu")}Scrivine uno tuo</button>` : ""}
      <div class="mag-lista" data-scorre="incantesimi">${lista(mm)}</div></div>`, { nuovoPasso: nuovo });
  }
  /* dopo un tocco si aggiornano solo i conti e i segni: l'elenco non si muove sotto il dito */
  function aggiorna() {
    const mm = m(), qui = new Set(pezzo(mm).scelti.map(i => i.n));
    d.pezzo(".mag-parti", parti(mm)); d.pezzo(".mag-nota", nota(mm)); d.pezzo(".mag-scelti", scelti(mm));
    document.querySelectorAll("#passi .mag-tasto").forEach(b => { const on = qui.has(b.dataset.magN); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", `${on ? "Togli" : "Aggiungi"} ${b.dataset.magN}`); });
  }

  /* ---------- quanti se ne possono scegliere: lo dice la classe, ma un oggetto o il master possono cambiarlo ---------- */
  function quanti() {
    const mm = m(), p = pezzo(mm), nome = (z.parte === "trucchetti" ? NOME.trucchetti : mm.preparati ? NOME.preparati : NOME.conosciuti).toLowerCase(), diverso = p.limite !== p.limiteDaSolo;
    apriPagina(ctx, { indietro: torna, finito: torna, modulo: {
      titolo: `Quanti ${nome}`, si: "Salva", aiuto: `${mm.nome}: di suo ne prevede ${p.limiteDaSolo}. Se te ne danno di più un oggetto, un talento o il master, scrivilo qui.`,
      campi: [{ id: "n", tipo: "numero", etichetta: "Quanti ne puoi scegliere", min: 0, max: 99 }], valori: () => ({ n: p.limite }),
      dopo: v => conLimite(ctx.S, p.chiave, v.n === p.limiteDaSolo ? null : v.n), detto: () => "", anteprima: () => "",
      ...(diverso ? { togli: { nome: `Riporta a ${p.limiteDaSolo}`, tono: "", dopo: () => conLimite(ctx.S, p.chiave, null), detto: "" } } : {}) } });
  }

  const d = finestra({
    chiave: "incantesimi", titolo: suComputer() ? `Incantesimi di ${ctx.C.name}` : "Incantesimi", rinfresca: () => aggiorna(),
    onInput: e => { if (e.target.matches("[data-mag-cerca]")) { z.cerca = e.target.value; d.pezzo(".mag-lista", lista(m())); } },
    onClick: e => {
      const r = e.target.closest(".mag-riga"), b = e.target.closest("button") || (r && suComputer() && !String(getSelection()) ? r.querySelector(".mag-tasto") : null); if (!b) return;
      const t = b.dataset;
      if (t.magN) { const p = pezzo(m()); ctx.salva(p.scelti.some(i => i.n === t.magN) ? togli(ctx.S, p.chiave, t.magN) : metti(ctx.S, p.chiave, t.magN)); return aggiorna(); }
      if (t.magApri) {
        const su = !z.aperti.has(t.magApri); if (su) z.aperti.add(t.magApri); else z.aperti.delete(t.magApri);
        const r = b.closest(".mag-riga"); r.classList.toggle("aperta", su); b.setAttribute("aria-expanded", su); r.querySelector(".mag-testo").hidden = !su; return;
      }
      if (t.magParte) { z.parte = t.magParte; if ("tutti" in t) z.da = "tutti"; return disegna(false); }
      if (t.magClasse) { z.classe = t.magClasse; if (!m().trucchetti) z.parte = "incantesimi"; return disegna(false); }
      if (t.magDa) { z.da = t.magDa; return disegna(false); }
      z.y = corpo().scrollTop;
      if ("magScrivi" in t) return apriIncantesimo(ctx, null, { classe: z.classe, parte: { n: z.cerca.trim(), liv: z.parte === "trucchetti" ? 0 : 1 }, indietro: torna, finito: v => { Object.assign(z, { cerca: "", y: 0, parte: !v.liv && m().trucchetti ? "trucchetti" : "incantesimi" }); torna(); } });
      if (t.magModifica) return apriIncantesimo(ctx, t.magModifica, { classe: z.classe, indietro: torna, finito: torna, subito: true });
      if ("magQuanti" in t) return quanti();
      if (t.magCancella) {
        const dellApp = ELENCO.some(i => i.n === t.magCancella);          // la tua versione di uno dell'elenco: si torna a quella, senza perderlo
        if (!dellApp && !t.armed) { b.dataset.armed = "1"; b.textContent = invito("Tocca di nuovo per cancellarlo"); return; }
        ctx.salva(dellApp ? riportaIncantesimo(ctx.S, t.magCancella) : togliMio(ctx.S, t.magCancella)); disegna(false); corpo().scrollTop = z.y; return;
      }
    },
  });
  disegna(); if (prima) corpo().scrollTop = z.y;
}
