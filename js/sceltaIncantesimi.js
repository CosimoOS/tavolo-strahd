/* La finestra per scegliere trucchetti e incantesimi: dall'elenco della propria classe, da quello di tutte le altre,
   o scritti a mano. Il numero previsto dalla classe avvisa ma non blocca. Ogni tocco si salva subito sulla scheda.
   I conti stanno in regole/magieScelte.js.

   ctx: la scheda aperta { C: le regole del personaggio, S: il suo stato, X: i suoi numeri, salva(statoNuovo) } */
import { finestra } from "./passi.js";
import { invito } from "./schermo.js";
import { icona } from "./icone.js";
import { conto, metti, togli, cercaIncantesimi, mio, togliMio } from "./regole/magieScelte.js";
import { etichettaIncantesimo } from "./regole/magia.js";
import { ELENCO } from "./classi/incantesimi.js";
import { CLASSI } from "./classi/index.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t; return e.innerHTML.replace(/"/g, "&quot;"); }
const NOME = { trucchetti: "Trucchetti", preparati: "Preparati", conosciuti: "Conosciuti" };
const livello = i => i.liv ? `${i.liv}° livello` : "Trucchetto";
const TEMPI = ["Azione", "Azione bonus", "Reazione", "1 minuto", "10 minuti", "1 ora"];

