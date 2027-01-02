/* Un oggetto dello zaino: che cos'è, che cosa gli manca per contare, che cosa dà. Si corregge tutto: la descrizione, i bonus, gli
   incantesimi che fa lanciare, le cariche. Quello che si scrive vale solo su quella scheda (S.oggetti) e si può riportare com'era.
   Una pozione si beve da qui, una pergamena si legge. I conti stanno in regole/oggetti.js, regole/oggettoMio.js e regole/zaino.js.

   Le stesse pagine servono al catalogo del master (js/oggettiCampagna.js): lì ctx.catalogo è vero, la scheda è finta e non si indossa niente. */
import { icona } from "../icone.js";
import { caselleDadi, tastierino } from "../passi.js";
import { invito } from "../schermo.js";
import { ELENCO } from "../classi/incantesimi.js";
import { chiave } from "../regole/armature.js";
import { NOMI_ARMI, armaDellInventario, attacchiDellInventario, danniDetti } from "../regole/attacchi.js";
import { sg } from "../regole/base.js";
import { livelloDi } from "../regole/magia.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { descrivi } from "../regole/modifiche.js";
import { CATEGORIE, RARITA, aCariche, armiDi, bevi, beviECura, daScrivere, definizione, difesaDi, formula, incantesimiDellOggetto, quantoCosta, radici, sottoOggetto, sintoniaDi, tornaUsi } from "../regole/oggetti.js";
import { comEra, conPezzo, eQuesto, incDefinito, nuovoOggetto, scriviOggetto, valoriDi, valoriInc, valoriOggetto } from "../regole/oggettoMio.js";
import { conMassimo } from "../regole/pf.js";
import { aiPunti } from "../regole/testo.js";
import { cambiaQuanti, difesaInBreve, righeZaino, rinominaOggetto, ritrova, togliDalloZaino } from "../regole/zaino.js";
import { apriOggetti } from "../sceltaOggetti.js";
import { apriArma } from "./attacco.js";
import { apriEffetto, campiCosa, rigaEffetto, senzaEffetto } from "./effetto.js";
import { mettiIn, nuovaSezione, sezioneDi } from "../regole/sezioni.js";
import { doveSta } from "./stato.js";
import { FIGURE_OGGETTI, figuraIncantesimo, figuraOggetto, sagoma } from "../regole/qualeFigura.js";
import { apriPagina, esc, parte, testa, testaCon, testo } from "./pagina.js";
import { cambiaQui, caricheHtml, frase, impugna, indossa, interruttorePronta, interruttori, parla, sintonia, spese } from "./usare.js";

const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
/* una riga che si tocca: il nome, in piccolo che cosa vuol dire, a destra dove porta */
const riga = (dati, nome, sotto, segno = icona("destra", "freccia")) => `<button type="button" class="riga riga-scelta" ${dati}><span class="riga-t"><b>${esc(nome)}</b>${sotto ? `<small>${esc(aiPunti(sotto))}</small>` : ""}</span>${segno}</button>`;
/* dove sta adesso l'oggetto che era al posto i: con la pagina aperta lo zaino può cambiare. −1 se non c'è più */
const segui = (ctx, i) => { let t = ctx.S.inv[i]; return () => { i = ritrova(ctx.S.inv, i, t); if (i >= 0) t = ctx.S.inv[i]; return i; }; };
const NON_CE = "Questo oggetto non è più nell'inventario.";

