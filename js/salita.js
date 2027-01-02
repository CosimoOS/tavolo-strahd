/* Il passaggio di livello: l'annuncio quando il master dà il via (la losanga d'oro con il numero), le scelte, e la carta di quando è fatto. È una
   finestra sola che cambia contenuto (sul telefono il foglio che sale dal basso). Il pulsante in fondo dice che cosa manca e ci porta; conferma solo
   quando non manca più niente. La stessa finestra completa il 1° livello di un personaggio appena creato: lì entrano solo le scelte.
   I conti stanno in regole/scelte.js (le scelte) e regole/salita.js (che cosa cambia sulla scheda).

   ctx: la scheda aperta { C, S, X, salva(N, motivo), avvisa(t) } */
import { finestra, vibra } from "./passi.js";
import { suComputer } from "./schermo.js";
import { opzioni } from "./campagna.js";
import { metti } from "./disegno/morph.js";
import { FREGIO, SCINTILLE, esc, figura, ico, lista, losanga, medaglio, riga, sten } from "./disegno/pezzi.js";
import { apriPrivilegio } from "./cose/privilegio.js";
import { vociStemma } from "./stemmi.js";
import { isola } from "./cose/pagina.js";
import { asiHtml, asiScritto, asiTocco, talentoInVista } from "./aumento.js";
import { giaTutte, portaHtml, sceltaHtml } from "./scelteFinestra.js";
import { inUnaRiga } from "./classi/inUnaRiga.js";
import { maiuscola } from "./regole/testo.js";
import { nudo } from "./regole/origine.js";
import { SK, prof, sg } from "./regole/base.js";
import { breve } from "./regole/azioni.js";
import { stiliPer } from "./regole/stili.js";
import { talento } from "./regole/talenti.js";
import { aElenco, attive, invitoScelte, opzioniDi, quanteDi, raccogli, ripulisci, tocca } from "./regole/scelte.js";
import { prontoAsi, riconosciAsi, statoAsi, voceAsi } from "./regole/aumenti.js";
import { comeNovita } from "./regole/percorso.js";
import { daScegliere, fraseMancanti, invitoMagie } from "./regole/magieScelte.js";
import { figuraClasse, figuraDi } from "./regole/qualeFigura.js";
import { slotDi } from "./regole/tabelle.js";
import { aZero, annuncio, cheArriva, comeSiUsa, completaPrimo, conTesto, numeriCambiati, pfDelLivello, sali } from "./regole/salita.js";

const colore = ctx => vociStemma(ctx.C.stemma).colore;
const fondo = (h, cl = "") => `<div class="fondo${cl}">${h}</div>`, tasto = (att, nome, cl = "") => `<button type="button" class="btn${cl}" ${att}>${nome}</button>`;
/* un numero che cambia: quello di prima, spento, e quello nuovo. Uno che nasce adesso (uno slot che non c'era) parte da zero */
const daA = v => { const [a, b] = String(v).split(" → "); return b == null ? `<span class="n">${esc(a)}</span>` : `<span class="n da-a"><span><span class="sr">da </span>${esc(a)}</span>${ico("destra")}<b><span class="sr">a </span>${esc(b)}</b></span>`; };
const numeri = v => v.length ? `<div class="d-voci"><ul>${v.map(([n, x]) => `<li><span>${esc(n)}</span>${daA(x)}</li>`).join("")}</ul></div>` : "";
/* i privilegi, con il medaglione che avranno sulla scheda, quanto costano e che cosa fanno. accende: partono spenti e si accendono uno alla volta (css/fogli.css);
   posto: dove stanno sulla scheda, e toccandoli si aprono */
const poteri = (ctx, v, gruppo, accende = false) => v.length ? lista(v.map(({ nome, testo, costo, posto }) => riga({ cl: "mossa lunga", apre: posto && `data-liv-v="${posto}"`, prima: medaglio(figuraDi(nome, gruppo), colore(ctx), accende ? { usi: 1 } : { piatto: true }), n: esc(nome),
  s: `${costo ? `<i>${esc(costo)}</i>` : ""}${esc(testo)}` }))) : "";