export function apriIncantesimi(ctx, classe, parte) {
  /* cosa si sta guardando: la classe, trucchetti o incantesimi, il suo elenco o tutti, cosa si cerca, le righe aperte */
  const z = { classe, parte: parte || "", da: "suo", cerca: "", aperti: new Set(), modulo: null, msg: "" };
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
    if (c.inPiu) return `${c.inPiu === 1 ? "Uno" : c.inPiu} in più di quelli previsti: va bene se te ${c.inPiu === 1 ? "lo dà" : "li danno"} un oggetto, un talento o il master.`;
    if (c.mancano) return `Ne puoi scegliere ancora ${c.mancano === 1 ? "uno" : c.mancano}.${!tr && mm.regola ? ` ${esc(mm.regola)}` : ""}`;
    return tr ? "Si lanciano a volontà. Se ne impara uno nuovo solo salendo di livello." : mm.regola ? `${esc(mm.regola)} Se ne imparano di nuovi salendo di livello.` : mm.preparati ? "Si possono cambiare dopo ogni riposo lungo." : "Se ne imparano di nuovi salendo di livello: in quel momento puoi anche cambiarne uno.";
  }
  const scelti = mm => { const p = pezzo(mm);
    return p.scelti.length ? p.scelti.map(i => `<button type="button" class="mag-scelto" data-mag-n="${esc(i.n)}" aria-pressed="true" aria-label="Togli ${esc(i.n)}">${esc(i.n)}${icona("chiudi")}</button>`).join("")
      : `<span class="mag-vuoto">Ancora nessuno: ${invito("tocca")} ${icona("piu")} accanto a quelli che vuoi.</span>`; };
  /* di chi è un incantesimo che non sta nell'elenco della propria classe */
  const diChi = i => i.mio ? "scritto da te" : (i.classi || []).map(k => (CLASSI[k] || {}).nome || k).join(", ");
  function riga(i, suo, sceltiQui, conLivello) {
    const on = sceltiQui.has(i.n), aperta = z.aperti.has(i.n);
    return `<div class="mag-riga${aperta ? " aperta" : ""}"><button type="button" class="mag-apri" data-mag-apri="${esc(i.n)}" aria-expanded="${aperta}"><b>${esc(i.n)}</b>
        <small>${esc([conLivello ? livello(i) : "", etichettaIncantesimo(i), suo.has(i.n) ? "" : diChi(i)].filter(Boolean).join(" · "))}</small></button>
      <button type="button" class="mag-tasto" data-mag-n="${esc(i.n)}" aria-pressed="${on}" aria-label="${on ? "Togli" : "Aggiungi"} ${esc(i.n)}">${icona("piu", "si-piu")}${icona("fatto", "si-fatto")}</button>
      <div class="mag-testo"${aperta ? "" : " hidden"}><p>${esc(i.t || "Nessuna descrizione.")}</p>${i.mio ? `<button type="button" class="btn link" data-mag-modifica="${esc(i.n)}">Modifica</button>` : ""}</div></div>`;
  }
  function lista(mm) {
    const tr = z.parte === "trucchetti", p = pezzo(mm), giusto = i => tr ? !i.liv : i.liv > 0;
    const suoi = p.lista.filter(i => giusto(i) && (tr || i.liv <= mm.max)), suo = new Set(suoi.map(i => i.n)), fissi = new Set(mm.fissi.map(i => i.n));
    const miei = (ctx.S.incantesimiMiei || []).filter(giusto).map(i => ({ ...i, mio: true })), qui = new Set(p.scelti.map(i => i.n));
    const base = [...miei, ...(z.da === "tutti" ? ELENCO.filter(i => giusto(i) && !fissi.has(i.n)) : suoi)].filter((i, n, a) => a.findIndex(x => x.n === i.n) === n);
    const trovati = cercaIncantesimi(base, z.cerca), scrivi = `<button type="button" class="bv mag-scrivi" data-mag-scrivi>${icona("piu")}Scrivi${tr ? " un trucchetto tuo" : " un incantesimo tuo"}</button>`;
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
      <div class="mag-lista">${lista(mm)}</div></div>`, { nuovoPasso: nuovo });
  }
  /* dopo un tocco si aggiornano solo i conti e i segni: l'elenco non si muove sotto il dito */
  function aggiorna() {
    const mm = m(), qui = new Set(pezzo(mm).scelti.map(i => i.n));
    d.pezzo(".mag-parti", parti(mm)); d.pezzo(".mag-nota", nota(mm)); d.pezzo(".mag-scelti", scelti(mm));
    document.querySelectorAll("#passi .mag-tasto").forEach(b => { const on = qui.has(b.dataset.magN); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", `${on ? "Togli" : "Aggiungi"} ${b.dataset.magN}`); });
  }

  /* ---------- scriverne uno a mano ---------- */
  function modulo(v = {}, nome = "") {
    const tr = z.parte === "trucchetti";
    z.modulo = { prima: v.n || "" }; z.msg = "";
    d.mostra(`<h2 class="domanda">${v.n ? "Modifica l'incantesimo" : tr ? "Un trucchetto tuo" : "Un incantesimo tuo"}</h2>
      <p class="aiuto">Per quelli di altri manuali o inventati dal master. Resta sulla tua scheda, insieme agli altri.</p>
      <div class="mag-modulo">
        <label class="campo-m"><span class="lbl">Nome</span><input id="magNome" maxlength="60" autocomplete="off" value="${esc(v.n || nome)}"></label>
        <div class="mag-due"><label class="campo-m"><span class="lbl">Livello</span><select id="magLiv">${Array.from({ length: 10 }, (_, l) => `<option value="${l}"${l === (v.liv ?? (tr ? 0 : 1)) ? " selected" : ""}>${l ? `${l}° livello` : "Trucchetto"}</option>`).join("")}</select></label>
          <label class="campo-m"><span class="lbl">Si lancia con</span><select id="magTempo">${TEMPI.map(t => `<option${t === (v.tempo || "Azione") ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>
        <label class="campo-m"><span class="lbl">Cosa fa</span><textarea id="magTesto" rows="4" maxlength="600" placeholder="Es. una creatura entro 18 m fa un tiro salvezza su Destrezza o subisce 2d6 danni da fuoco">${esc(v.t || "")}</textarea></label>
        <label class="spunta"><input type="checkbox" id="magConc"${v.conc ? " checked" : ""}> Richiede concentrazione</label>
        <label class="spunta"><input type="checkbox" id="magRit"${v.rituale ? " checked" : ""}> Si può lanciare come rituale</label>
        <p class="pinmsg err" id="magMsg" role="alert"></p>
      </div>
      <div class="fondo">${v.n ? `<button type="button" class="btn rosso" data-mag-cancella="${esc(v.n)}">Cancella</button>` : ""}<button type="button" class="btn up" data-mag-salva>${v.n ? "Salva" : "Aggiungi alla scheda"}</button></div>`, { indietro: true });
  }
  function salvaModulo() {
    const $ = id => document.getElementById(id), n = $("magNome").value.replace(/\s+/g, " ").trim(), liv = +$("magLiv").value;
    if (!n) { $("magMsg").textContent = "Scrivi il nome."; $("magNome").focus(); return; }
    if (n !== z.modulo.prima && ELENCO.some(i => i.n.toLowerCase() === n.toLowerCase())) { $("magMsg").textContent = "Questo nome è già nell'elenco dell'app: cercalo tra tutte le classi, oppure cambia nome."; $("magNome").focus(); return; }
    let N = z.modulo.prima && z.modulo.prima !== n ? togliMio(ctx.S, z.modulo.prima) : ctx.S;
    N = mio(N, { n, liv, t: $("magTesto").value, conc: $("magConc").checked, rituale: $("magRit").checked, tempo: $("magTempo").value });
    /* si mette subito tra quelli scelti: trucchetto o incantesimo lo decide il livello scritto */
    const mm = m(), dove = !liv && mm.trucchetti ? mm.trucchetti.chiave : mm.chiave;
    N = metti(N, dove, n);
    z.parte = !liv && mm.trucchetti ? "trucchetti" : "incantesimi"; z.modulo = null; z.cerca = "";
    ctx.salva(N); disegna();
  }

  const d = finestra({
    chiave: "incantesimi", titolo: ctx.C.name,
    onIndietro: () => { z.modulo = null; disegna(); },
    modificata: () => { const n = document.getElementById("magNome"); return !!(z.modulo && n && (n.value.trim() !== z.modulo.prima || (!z.modulo.prima && document.getElementById("magTesto").value.trim()))); },
    onInput: e => { if (e.target.matches("[data-mag-cerca]")) { z.cerca = e.target.value; d.pezzo(".mag-lista", lista(m())); } },
    onClick: e => {
      const b = e.target.closest("button"); if (!b) return;
      const t = b.dataset;
      if (t.magN) { const p = pezzo(m()); ctx.salva(p.scelti.some(i => i.n === t.magN) ? togli(ctx.S, p.chiave, t.magN) : metti(ctx.S, p.chiave, t.magN)); return aggiorna(); }
      if (t.magApri) {
        const su = !z.aperti.has(t.magApri); if (su) z.aperti.add(t.magApri); else z.aperti.delete(t.magApri);
        const r = b.closest(".mag-riga"); r.classList.toggle("aperta", su); b.setAttribute("aria-expanded", su); r.querySelector(".mag-testo").hidden = !su; return;
      }
      if (t.magParte) { z.parte = t.magParte; if ("tutti" in t) z.da = "tutti"; return disegna(false); }
      if (t.magClasse) { z.classe = t.magClasse; if (!m().trucchetti) z.parte = "incantesimi"; return disegna(false); }
      if (t.magDa) { z.da = t.magDa; return disegna(false); }
      if ("magScrivi" in t) return modulo({}, z.cerca.trim());
      if (t.magModifica) return modulo((ctx.S.incantesimiMiei || []).find(i => i.n === t.magModifica));
      if ("magSalva" in t) return salvaModulo();
      if (t.magCancella) {
        if (!t.armed) { b.dataset.armed = "1"; b.textContent = invito("Tocca di nuovo per cancellarlo"); return; }
        ctx.salva(togliMio(ctx.S, t.magCancella)); z.modulo = null; return disegna();
      }
    },
  });
  disegna();
}