/* ---------- il modulo ---------- */
const veste = v => v.tipo === "armatura" || v.tipo === "scudo", conta = v => v.max > 0;
const CAMPI = [
  { id: "nome", tipo: "testo", etichetta: "Nome", max: 80, segnaposto: "Es. Corno del custode" },
  { id: "tipo", tipo: "scelta", etichetta: "Tipo", opzioni: Object.entries(CATEGORIE) },
  { id: "fig", tipo: "figura", etichetta: "Simbolo", opzioni: FIGURE_OGGETTI, ora: v => figuraOggetto(v.nome, { tipo: v.tipo, arma: { da: v.da }, fig: v.fig }) },
  { id: "raro", tipo: "scelta", etichetta: "Rarità", opzioni: [["", "Non è magico"], ...RARITA.map(r => [r, maiuscola(r)])] },
  { id: "t", tipo: "area", etichetta: "Descrizione", righe: 5, max: 2000, segnaposto: "Com'è fatto, che cosa fa, da dove viene…" },
  { id: "base", tipo: "numero", etichetta: v => v.tipo === "scudo" ? "Quanto dà alla CA" : "CA di base", mezza: true, min: 0, max: 30, se: veste },
  { id: "bonus", tipo: "numero", etichetta: "Bonus magico", mezza: true, segno: true, min: 0, max: 10, se: veste },
  { id: "des", tipo: "scelta", etichetta: "La Destrezza", opzioni: [["si", "Si somma tutta"], ["max2", "Si somma, fino a +2"], ["no", "Non conta"]], se: v => v.tipo === "armatura" },
  { id: "da", tipo: "scelta", etichetta: "Si usa come", opzioni: [["", "Un'arma tutta sua"], ...NOMI_ARMI.map(n => [n, n])], se: v => v.tipo === "arma" },
  { id: "magic", tipo: "numero", etichetta: "Bonus magico", segno: true, min: 0, max: 10, se: v => v.tipo === "arma" },
  { id: "titConta", tipo: "titolo", etichetta: "Quando conta" },
  { id: "sint", tipo: "si", etichetta: "Richiede sintonia" },
  { id: "chi", tipo: "testo", etichetta: "Chi può metterlo in sintonia", max: 80, segnaposto: "Chiunque", se: v => v.sint },
  { id: "su", tipo: "si", etichetta: "Conta solo se lo indossi", aiuto: "Come un mantello o degli stivali: finché è riposto non fa niente.", se: v => !veste(v) },
  { id: "titUsi", tipo: "titolo", etichetta: "Quante volte si usa" },
  { id: "max", tipo: "numero", etichetta: "Cariche o usi", mezza: true, min: 0, max: 200, aiuto: v => conta(v) ? "" : "Zero: non si contano." },
  { id: "riposo", tipo: "scelta", etichetta: "Quando tornano", mezza: true, opzioni: [["lungo", "All'alba"], ["breve", "Riposo breve"], ["", "Mai"]], se: conta, aiuto: v => v.riposo === "" ? "Finiti quelli, l'oggetto è consumato." : "" },
  { id: "torna", tipo: "testo", etichetta: "Quante ne tornano", max: 12, segnaposto: "Tutte", aiuto: "Un tiro o un numero: 1d6+1, oppure 2. Se tornano tutte lascialo vuoto.", se: v => conta(v) && v.riposo === "lungo" },
];
/* nel catalogo del master ci sono due cose in più: come altro lo si chiama, e quello che non deve sapere nessuno */
const CAMPI_MASTER = [{ ...CAMPI[0], etichetta: "Nome vero" }, ...CAMPI.slice(1, 5), { id: "altri", tipo: "testo", etichetta: "Altri nomi", max: 400, segnaposto: "Es. corno di bronzo, il corno verde", aiuto: "Separati da una virgola. Chi ne ha uno nell'inventario ha questo oggetto." }, ...CAMPI.slice(5),
  { id: "titNota", tipo: "titolo", etichetta: "Lo sai solo tu" }, { id: "nota", tipo: "area", etichetta: "Nota", righe: 3, max: 1200, segnaposto: "Dove si trova, chi lo cerca, che cosa succede se…", aiuto: "I giocatori non la leggono mai, nemmeno dopo che conoscono l'oggetto." }];
const QUANTI = { id: "quanti", tipo: "numero", etichetta: "Quanti", min: 1, max: 999 };
/* scelto che è uno scudo o un'armatura, i numeri partono da quelli giusti */
const cambia = (v, k) => { if (k === "tipo" && veste(v)) { v.base = v.tipo === "scudo" ? 2 : 11; v.des = v.tipo === "scudo" ? "no" : "si"; } };
const manca = v => !v.nome.trim() ? "Scrivi come si chiama." : conta(v) && v.riposo === "lungo" && v.torna.trim() && !formula(v.torna) ? "«Quante ne tornano» si scrive così: 1d6+1, oppure 2." : "";
/** Il modulo di un oggetto: sulla scheda, o nel catalogo del master. k: la chiave dell'oggetto che si corregge. */
export function moduloOggetto(ctx, k = null) {
  if (!ctx.catalogo) return { campi: CAMPI, cambia, manca };
  const doppio = v => { const x = chiave(v.nome); return x !== k && (ctx.S.oggetti || {})[x] ? "Nel catalogo c'è già un oggetto con questo nome." : ""; };
  return { campi: CAMPI_MASTER, cambia, manca: v => manca(v) || doppio(v), anteprima: () => "" };
}