/* in cima: di chi si parla e a che livello arriva, e sotto la domanda o il risultato */
const testa = (ctx, voci, titolo) => `<header class="lv-testa"><p>${[ctx.C.name, ...voci].map(v => `<span>${esc(v)}</span>`).join("")}</p><h2>${esc(titolo)}</h2></header>`;

/** Il master ha dato il via: la finestra si apre da sola, una volta; poi resta la riga sulla scheda. sale(): si comincia. */
export function annunciaLivello(ctx, sale) {
  const n = ctx.S.level + 1;
  const d = finestra({ chiave: "sali", titolo: ctx.C.name, onClick: e => { if (e.target.closest("[data-sali-poi]")) d.via(); else if (e.target.closest("[data-sali-ora]")) sale(); } });
  d.mostra(isola(ctx, `<div class="festa">${SCINTILLE}${losanga(n, { cl: "cala" })}<h2>${esc(ctx.C.name)} sale al livello ${n}</h2><p>Il master ti ha dato il via. Se preferisci farlo più tardi, lo ritrovi sulla scheda.</p></div>`)
    + fondo(tasto("data-sali-poi", "Più tardi") + tasto("data-sali-ora data-invio", `Sali al livello ${n}`, " up")));
  vibra([80, 60, 160]);
}

/** Che cosa arriva e che cosa si sceglie. primo: il 1° livello da completare · ancora(): c'è già il via per un altro livello ·
    allaMagia(classe, parte): apre l'elenco degli incantesimi, se con il livello ne resta da scegliere. */