/** Il modulo di un oggetto nuovo. nome: già scritto (cercandolo). da: quello da cui si parte. */
export function moduloNuovo(ctx, { nome = "", da = null } = {}) {
  const d = da && daScrivere({ oggetti: { [chiave(da.n)]: da } }, da.n);
  return { ...moduloOggetto(ctx), valori: () => ({ ...valoriDi(d, maiuscola(nome)), altri: "", quanti: 1 }), dopo: v => { const r = nuovoOggetto(ctx.S, v, v.quanti, d); return r && conMassimo(ctx.S, r.S); } };
}
/** Un oggetto nuovo, scritto a mano: entra nello zaino con la sua descrizione. */
export function apriOggettoNuovo(ctx, { nome = "", da = null, indietro = null, finito = null } = {}) {
  const m = moduloNuovo(ctx, { nome, da });
  return apriPagina(ctx, { indietro, finito, modulo: { ...m,
    titolo: "Un oggetto", si: "Aggiungi", aiuto: ctx.catalogo ? "Lo vedi solo tu, finché non lo fai conoscere al gruppo." : "Scrivi quello che sai: il resto lo aggiungi quando lo scopri.",
    campi: ctx.catalogo ? m.campi : [...CAMPI.slice(0, 5), QUANTI, ...CAMPI.slice(5)], detto: v => `Nell'inventario: ${v.nome.trim()}` } });
}

/* ---------- la pagina ---------- */
/* «+ Aggiungi» accanto al titolo di una parte, come nelle sezioni della scheda */
const parteCon = (titolo, dentro) => `<section class="cosa-parte"><h3>${esc(titolo)}<button type="button" class="piu-sez" data-o-piu>${icona("piu")}Aggiungi</button></h3>${dentro}</section>`;
const quandoVale = e => e.se === "senza armatura" ? "Se non indossi un'armatura" : e.tetto ? `Al massimo fino a ${e.tetto}` : "";
const sottoInc = i => [livelloDi(i), quantoCosta(i), i.cd != null && `CD ${i.cd}`, i.colpire != null && `${sg(i.colpire)} per colpire`, i.nota].filter(Boolean).join(" · ");
/** Quante cariche ha e quando tornano, detto per esteso (nel catalogo non se ne spendono). */
export const tornano = (d, max) => `${max === 1 ? "Una volta" : `${max} ${aCariche(d) ? "cariche" : "usi"}`}. ${tornaUsi({ ...d.usi, max }, aCariche(d))}.`;
/* quante se ne hanno: si contano le cose comuni e quelle che si consumano, non una spada unica */
const siConta = (r, d) => r.n > 1 || !d || !!d.bevi || ["pozione", "pergamena", "munizioni"].includes(d.tipo) || (!d.raro && !d.sint && !["arma", "armatura", "scudo"].includes(d.tipo));
/* che cosa ci si fa, se è una cosa che si consuma: [il comando, che cosa si dice dopo] */
const consuma = d => !d ? null : d.tipo === "pergamena" ? ["Leggi", "Hai letto"] : !d.bevi && d.tipo !== "pozione" ? null : /^(olio|unguento|polvere)/i.test(d.n) ? ["Usa", "Hai usato"] : ["Bevi", "Hai bevuto"];


/** Che cosa dà un oggetto: la difesa, i bonus, gli incantesimi, l'attacco. qui: da dove tornare. → { html(), tocco(b, p) } */
export function cheDa(ctx, posto, qui) {
  const S = () => ctx.S, t = () => S().inv[posto()], d = () => definizione(S(), t()) || {};
  const attacchi = () => ctx.catalogo ? [] : attacchiDellInventario(S(), ctx.X, t());   // pronti o riposti: quale dei due lo dice l'interruttore
  return {
    /* una riga l'una: [attributi, nome, sotto, segno], o già pronta quella di un effetto della scheda */
    righe() {
      const o = d(), dif = difesaDi(S(), t()), att = attacchi(), suoi = (S().effetti || []).filter(e => e.dura === "oggetto" && e.oggetto === chiave(t()));
      return [dif && [`data-cosa="modifica"`, difesaInBreve(dif), dif.tipo === "scudo" ? parla(ctx, "Finché lo imbracci", "Finché lo imbraccia") : parla(ctx, "Finché la indossi", "Finché la indossa")],
        ...(o.eff || []).map((e, n) => [`data-o-eff="${n}"`, descrivi(e), quandoVale(e)]), ...suoi.map(e => rigaEffetto(ctx, e)),
        ...incantesimiDellOggetto(S(), t()).map((i, n) => [`data-o-inc="${n}"`, i.n, sottoInc(i)]),
        ...att.map(a => [`data-o-atk="${esc(a.id)}"`, att.length > 1 ? a.n : "Attacco", `${sg(a.hit)} per colpire · ${danniDetti(a)}`]),
        ctx.catalogo && o.arma && [`data-cosa="modifica"`, `Un attacco: ${o.arma.da ? o.arma.da.toLowerCase() : "un'arma tutta sua"}${o.arma.magic ? ` ${sg(o.arma.magic)}` : ""}`, "Va tra gli attacchi di chi lo riceve"]].filter(Boolean);
    },
    html() {
      const v = this.righe().map(x => typeof x === "string" ? x : riga(...x));
      const niente = ctx.catalogo ? "Niente che cambi i numeri di chi lo porta. Se dà un bonus o fa lanciare un incantesimo, aggiungilo." : `Niente che cambi i numeri della scheda. Se ${parla(ctx, "ti dà", "dà")} un bonus o un incantesimo, aggiungilo.`;
      return parteCon(ctx.catalogo ? "Che cosa dà a chi lo porta" : parla(ctx, "Che cosa ti dà", "Che cosa dà"), v.length ? `<div class="cosa-lista">${v.join("")}</div>` : `<p class="cosa-nota">${niente}</p>`);
    },
    tocco(b, p) {
      const k = b.dataset;
      if (k.oEff) apriBonus(ctx, posto(), +k.oEff, { indietro: qui });
      else if (k.oInc) apriIncantesimoOggetto(ctx, posto(), +k.oInc, { indietro: qui });
      else if (k.oAtk) apriArma(ctx, k.oAtk, { indietro: qui });
      else if ("oPiu" in k) apriPezzi(ctx, posto(), { indietro: qui });
      else if (k.effTogli) { ctx.salva(senzaEffetto(S(), k.effTogli)); p.disegna(); }
      else if ((k.apri || "").startsWith("eff:")) apriEffetto(ctx, k.apri.slice(4), { indietro: qui });
      else return false;
      return true;
    },
  };
}

/** L'oggetto al posto i dello zaino. */
export function apriOggetto(ctx, i, { indietro = null } = {}) {
  let t = (ctx.S.inv || [])[i]; if (t == null) return null;
  const posto = () => { i = ritrova(ctx.S.inv, i, t); if (i >= 0) t = ctx.S.inv[i]; return i; }, r = () => righeZaino(ctx.S)[posto()], qui = () => apriOggetto(ctx, posto(), { indietro });
  const da = cheDa(ctx, posto, qui);
  /* quello che serve perché conti: gli stessi interruttori dell'inventario */
  const accesi = (x, d) => { const manca = che => d && x.serve === che ? serve(x, d) : ""; return interruttori(ctx, [interruttorePronta(ctx, t, "data-o-pronta"),
    (!d || d.sint || x.sintonia) && ["In sintonia", "data-o-sint", x.sintonia, manca("sintonia")], (x.indossa || x.addosso) && [d && d.tipo === "scudo" ? "Imbracciato" : "Addosso", "data-o-su", x.addosso, manca("addosso")]].filter(Boolean)); };
  /* il medaglione che si è toccato nell'inventario: di un'arma la sua sagoma, pieno finché è accesa */
  function medaglione(x, d) {
    const a = armaDellInventario(ctx.S, ctx.X, t);
    return { figura: a && x.arma ? sagoma(ctx.S, t, !!(a.n && a.n.ranged)) : figuraOggetto(x.nome, d), usi: x.uso ? x.uso.restano / Math.max(1, x.uso.max) : a && x.arma ? +a.pronta : x.indossa ? +x.addosso : null };
  }

  /* il master, sulla scheda di un altro: nel suo catalogo quest'oggetto c'è, e il gruppo non lo sa */
  const avvisoMaster = (sa, d) => `<div class="cosa-avviso"><p>${d ? `<b>Nel tuo catalogo è un'altra cosa.</b> Il gruppo legge quello scritto qui sopra; quello che segue lo sai solo tu.`
    : `<b>Il gruppo non sa che cos'è.</b> ${radici(sa.d.n) === radici(t) ? "Lo leggi solo tu" : `Nel tuo catalogo è «${esc(sa.d.n)}»`}: qui si legge soltanto il nome.`}</p></div>
      ${testo(sa.d.t)}<div class="ogg-tasti"><button type="button" class="btn up" data-o-svela="${esc(sa.k)}">Fallo conoscere al gruppo</button></div>`;
  function sconosciuto() {
    return `<div class="cosa-avviso"><p><b>L'app non sa che cos'è.</b> Cercalo nell'elenco, oppure scrivi tu che cosa fa: da lì in poi conta anche sulla scheda.</p></div>
      <div class="ogg-tasti"><button type="button" class="btn up" data-o-cerca>${icona("cerca")}Cerca nell'elenco</button><button type="button" class="btn" data-cosa="modifica">Scrivi che cos'è</button></div>
      ${ctx.descrivi ? `<p class="cosa-nota">Se è una cosa della campagna scrivila nel tuo catalogo: il gruppo la leggerà quando decidi tu.</p><button type="button" class="btn" data-o-descrivi>Descrivila nel catalogo</button>`
        : `<p class="cosa-nota">Se è una cosa della vostra storia può descriverla il master, e la leggete tutti.</p>`}`;
  }
  function serve(x, d) {
    if (x.serve === "sintonia") return `${parla(ctx, "Finché non lo è non ti dà niente.", "Finché non lo è non dà niente.")}${sintoniaDi(d) && ` ${sintoniaDi(d)}`}`;
    return `Conta solo quando ${d.tipo === "scudo" ? parla(ctx, "lo imbracci", "lo imbraccia") : `${d.tipo === "armatura" ? "la" : "lo"} ${parla(ctx, "indossi", "indossa")}`}.`;
  }
  /* le munizioni che si contano possono finire; per togliere il resto c'è «Togli» */
  const quanti = x => `<div class="ogg-quanti"><span>${x.scorta ? "Quante ne restano<small>Lo stesso numero che si legge tra gli attacchi.</small>" : parla(ctx, "Quanti ne hai", "Quanti ne ha")}</span><span class="ogg-passi"><button type="button" class="btn step" data-o-n="-1" aria-label="Uno in meno"${x.n > (x.scorta ? 0 : 1) ? "" : " disabled"}>−</button><b class="num" aria-live="polite">${x.n}</b><button type="button" class="btn step" data-o-n="1" aria-label="Uno in più">+</button></span></div>`;
  function nota(x, d) {
    /* nello zaino c'è scritto un altro nome («un corno di bronzo»): adesso si sa come si chiama davvero */
    const altro = radici(d.n) !== radici(x.nome) && `«${esc(d.n)}». <button type="button" class="btn link" data-o-nome>Chiamalo così</button>`;
    if (d.da === "campagna") return `<p class="cosa-nota">${ctx.master ? (altro ? `Nel tuo catalogo, e per il gruppo, è ${altro}` : "Dal tuo catalogo: il gruppo sa che cos'è.") : `Ve lo ha descritto il master${altro ? `: è ${altro}` : "."}`}</p>`;
    if (d.da !== "mano") return "";
    return `<p class="cosa-nota">${definizione({}, t) ? `Corretto a mano. <button type="button" class="btn link" data-o-suo>Riporta com'era</button>` : ctx.master ? "Descritto a mano su questa scheda." : "Descritto da te."}</p>`;
  }

  let sezNuova = null;   // il nome della sezione che si sta aggiungendo
  return apriPagina(ctx, {
    indietro,
    scritto(el) { if ("doveNome" in el.dataset) sezNuova = el.value; },
    vedi() {
      const x = r(); if (!x) return `${testa("Non c'è più")}<p class="cosa-nota">${NON_CE}</p>`;
      const d = x.d, m = medaglione(x, d), sa = ctx.segreto && ctx.segreto(t), inciso = d && d.inciso && ELENCO.find(e => e.n === d.inciso);
      return `${testaCon(ctx, m.figura, x.nome, { sotto: [x.n ? "" : "Finite", sottoOggetto(d) === x.nome ? "" : sottoOggetto(d), d && d.fonte].filter(Boolean).join(" · "), usi: m.usi })}
        ${sa && !d ? avvisoMaster(sa) : ""}
        ${d ? testo(d.t) || `<p class="cosa-nota">Nessuna descrizione: scrivila con «Modifica».</p>` : sa ? "" : sconosciuto()}
        ${accesi(x, d)}
        ${consuma(d) ? `<button type="button" class="btn up ogg-bevi" data-o-bevi>${consuma(d)[0]}</button>` : ""}
        ${inciso ? parte(inciso.n, testo(inciso.t)) : ""}
        ${d && x.uso ? caricheHtml(d, x.uso) : ""}
        ${d && !(d.bevi && !d.eff) ? da.html() : ""}
        ${siConta(x, d) ? quanti(x) : ""}
        ${ctx.daParte ? doveSta(ctx, sezioneDi(ctx.S, x), sezNuova != null) : ""}
        ${d ? nota(x, d) : ""}
        ${sa && d ? avvisoMaster(sa, d) : ""}`;
    },
    tocco(b, p) {
      const k = b.dataset, x = r(); if (!x) return false;
      if ("oSint" in k) sintonia(ctx, p, t, x.nome);
      else if ("oSu" in k) indossa(ctx, p, posto());
      else if ("oPronta" in k) { if (!impugna(ctx, p, t)) apriArma(ctx, null, { daOggetto: t, indietro: qui, finito: qui }); }
      else if (k.oUsa) { ctx.salva(spese(x.uso, +k.oUsa)); p.disegna(); }
      else if (k.oN) { const q = cambiaQuanti(ctx.S, posto(), +k.oN); t = q.t; ctx.salva(q.campi); p.disegna(); }
      else if ("oBevi" in k) consumaPagina(ctx, posto, qui, p);
      else if ("oSuo" in k) cambiaQui(ctx, p, comEra(ctx.S, posto()), "Tornato com'era");
      else if ("oNome" in k) { const N = rinominaOggetto(ctx.S, posto(), x.d.n); t = N.inv[i]; cambiaQui(ctx, p, N, `Adesso si chiama ${x.d.n}`); }
      else if (k.oSvela) { ctx.svela(k.oSvela); p.disegna(); }
      else if ("oDescrivi" in k) ctx.descrivi(x.nome, { indietro: qui, poi: qui });
      else if ("oCerca" in k) apriOggetti(ctx, { cerca: x.nome, titolo: `Che cos'è ${x.nome}`, indietro: qui, scegli: o => { ctx.salva(conMassimo(ctx.S, eQuesto(ctx.S, posto(), o))); qui(); } });
      else if (k.dove) { ctx.salva({ dove: mettiIn(ctx.S, t, k.dove).dove }); p.disegna(); }
      else if ("doveNuova" in k) { sezNuova = ""; p.disegna(); const c = document.querySelector("#passi [data-dove-nome]"); if (c) c.focus(); }
      else if ("doveCrea" in k) { if (!(sezNuova || "").trim()) return ctx.avvisa("Scrivi prima come si chiama"), true;
        const N = nuovaSezione(ctx.S, sezNuova), M = mettiIn(N, t, N.sezioni.at(-1).id); sezNuova = null; ctx.salva({ sezioni: M.sezioni, dove: M.dove }); p.disegna(); }
      else return da.tocco(b, p);
      return true;
    },
    comandi: () => !r() ? [] : [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => { const q = togliDalloZaino(ctx.S, posto()), via = q.campi.weapons && ctx.X.atk.some(a => !a.propria && !q.campi.weapons.some(w => w.id === a.id)); p.fatto(conMassimo(ctx.S, { ...ctx.S, ...q.campi }), frase(`Tolto dall'inventario: ${q.tolto}`, r().scorta ? "Tra gli attacchi adesso sono zero" : via && "Via anche dagli attacchi")); } },
      { id: "parte", nome: "Metti da parte", fai: p => { p.chiudi(); ctx.daParte({ i: posto() }); } },
      { id: "modifica", nome: "Modifica", tono: r().d && !consuma(r().d) ? "up" : "" },   // d'oro solo se la pagina non ha già un comando suo
    ],
    modulo: {
      ...moduloOggetto(ctx), titolo: () => (r() || { nome: "" }).nome, aiuto: ctx.master ? "Vale solo su questa scheda." : "Vale solo sulla tua scheda.", valori: () => valoriOggetto(ctx.S, posto()),
      manca: v => posto() < 0 ? NON_CE : manca(v), dopo: v => conMassimo(ctx.S, scriviOggetto(ctx.S, posto(), v)), detto: (v, N) => frase(`Salvato: ${v.nome.trim()}`, inBreve(confronta(ctx.C, ctx.S, N))),
    },
  });
}