export function apriLivello(ctx, { primo = false, ancora = () => false, allaMagia }) {
  let pick = {}, toccato = false;
  const da = ctx.S.level;
  /* la scheda da cui si parte: quella vera, o quella a livello zero per il 1° livello da completare */
  const base = () => primo ? aZero(ctx.S) : ctx.S;
  /* la sottoclasse che si sta scegliendo qui (una di quelle scritte): così si vede subito che cosa porta */
  const sottoInCorso = () => { const v = pick.scelte.sottoclasse; return v && v !== "altra" ? v : undefined; };
  /* che cosa porta il livello in più nella classe scelta (per chi ha una sola classe, sempre quella) */
  const passo = () => ctx.C.passo(base(), pick.classe, sottoInCorso());
  /* chi sceglie: tutte le abilità, quelle in cui ha competenza, quelle già con la maestria e quelle prese in questa stessa finestra */
  const chiSceglie = (scelte = pick.scelte) => ({ abilita: SK.map(s => s[0]), competenti: ctx.X.skills.filter(x => x.p).map(x => x.n), maestrie: ctx.C.maestrie(ctx.S),
    appena: Object.keys(scelte).filter(id => /^abilita/.test(id)).flatMap(id => scelte[id] || []) });
  /* «Nuova classe…» toccata, e la classe ancora da dire: finché non si sa quale, non c'è niente da raccontare né da chiedere */
  const senzaClasse = () => !!pick.nuova && !pick.classe;
  /* le scelte ancora vuote per la classe che sale. L'aumento già scelto resta: vale per qualunque classe.
     Uno stile aggiunto a mano prima del livello che lo dà si trova già scelto */
  function daCapo(classe, nuova = false) {
    pick = { asi: pick.asi, nuova, classe, style: null, scelte: {}, testi: {}, msg: {}, togli: "", metti: "" };
    if (senzaClasse()) return;
    const st = passo(); pick.asi = st.asi ? pick.asi || statoAsi() : null; pick.style = (st.stile && st.stilePronto) || null;
  }
  /* le scelte che mancano, nell'ordine in cui si leggono: la prima è quella a cui porta il pulsante */
  function mancano() {
    if (senzaClasse()) return [{ id: suComputer() ? "classe-nuova" : "classe", titolo: "La classe nuova", breve: "la classe" }];
    const st = passo();
    return [st.asi && !prontoAsi(pick.asi) && { id: "asi", titolo: "Aumento dei punteggi o talento", breve: "aumento o talento" }, st.stile && !pick.style && { id: "stile", titolo: "Stile di combattimento", breve: "stile" },
      ...raccogli(st.scelte, pick, chiSceglie()).mancano, pick.togli && !pick.metti && { id: "stile-nuovo", titolo: "Stile nuovo" }].filter(Boolean);
  }

  /* ---------- il disegno ---------- */
  /* prima si sceglie quale classe sale: una delle proprie, oppure una nuova (multiclasse). Si possono prendere tutte: di quelle che il manuale
     non darebbe si legge che cosa servirebbe, come per i talenti. Sul computer sono tutte in vista, con una riga che le presenta */
  const classiNuove = () => primo ? [] : ctx.C.classiNuove(ctx.S);
  function qualeClasse(nuove) {
    if (primo || !(ctx.C.multiclasse || nuove.length)) return "";
    const c = nuove.find(x => x.id === pick.classe), largo = suComputer(), sue = ctx.C.classiPerLivello(ctx.S), su = x => !pick.nuova && pick.classe === x.id;
    const vessilli = sue.map(x => sten({ el: "button", cl: "vessillo", tinta: ctx.C.stemma, quanto: su(x) ? 1 : 0, att: `data-classe="${esc(x.id)}" aria-pressed="${su(x)}"`,
      dentro: `${figura(figuraClasse(x.id))}<b>${esc(x.nome)} ${x.livello}${ico("destra")}<span class="sr">sale al</span>${x.livello + 1}</b><small>${su(x) ? "Selezionato" : "Scegli"}</small>` })).join("");
    return `<div class="choice quale-classe" data-mk="sc-classe">${isola(ctx, `<div class="vessilli" style="--n:${sue.length > 3 ? 2 : sue.length}" role="group" aria-label="Quale classe sale?">${vessilli}</div>${nuove.length ? `<button type="button" class="b" data-classe="+" aria-pressed="${!!pick.nuova}">${ico("piu")}Nuova classe</button>` : ""}`)}
      ${!pick.nuova ? "" : `${largo ? "" : `<select id="clNuova" class="sel-talento" data-mk="cl-${esc(pick.classe)}" aria-label="Classe nuova"><option value="">Scegli la classe…</option>${nuove.map(x =>
        `<option value="${x.id}"${x.ok ? "" : " disabled"}${x === c ? " selected" : ""}>${esc(x.nome)}${x.inArrivo ? " (in arrivo)" : x.manca ? ` (servirebbe ${esc(x.manca)})` : ""}</option>`).join("")}</select>`}
      <div class="hint">${largo || !c ? "Parti dal 1° livello di una seconda classe. Il manuale chiede almeno 13 in certe caratteristiche: dove ti manca qualcosa c'è scritto, e decide il master."
        : c.manca ? `Il manuale chiederebbe ${esc(c.manca)}: se il master è d'accordo, puoi prenderla lo stesso.` : `${esc(c.testo)} Parti dal suo 1° livello.`}</div>`}</div>`;
  }
  /* che cosa arriva da solo: i numeri e i privilegi. Ciò che porta la sottoclasse scelta qui si legge sotto il suo nome, e l'aumento dei punteggi o
     lo stile da cambiare sono già le domande più in basso: non si dicono due volte */
  const giaChiesto = (nome, st) => (st.asi && /^Aumento dei punteggi/.test(nome)) || (/^Versatilità marziale/.test(nome) && st.scelte.some(c => c.tipo === "cambio-stile"));
  /* → [i numeri, i privilegi]: in mezzo si dice che cosa manca, che così si vede subito */
  function arriva(st) {
    const { C, S, X } = ctx, senza = st.scelte.some(c => c.tipo === "sottoclasse") ? C.passo(base(), pick.classe) : st;
    if (primo) { const pf = Math.max(0, st.pfExtra - senza.pfExtra); return [numeri(pf ? [["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pf}`]] : []), ""]; }
    const L = S.level + 1, P2 = prof(L), dopo = C.livelliDopo(S, st.id), dadi = dopo ? [C.dadiVita(S), C.dadiVita({ ...S, livelli: dopo })] : [`${S.level}d${st.dado}`, `${L}d${st.dado}`];
    return [numeri([["Punti ferita massimi", `${S.maxhp} → ${S.maxhp + pfDelLivello(S, st)}`], ["Dadi vita", `${dadi[0]} → ${dadi[1]}`], ...(P2 !== X.P ? [["Bonus di competenza", `${sg(X.P)} → ${sg(P2)}`]] : [])]),
      poteri(ctx, st.novita.slice(0, senza.novita.length).filter(([nome]) => !giaChiesto(nome, st)).map(([nome, testo]) => ({ nome, testo: suComputer() ? testo.replace("qui sotto", "qui accanto") : testo })), st.id)];   // lì le scelte sono a destra
  }
  /* che cosa darà il livello dopo questo, nella stessa classe: la scheda sale per finta, con la sottoclasse che si sta scegliendo */
  function poi(st) {
    const { C, S } = ctx; if (S.level + (primo ? 0 : 1) >= 20) return "";
    const sotto = sottoInCorso(), dopo = primo ? { ...S, sottoclassi: { ...(S.sottoclassi || {}), ...(sotto ? { [st.id]: sotto } : {}) } } : sali(S, st, { sottoclasse: sotto }, C.livelliDopo(S, st.id)).stato;
    const v = annuncio(C.passo(dopo, st.id)); return v ? `<p class="poco"><b>${esc(v[0])}</b> ${esc(v[1])}</p>` : "";
  }
  /* le scelte: lo stesso disegno della finestra che le corregge (scelteFinestra.js) */
  function scelte(st) {
    const { C, S, X } = ctx, { tasha } = opzioni(), chi = chiSceglie(), stili = v => v.map(x => ({ id: x.nome, nome: x.nome, testo: x.testo }));
    let h = "";
    if (st.asi) h += `<div class="choice" data-mk="sc-asi"><div class="lbl">Aumento dei punteggi o talento</div>${asiHtml(pick.asi, { S, X, magia: C.magiaDa(S.level + 1), armature: C.armature || [], etichette: C.tags, tasha })}</div>`;
    /* lo stile di combattimento: una riga per stile, con quello che fa. Quello già aggiunto a mano sta tra gli altri, scelto */
    if (st.stile) h += sceltaHtml({ id: "stile", titolo: S.styles.some(x => x !== st.stilePronto) ? "Stile di combattimento aggiuntivo" : "Stile di combattimento" }, { opzioni: stili(stiliPer(st.id, S.styles.filter(x => x !== st.stilePronto), tasha)), valore: pick.style });
    attive(st.scelte, pick.scelte).forEach(c => {
      if (c.tipo === "cambio-stile") h += sceltaHtml({ id: "stile-via", titolo: c.titolo }, { opzioni: [{ id: "", nome: "Non cambiare" }, ...S.styles.map(x => ({ id: x, nome: `Cambia ${x}` }))], valore: pick.togli || "" })
        + (pick.togli ? sceltaHtml({ id: "stile-nuovo", titolo: `Al posto di ${pick.togli}` }, { opzioni: stili(stiliPer(st.id, S.styles, tasha)), valore: pick.metti || null }) : "");
      else h += sceltaHtml(c, { opzioni: opzioniDi(c, chi), valore: pick.scelte[c.id], testo: pick.testi[c.id] || "", msg: pick.msg[c.id] || "", sotto: v => c.tipo === "sottoclasse" ? portaHtml(C, S, st.id, v, st.livello) : "" });
    });
    return h + (tasha === false && st.asi ? `<p class="hint">Le opzioni del Calderone di Tasha sono spente: le accende il master.</p>` : "");
  }
  /* che cosa manca, detto in alto, e il pulsante che ci porta. Scrivendo a mano si rifanno solo questi due */
  const manca = i => i ? `<b>Per continuare</b><p>${esc(i.frase)}</p>` : "";
  const comandi = i => tasto("data-lv-no", "Annulla") + (i ? tasto("data-lv-vai", esc(i.tasto), " up") : tasto("data-lv-ok", "Conferma", " up"));
  function pagina() {
    const nuove = classiNuove(), st = senzaClasse() ? null : passo(), quale = qualeClasse(nuove), livello = primo ? "1° livello" : `Livello ${ctx.S.level + 1}`, invito = invitoScelte(mancano());
    const su = isola(ctx, testa(ctx, quale ? [livello] : [], quale ? "Quale classe sale?" : livello) + (primo ? `<p class="sotto">Mancano solo le scelte: conferma, e la scheda è pronta.</p>` : ""));
    const [cosa, privilegi] = st ? arriva(st) : ["", ""], dopo = st ? poi(st) : "", carte = pick.nuova && suComputer() ? sceltaHtml({ id: "classe-nuova", titolo: "Classe nuova" }, { valore: pick.classe || null, opzioni: nuove.filter(x => x.ok).map(x => ({ id: x.id, nome: x.nome, testo: x.testo, nota: x.manca ? `Servirebbe ${x.manca}` : "" })) }) : "";
    const chiede = carte + (st ? scelte(st) : "");
    return `<div class="sali${chiede ? " chiede" : ""}"><div class="sali-sin" data-scorre="sin">${su}${quale}<div class="sali-arriva">${cosa ? isola(ctx, FREGIO + cosa) : ""}</div><div class="sali-manca" role="status">${manca(invito)}</div><div class="sali-arriva">${privilegi ? isola(ctx, privilegi) : ""}</div><div class="sali-poi">${dopo ? isola(ctx, dopo) : ""}</div></div><div class="sali-scelte" data-scorre="scelte">${chiede}</div></div>`
      + fondo(comandi(invito));
  }
  /* alla prima scelta che manca: ci si arriva scorrendo, e chi usa la voce o la tastiera riparte da lì */
  function vai() {
    const c = mancano()[0], e = c && document.querySelector(`#passi [data-mk="sc-${CSS.escape(c.id)}"]`); if (!e) return;
    e.tabIndex = -1; e.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); e.focus({ preventScroll: true });
  }
  const disegna = b => ferma(b, () => metti(document.querySelector("#passi .passo"), pagina()));

  /* ---------- i tocchi ---------- */
  function tocco(b) {
    if (b.dataset.classe) { const nuova = b.dataset.classe === "+"; daCapo(nuova ? "" : b.dataset.classe, nuova); }
    else if (pick.asi && asiTocco(pick.asi, b)) { /* cambiato l'aumento o il talento */ }
    else if (b.dataset.sc === "stile") pick.style = b.dataset.v;
    else if (b.dataset.sc === "stile-via") Object.assign(pick, { togli: b.dataset.v, metti: "" });
    else if (b.dataset.sc === "stile-nuovo") pick.metti = b.dataset.v;
    else if (b.dataset.sc === "classe-nuova") daCapo(b.dataset.v, true);
    else if (b.dataset.sc) {
      const c = attive(passo().scelte, pick.scelte).find(x => x.id === b.dataset.sc); if (!c) return;
      const o = opzioniDi(c, chiSceglie()), prima = pick.scelte[c.id], dopo = tocca(c, prima, b.dataset.v, o);
      pick.msg = dopo === prima && aElenco(c) ? { [c.id]: giaTutte(quanteDi(c, o)) } : {};   // già scelte tutte: lo si dice, invece di non fare niente
      const fatte = { ...pick.scelte, [c.id]: dopo }; pick.scelte = ripulisci(passo().scelte, fatte, chiSceglie(fatte));   // cambiata un'abilità, la maestria su quella se ne va
    }
    else return;
    toccato = true; disegna(b); if (b.dataset.tal) talentoInVista(document.querySelector("#passi .sali-scelte"));
  }
  function conferma() {
    if (pick.asi) pick.asi = riconosciAsi(pick.asi);   // scritto a mano il nome di un talento dell'elenco: diventa quello, e può chiedere altro
    if (mancano().length) return disegna();
    const { C, S } = ctx, st = passo(), r = raccogli(st.scelte, pick, chiSceglie()), era = { ...foto(ctx), stile: primo ? null : st.stilePronto };
    const scelto = { stile: pick.style || null, cambio: { togli: pick.togli, metti: pick.metti }, voci: r.voci, sottoclasse: r.sottoclasse, ...(st.asi && !primo ? { asi: voceAsi(pick.asi) } : {}) };
    const { stato } = primo ? completaPrimo(S, st, scelto, C.passo(aZero(S), pick.classe).pfExtra) : sali(S, st, scelto, C.livelliDopo(S, st.id));
    toccato = false; ctx.salva(stato, primo ? "prima di completare il 1° livello" : "prima di salire di livello");
    livelloFatto(ctx, { era, st, cambio: scelto.cambio, primo, allaMagia, ancora: ancora() ? () => apriLivello(ctx, { ancora, allaMagia }) : null });
  }
  const d = finestra({
    chiave: "sali", titolo: ctx.C.name, modificata: () => toccato,
    /* la scheda cambia da un'altra parte mentre si sceglie: i numeri si rifanno; se è cambiato il livello, queste scelte non valgono più */
    rinfresca: () => { if (ctx.S.level === da && (!primo || ctx.S.daCompletare)) return disegna(); d.chiudi(); ctx.avvisa("Intanto il livello è cambiato: riapri la finestra", 5000); },
    onCambio: e => { if (e.target.id === "clNuova") { daCapo(e.target.value, true); toccato = true; disegna(); } },
    /* ciò che si scrive a mano (il nome di una sottoclasse, un incantesimo): senza ridisegnare */
    onInput: e => {
      if (!(pick.asi && asiScritto(pick.asi, e.target))) { const id = e.target.dataset.scTesto; if (!id) return; pick.testi = { ...pick.testi, [id]: e.target.value }; }
      toccato = true; const i = invitoScelte(mancano()); metti(document.querySelector("#passi .sali-manca"), manca(i)); metti(document.querySelector("#passi .passo > .fondo"), comandi(i));
    },
    onClick: e => { const b = e.target.closest("button"); if (!b || b.disabled) return; if ("lvNo" in b.dataset) return d.via(); if ("lvVai" in b.dataset) return vai(); if ("lvOk" in b.dataset) return conferma(); tocco(b); },
  });
  daCapo(primo ? ctx.C.classeId : ctx.C.classiPerLivello(ctx.S)[0].id);
  d.mostra(pagina());
}
/* ridisegnando, ciò che si è toccato resta dov'è sotto il dito, anche se sopra è comparso o sparito qualcosa; e tiene il fuoco */
function ferma(b, fai) {
  const segno = b && JSON.stringify(b.dataset), y = b && b.getBoundingClientRect().top, fuoco = !!b && document.activeElement === b;
  fai();
  const ora = b && [...document.querySelectorAll("#passi .passi-corpo button")].find(x => JSON.stringify(x.dataset) === segno); if (!ora) return;
  if (fuoco && document.activeElement !== ora) ora.focus({ preventScroll: true });
  const di = ora.getBoundingClientRect().top - y; if (!di) return;
  for (let n = ora.parentElement; n && n.id !== "passi"; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { n.scrollTop += di; return; }
}

/* i numeri di un momento, per confrontare prima e dopo */
const foto = ({ C, S, X }) => ({ maxhp: S.maxhp, P: X.P, ca: X.ca, perAzione: X.perAzione, ini: X.ini, vel: X.vel, scores: { ...S.scores }, slot: slotDi(C, S, X), talenti: (S.asi || []).length,
  risorse: C.contate ? C.contate(X.L, X, S).filter(r => r.k !== "dv") : [] });
/* il livello è fatto: prima i poteri nuovi, poi i numeri cambiati e, se resta da scegliere qualcosa, il pulsante per farlo */
function livelloFatto(ctx, { era, st, cambio, primo, allaMagia, ancora }) {
  const { C, S, X } = ctx, talenti = (S.asi || []).slice(era.talenti).filter(a => a.feat).map(a => talento(a.feat) || { nome: a.feat, testo: a.testo || "" });
  const nomi = cheArriva(st, { cambio, gia: era.stile, talenti: talenti.map(t => t.nome),
    scelte: C.percorso(S).filter(r => r.classe === st.id && r.livello === st.livello && r.valore != null && r.valore !== r.def.predefinita).map(comeNovita) });
  /* la sottoclasse presa adesso fa da titolo: nell'elenco resta ciò che porta, e viene prima. Il costo si legge nel testo della scheda, che è il più preciso */
  const sotto = C.percorso(S).find(r => r.classe === st.id && r.livello === st.livello && r.def.tipo === "sottoclasse" && r.valore), titolo = sotto ? sotto.etichetta : primo ? `${C.name} è pronto` : `Livello ${S.level}`;
  const suoi = sotto ? C.cosaPorta(S, st.id, sotto.valore, st.livello).filter(v => v.ora).map(v => nudo(v.nome)) : [], porta = v => suoi.includes(nudo(v.nome));
  const gruppi = C.gruppiPrivilegi(X.L, X, S), posti = new Map(gruppi.flatMap((g, i) => g.voci.map((v, j) => [nudo(v[0]), { posto: `${i}.${j}`, testo: v[1] }])));
  const nuovi = conTesto(nomi.filter(n => n !== titolo), st.novita, talenti.map(t => [t.nome, t.testo]), gruppi.flatMap(g => g.voci)).map(({ nome, testo }) => {
    const p = posti.get(nudo(nome)) || {}, t = p.testo || testo, u = comeSiUsa(t), frase = u.fa.split(/\.(?:\s|$)/)[0];
    return { nome, posto: p.posto, costo: u.costo, testo: maiuscola(inUnaRiga(nome, t) || (frase.length > 170 ? breve(u.fa) : frase)) };
  }).sort((a, b) => porta(b) - porta(a));
  const magie = C.magie ? daScegliere(C.magie(S.level, X, S)) : [], frase = fraseMancanti(magie), restano = magie.reduce((n, v) => n + v.mancano, 0);
  const d = finestra({ chiave: "sali", titolo: C.name, onClick: e => {
    const v = e.target.closest("[data-liv-v]"); if (v) return apriPrivilegio(ctx, v.dataset.livV, { indietro: () => livelloFatto(ctx, { era, st, cambio, primo, allaMagia, ancora }) });
    if (e.target.closest("[data-liv-magia]")) { d.chiudi(); allaMagia(magie[0].classe, magie[0].parte); }
    else if (e.target.closest("[data-liv-ancora]")) ancora();
    else if (e.target.closest("[data-liv-ok]")) d.via();
  } });
  const cambiati = numeri(numeriCambiati(era, foto(ctx))), voci = primo ? [] : [...(sotto ? [`Livello ${S.level}`] : []), ...(C.multiclasse || sotto ? [`${st.nome} ${st.livello}`] : [])];
  d.mostra(isola(ctx, `${testa(ctx, voci, titolo)}<div class="lv-cose">${nuovi.length ? FREGIO + poteri(ctx, nuovi, st.id, true) : ""}${cambiati ? FREGIO + cambiati : ""}${frase ? `<p class="lv-resta">${restano === 1 ? "Ti resta" : "Ti restano"} ${esc(frase)} da scegliere.</p>` : ""}</div>`)
    + fondo((frase ? tasto("data-liv-magia data-invio", esc(invitoMagie(magie)), " up") : "") + (ancora ? tasto("data-liv-ancora", `Sali al livello ${S.level + 1}`, frase ? "" : " up") : "") + tasto("data-liv-ok", frase && !ancora ? "Più tardi" : "Vai alla scheda", frase || ancora ? "" : " up"), " colonna"));
  vibra([60, 50, 140]);
}