/* ---------- bere, leggere ---------- */
/* una pozione che cura chiede prima che cosa è uscito sui dadi; le altre cose si consumano subito, con quello che fanno */
function consumaPagina(ctx, posto, indietro, p) {
  const S = ctx.S, q = bevi(S, posto()); if (!q) return;
  const detto = `${consuma(definizione(S, S.inv[posto()]))[1]}: ${q.nome}`;
  if (!q.cura) { const N = conMassimo(S, { ...S, ...q.campi }); return p.fatto(N, frase(detto, inBreve(confronta(ctx.C, S, N)), q.dura && `Dura ${q.dura}`)); }
  const { n, f, piu } = q.cura, dadi = Array(n).fill(""), pieni = () => dadi.every(Boolean), tot = () => dadi.reduce((a, b) => a + +b, 0) + piu;
  apriPagina(ctx, {
    indietro,
    vedi: () => `${testa(q.nome)}<p class="aiuto">Tira ${n}d${f} e segna che cosa è uscito${piu ? `: poi si aggiunge ${piu}` : ""}.</p><div class="conto-d">${caselleDadi(dadi, n, f, "cura", { colore: "verde" })}<div class="totale">${pieni() ? `<b>${tot()}</b><span>punti ferita</span>` : `<span>${invito("Tocca il numero di ogni dado")}</span>`}</div></div>
      ${pieni() ? "" : tastierino(f, null, "data-o-dado")}`,
    tocco(b, pag) {
      if (b.dataset.oDado) dadi[dadi.findIndex(x => !x)] = +b.dataset.oDado; else if (b.dataset.casella) dadi[+b.dataset.i] = ""; else return false;
      pag.disegna(); return true;
    },
    comandi: () => [{ id: "bevi", nome: pieni() ? `Recupera ${tot()} PF` : "Recupera", tono: "up", spento: !pieni(),
      fai: pag => { const era = ctx.S.hp, N = beviECura(ctx.S, posto(), tot()); if (!N) { pag.chiudi(); return ctx.avvisa(NON_CE); } pag.fatto(N, `${detto}. ${N.hp > era ? `+${N.hp - era} PF` : "Avevi già tutti i PF"}`); } }],
  });
}

/* ---------- i pezzi: un bonus, un incantesimo ---------- */
function apriPezzi(ctx, i, { indietro }) {
  const posto = segui(ctx, i), nome = righeZaino(ctx.S)[i].nome, t = ctx.S.inv[i], qui = () => apriPezzi(ctx, posto(), { indietro }), haAttacco = armiDi(ctx.S, t).length > 0;
  return apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Che cosa dà ${esc(nome)}</h2><div class="cosa-menu">${riga(`data-o-che="eff"`, "Un bonus", "La CA, un tiro salvezza, una caratteristica, una resistenza")}${riga(`data-o-che="inc"`, "Un incantesimo o un potere", "Quello che l'oggetto fa fare, senza spendere slot")}${haAttacco || ctx.catalogo ? "" : riga(`data-o-che="atk"`, "Un attacco", "Si aggiunge ai tuoi, con il suo nome")}</div>
      <p class="cosa-nota">Le cariche e quando tornano si scrivono con «Modifica».</p>`,
    tocco(b) {
      const k = b.dataset.oChe; if (!k) return false;
      if (posto() < 0) { ctx.avvisa(NON_CE); indietro(); }
      else if (k === "eff") apriBonus(ctx, posto(), null, { indietro: qui, finito: indietro });
      else if (k === "inc") apriIncantesimoOggetto(ctx, posto(), null, { indietro: qui, finito: indietro });
      else apriArma(ctx, null, { daOggetto: t, nome, indietro: qui, finito: indietro });
      return true;
    },
  });
}
/* un bonus dell'oggetto: gli stessi campi di un effetto in corso. n: quale, null per uno nuovo */
function apriBonus(ctx, i, n, { indietro, finito = indietro }) {
  const posto = segui(ctx, i), e = n == null ? null : ((definizione(ctx.S, ctx.S.inv[i]) || {}).eff || [])[n], c = campiCosa(ctx, e), nome = righeZaino(ctx.S)[i].nome;
  const scrivi = voce => posto() < 0 ? ctx.S : conMassimo(ctx.S, conPezzo(ctx.S, posto(), "eff", n, voce));
  /* «se non indossi un'armatura», «al massimo fino a»: restano finché il bonus è sullo stesso numero */
  const voce = v => { const { cosa, come, n: quanto, testo: che } = c.dati(v), extra = e && e.cosa === cosa ? { ...(e.se ? { se: e.se } : {}), ...(e.tetto ? { tetto: e.tetto } : {}) } : {}; return { ...extra, cosa, come, ...(che ? { testo: che } : { n: quanto }) }; };
  return apriPagina(ctx, { indietro, finito, modulo: {
    titolo: e ? descrivi(e) : "Un bonus", si: e ? "Salva" : "Aggiungi", aiuto: ctx.catalogo ? "" : `Vale finché porti ${nome}.`,
    campi: c.campi, valori: () => c.valori("ca"), cambia: c.cambia, manca: v => posto() < 0 ? NON_CE : c.manca(v), dopo: v => scrivi(voce(v)), detto: () => "", anteprima: ctx.catalogo ? () => "" : undefined,
    ...(e ? { togli: { nome: "Togli", dopo: () => scrivi(null), detto: "" } } : {}) } });
}

const TEMPI = ["Azione", "Azione bonus", "Reazione", "Quando colpisci", "1 minuto", "10 minuti", "1 ora", "8 ore", "24 ore"];
/** Un incantesimo che fa lanciare l'oggetto al posto i. j: quale; null per aggiungerne uno. */
export function apriIncantesimoOggetto(ctx, i, j = null, { indietro = null, finito = indietro } = {}) {
  const t = ctx.S.inv[i], d = () => definizione(ctx.S, t) || {}, sua = () => (d().inc || [])[j], vista = () => incantesimiDellOggetto(ctx.S, t)[j], nuovo = j == null; if (!nuovo && !sua()) return null;
  const posto = segui(ctx, i), nome = righeZaino(ctx.S)[i].nome, scrivi = voce => posto() < 0 ? ctx.S : conPezzo(ctx.S, posto(), "inc", j, voce);
  let scritto = "";
  const modulo = {
    titolo: nuovo ? "Un incantesimo o un potere" : sua().n, si: nuovo ? "Aggiungi" : "Salva", aiuto: nuovo ? "Scrivi il nome di un incantesimo del manuale e il resto si compila da solo, oppure scrivi tu che cosa sa fare." : "",
    campi: [
      { id: "n", tipo: "testo", etichetta: "Nome", max: 60, segnaposto: "Es. Palla di fuoco", elenco: ELENCO.map(e => e.n) },
      { id: "come", tipo: "scelta", etichetta: "Quante volte", opzioni: () => [["libero", "Quante ne vuoi"], ["volte", "Un certo numero di volte"], ...(d().usi || (!nuovo && sua().costo) ? [["cariche", `Con le cariche di ${nome}`]] : [])] },
      { id: "costo", tipo: "numero", etichetta: "Quante cariche costa", min: 1, max: 50, se: v => v.come === "cariche" },
      { id: "max", tipo: "numero", etichetta: "Quante volte", mezza: true, min: 1, max: 50, se: v => v.come === "volte" },
      { id: "riposo", tipo: "scelta", etichetta: "Quando tornano", mezza: true, opzioni: [["lungo", "All'alba"], ["breve", "Riposo breve"], ["", "Mai"]], se: v => v.come === "volte" },
      { id: "cd", tipo: "numero", etichetta: "CD, se è sua", mezza: true, vuoto: true, min: 1, max: 40, segnaposto: "la tua" },
      { id: "colpire", tipo: "numero", etichetta: "Per colpire, se è suo", mezza: true, vuoto: true, segno: true, min: -10, max: 30, segnaposto: "il tuo" },
      { id: "nota", tipo: "testo", etichetta: "Nota", max: 120, segnaposto: "Es. solo sulle bestie" },
      { id: "tit", tipo: "titolo", etichetta: "Che cosa fa" },
      { id: "liv", tipo: "scelta", etichetta: "Livello", mezza: true, aiuto: v => v.liv === "" ? "Non è un incantesimo: è un potere dell'oggetto." : "", opzioni: [["", "Nessuno"], ...Array.from({ length: 10 }, (_, l) => [l, livelloDi({ liv: l })])] },
      { id: "tempo", tipo: "scelta", etichetta: "Come si usa", mezza: true, opzioni: v => [...new Set([...TEMPI, ...(v.tempo ? [v.tempo] : [])])].map(x => [x, x]) },
      { id: "t", tipo: "area", etichetta: "Descrizione", righe: 5, max: 1200, segnaposto: "Es. una creatura entro 18 m fa un tiro salvezza su Destrezza o subisce 2d6 danni da fuoco" },
      { id: "conc", tipo: "si", etichetta: "Richiede concentrazione" },
    ],
    valori: () => nuovo ? { ...valoriInc({ n: "" }), come: d().usi ? "cariche" : "volte" } : valoriInc(sua()),
    /* scritto per intero il nome di uno del manuale: livello, tempo e testo diventano i suoi */
    cambia: (v, k) => { const e = k === "n" && v.liv !== "" && ELENCO.find(x => x.n.toLowerCase() === v.n.trim().toLowerCase()); if (!e || scritto === e.n || (!nuovo && sua().n === e.n)) return; scritto = e.n; const { liv, tempo, t: che, conc } = valoriInc({ n: e.n }); Object.assign(v, { liv, tempo, t: che, conc }); },
    manca: v => posto() < 0 ? NON_CE : v.n.trim() ? "" : "Scrivi il nome.", dopo: v => scrivi(incDefinito(v, nuovo ? null : sua())), detto: () => "", anteprima: () => "",
  };
  if (nuovo) return apriPagina(ctx, { indietro, finito, modulo });
  return apriPagina(ctx, {
    indietro, finito, modulo,
    vedi() { const v = vista(); return !v ? `${testa("Non c'è più")}` : `${testaCon(ctx, figuraIncantesimo(v), v.n, { sotto: sottoInc(v) })}${testo(v.t) || `<p class="cosa-nota">Nessuna descrizione: scrivila con «Modifica».</p>`}<p class="cosa-nota">${v.potere ? `È un potere di ${esc(nome)}, non un incantesimo.` : `Te lo fa lanciare ${esc(nome)}: non spende slot.`}</p>`; },
    comandi: () => [{ id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(scrivi(null), `Tolto: ${sua().n}`) }, { id: "modifica", nome: "Modifica", tono: "up" }],
  });
}
