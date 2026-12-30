/* Un oggetto dello zaino: che cos'è, che cosa gli manca per contare, che cosa dà. Si corregge tutto: la descrizione, i bonus, gli
   incantesimi che fa lanciare, le cariche. Quello che si scrive vale solo su quella scheda (S.oggetti) e si può riportare com'era.
   Una pozione si beve da qui, una pergamena si legge. I conti stanno in regole/oggetti.js, regole/oggettoMio.js e regole/zaino.js.

   Le stesse pagine servono al catalogo del master (js/oggettiCampagna.js): lì ctx.catalogo è vero, la scheda è finta e non si indossa niente. */
import { icona } from "../icone.js";
import { caselleDadi, tastierino } from "../passi.js";
import { ELENCO } from "../classi/incantesimi.js";
import { chiave } from "../regole/armature.js";
import { NOMI_ARMI, danniDetti } from "../regole/attacchi.js";
import { sg } from "../regole/base.js";
import { livelloDi } from "../regole/magia.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { descrivi } from "../regole/modifiche.js";
import { CATEGORIE, RARITA, aCariche, armaDi, bevi, beviECura, daScrivere, definizione, difesaDi, formula, incantesimiDellOggetto, quantoCosta, radici, sottoOggetto, sintoniaDi, tornaUsi } from "../regole/oggetti.js";
import { comEra, conPezzo, eQuesto, incDefinito, nuovoOggetto, scriviOggetto, valoriDi, valoriInc, valoriOggetto } from "../regole/oggettoMio.js";
import { conMassimo } from "../regole/pf.js";
import { aiPunti } from "../regole/testo.js";
import { cambiaQuanti, cambiaSintonia, difesaInBreve, indossaOggetto, maxSintonia, righeZaino, rinominaOggetto, ritrova, togliDalloZaino } from "../regole/zaino.js";
import { apriOggetti } from "../sceltaOggetti.js";
import { apriArma } from "./attacco.js";
import { apriEffetto, campiCosa, rigaEffetto, senzaEffetto } from "./effetto.js";
import { apriPagina, esc, parte, testa, testo } from "./pagina.js";

const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
const losanga = piena => `<i class="losanga${piena ? " piena" : ""}" aria-hidden="true"></i>`;
/* una riga che si tocca: il nome, in piccolo che cosa vuol dire, a destra dove porta */
const riga = (dati, nome, sotto, segno = icona("destra", "freccia")) => `<button type="button" class="riga riga-scelta" ${dati}><span class="riga-t"><b>${esc(nome)}</b>${sotto ? `<small>${esc(aiPunti(sotto))}</small>` : ""}</span>${segno}</button>`;
const frase = (...v) => v.filter(Boolean).join(". ");
/* dove sta adesso l'oggetto che era al posto i: con la pagina aperta lo zaino può cambiare. −1 se non c'è più */
const segui = (ctx, i) => { let t = ctx.S.inv[i]; return () => { i = ritrova(ctx.S.inv, i, t); if (i >= 0) t = ctx.S.inv[i]; return i; }; };
const NON_CE = "Questo oggetto non è più nello zaino.";

/* ---------- il modulo ---------- */
const veste = v => v.tipo === "armatura" || v.tipo === "scudo", conta = v => v.max > 0;
const CAMPI = [
  { id: "nome", tipo: "testo", etichetta: "Nome", max: 80, segnaposto: "Es. Corno del custode" },
  { id: "tipo", tipo: "scelta", etichetta: "Che cos'è", opzioni: Object.entries(CATEGORIE) },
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
  { id: "su", tipo: "si", etichetta: "Conta solo se lo indossi", aiuto: "Come un mantello o degli stivali: finché sta nello zaino non fa niente.", se: v => !veste(v) },
  { id: "titUsi", tipo: "titolo", etichetta: "Quante volte si usa" },
  { id: "max", tipo: "numero", etichetta: "Cariche o usi", mezza: true, min: 0, max: 200, aiuto: v => conta(v) ? "" : "Zero: non si contano." },
  { id: "riposo", tipo: "scelta", etichetta: "Quando tornano", mezza: true, opzioni: [["lungo", "All'alba"], ["breve", "Riposo breve"], ["", "Mai"]], se: conta, aiuto: v => v.riposo === "" ? "Finiti quelli, l'oggetto è consumato." : "" },
  { id: "torna", tipo: "testo", etichetta: "Quante ne tornano", max: 12, segnaposto: "Tutte", aiuto: "Un tiro o un numero: 1d6+1, oppure 2. Se tornano tutte lascialo vuoto.", se: v => conta(v) && v.riposo === "lungo" },
];
/* nel catalogo del master ci sono due cose in più: come altro lo si chiama, e quello che non deve sapere nessuno */
const CAMPI_MASTER = [...CAMPI.slice(0, 4), { id: "altri", tipo: "testo", etichetta: "Altri nomi", max: 400, segnaposto: "Es. corno di bronzo, il corno verde", aiuto: "Separati da una virgola. Chi ha nello zaino una cosa che si chiama così è come se avesse questa." }, ...CAMPI.slice(4),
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

/** Un oggetto nuovo, scritto a mano: entra nello zaino con la sua descrizione. nome: già scritto (cercandolo). da: quello da cui si parte. */
export function apriOggettoNuovo(ctx, { nome = "", da = null, indietro = null, finito = null } = {}) {
  const d = da && daScrivere({ oggetti: { [chiave(da.n)]: da } }, da.n), m = moduloOggetto(ctx);
  const N = v => { const r = nuovoOggetto(ctx.S, v, v.quanti, d); return r && conMassimo(ctx.S, r.S); };
  return apriPagina(ctx, { indietro, finito, modulo: { ...m,
    titolo: "Un oggetto", si: "Aggiungi", aiuto: ctx.catalogo ? "Lo vedi solo tu, finché non lo fai conoscere al gruppo." : "Scrivi quello che sai: il resto lo aggiungi quando lo scopri.",
    campi: ctx.catalogo ? m.campi : [...CAMPI.slice(0, 4), QUANTI, ...CAMPI.slice(4)],
    valori: () => ({ ...valoriDi(d, maiuscola(nome)), altri: "", quanti: 1 }), dopo: N, detto: v => `Nello zaino: ${v.nome.trim()}` } });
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

/* la pagina parla a chi porta l'oggetto; al master che guarda la scheda di un altro parla di lui */
const parla = (ctx, tu, altro) => ctx.master ? altro : tu;

/** Che cosa dà un oggetto: la difesa, i bonus, gli incantesimi, l'attacco. qui: da dove tornare. → { html(), tocco(b, p) } */
export function cheDa(ctx, posto, qui) {
  const S = () => ctx.S, t = () => S().inv[posto()], d = () => definizione(S(), t()) || {};
  const attacco = () => { const w = (S().weapons || []).find(a => chiave(a.n) === chiave(t())); return w && ctx.X ? ctx.X.atk.find(a => a.id === w.id) : null; };
  return {
    html() {
      const o = d(), dif = difesaDi(S(), t()), a = attacco(), suoi = (S().effetti || []).filter(e => e.dura === "oggetto" && e.oggetto === chiave(t()));
      const v = [dif && riga(`data-cosa="modifica"`, difesaInBreve(dif), dif.tipo === "scudo" ? parla(ctx, "Finché lo imbracci", "Finché lo imbraccia") : parla(ctx, "Finché la indossi", "Finché la indossa")),
        ...(o.eff || []).map((e, n) => riga(`data-o-eff="${n}"`, descrivi(e), quandoVale(e))), ...suoi.map(e => rigaEffetto(ctx, e)),
        ...incantesimiDellOggetto(S(), t()).map((i, n) => riga(`data-o-inc="${n}"`, i.n, sottoInc(i))),
        a && riga(`data-o-atk="${esc(a.id)}"`, "Attacco", `${sg(a.hit)} per colpire · ${danniDetti(a)}`),
        ctx.catalogo && o.arma && riga(`data-cosa="modifica"`, `Un attacco: ${o.arma.da ? o.arma.da.toLowerCase() : "un'arma tutta sua"}${o.arma.magic ? ` ${sg(o.arma.magic)}` : ""}`, "Va tra gli attacchi di chi lo riceve"),
        !a && !ctx.catalogo && armaDi(S(), t()) && riga("data-o-atk-nuovo", "Mettila tra gli attacchi", "Con i suoi numeri già scritti", icona("piu", "freccia"))].filter(Boolean);
      const niente = ctx.catalogo ? "Niente che cambi i numeri di chi lo porta. Se dà un bonus o fa lanciare un incantesimo, aggiungilo." : `Niente che cambi i numeri della scheda. Se ${parla(ctx, "ti dà", "dà")} un bonus o un incantesimo, aggiungilo.`;
      return parteCon(ctx.catalogo ? "Che cosa dà a chi lo porta" : parla(ctx, "Che cosa ti dà", "Che cosa dà"), v.length ? `<div class="cosa-lista">${v.join("")}</div>` : `<p class="cosa-nota">${niente}</p>`);
    },
    tocco(b, p) {
      const k = b.dataset;
      if (k.oEff) apriBonus(ctx, posto(), +k.oEff, { indietro: qui });
      else if (k.oInc) apriIncantesimoOggetto(ctx, posto(), +k.oInc, { indietro: qui });
      else if (k.oAtk) apriArma(ctx, k.oAtk, { indietro: qui });
      else if ("oAtkNuovo" in k) apriArma(ctx, null, { daOggetto: t(), indietro: qui, finito: qui });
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
  /* una scelta fatta nella pagina: si salva, la pagina si aggiorna e si dice che cosa è cambiato nei numeri */
  function fai(N, detto, p) { const M = conMassimo(ctx.S, { ...ctx.S, ...N }), v = inBreve(confronta(ctx.C, ctx.S, M)); ctx.salva(M); p.disegna(); ctx.avvisa(frase(detto, v), 4000); }
  const tasto = (dati, on, si, no) => `<button type="button" class="bv" ${dati} aria-pressed="${on}">${losanga(on)}${on ? si : no}</button>`;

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
    if (x.serve === "sintonia") return `<p class="cosa-nota">${parla(ctx, "Finché non è in sintonia con te non ti dà niente.", "Finché non è in sintonia con chi lo porta non dà niente.")}${sintoniaDi(d) && ` ${esc(sintoniaDi(d))}`}</p>`;
    return x.serve === "addosso" ? `<p class="cosa-nota">Conta solo quando ${d.tipo === "scudo" ? parla(ctx, "lo imbracci", "lo imbraccia") : `${d.tipo === "armatura" ? "la" : "lo"} ${parla(ctx, "indossi", "indossa")}`}.</p>` : "";
  }
  function cariche(x, d) {
    if (!x.uso) return "";
    const { k, max, restano } = x.uso, nome = aCariche(d) ? ["carica", "Cariche"] : ["uso", "Usi"];
    return parte(max === 1 ? "Si usa una volta" : nome[1], `<div class="cosa-num"><button type="button" class="btn step" data-o-usa="1" aria-label="Spendi: 1 ${nome[0]}"${restano ? "" : " disabled"}>−</button><b class="num" aria-live="polite">${restano}<small> di ${max}</small></b><button type="button" class="btn step" data-o-usa="-1" aria-label="Rimetti: 1 ${nome[0]}"${restano < max ? "" : " disabled"}>+</button></div>
      <p class="cosa-nota centro" data-k="${esc(k)}">${esc(tornaUsi({ ...d.usi, max }, aCariche(d)))}.</p>`);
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

  return apriPagina(ctx, {
    indietro,
    vedi() {
      const x = r(); if (!x) return `${testa("Non c'è più")}<p class="cosa-nota">${NON_CE}</p>`;
      const d = x.d, sa = ctx.segreto && ctx.segreto(t), inciso = d && d.inciso && ELENCO.find(e => e.n === d.inciso), tasti = [(!d || d.sint || x.sintonia) && tasto("data-o-sint", x.sintonia, "In sintonia", "Metti in sintonia"), (x.indossa || x.addosso) && tasto("data-o-su", x.addosso, "Addosso", "Indossa")].filter(Boolean);
      return `${testa(x.nome, [sottoOggetto(d), d && d.fonte].filter(Boolean).join(" · "), x.n > 1 ? `×${x.n}` : x.n ? "" : "finite")}
        ${sa && !d ? avvisoMaster(sa) : ""}
        ${d ? testo(d.t) || `<p class="cosa-nota">Nessuna descrizione: scrivila con «Modifica».</p>` : sa ? "" : sconosciuto()}
        ${tasti.length ? `<div class="ogg-stato"><div class="ogg-tasti">${tasti.join("")}</div>${d ? serve(x, d) : ""}</div>` : ""}
        ${consuma(d) ? `<button type="button" class="btn up ogg-bevi" data-o-bevi>${consuma(d)[0]}</button>` : ""}
        ${inciso ? parte(inciso.n, testo(inciso.t)) : ""}
        ${d ? cariche(x, d) : ""}
        ${d && !(d.bevi && !d.eff) ? da.html() : ""}
        ${siConta(x, d) ? quanti(x) : ""}
        ${d ? nota(x, d) : ""}
        ${sa && d ? avvisoMaster(sa, d) : ""}`;
    },
    tocco(b, p) {
      const k = b.dataset, x = r(); if (!x) return false;
      if ("oSint" in k) {
        const max = maxSintonia(ctx.S, ctx.C), q = cambiaSintonia(ctx.S.attuned || [], t, max);
        if (q.esito === "piena") ctx.avvisa(`${parla(ctx, "Hai", "Ha")} già ${max} ${max === 1 ? "oggetto" : "oggetti"} in sintonia: prima toglila a un altro.`, 4500);
        else fai({ attuned: q.inSintonia }, q.esito === "messa" ? `In sintonia: ${x.nome}` : `Sintonia tolta: ${x.nome}`, p);
      } else if ("oSu" in k) { const q = indossaOggetto(ctx.S, posto()); fai(q.campi, q.messo ? `Addosso: ${q.nome}` : `Tolto di dosso: ${q.nome}`, p); }
      else if (k.oUsa) { ctx.salva({ [x.uso.k]: Math.max(0, Math.min(x.uso.max, x.uso.max - x.uso.restano + +k.oUsa)) }); p.disegna(); }
      else if (k.oN) { const q = cambiaQuanti(ctx.S, posto(), +k.oN); t = q.t; ctx.salva(q.campi); p.disegna(); }
      else if ("oBevi" in k) consumaPagina(ctx, posto, qui, p);
      else if ("oSuo" in k) fai(comEra(ctx.S, posto()), "Tornato com'era", p);
      else if ("oNome" in k) { const N = rinominaOggetto(ctx.S, posto(), x.d.n); t = N.inv[i]; fai(N, `Adesso si chiama ${x.d.n}`, p); }
      else if (k.oSvela) { ctx.svela(k.oSvela); p.disegna(); }
      else if ("oDescrivi" in k) ctx.descrivi(x.nome, { indietro: qui, poi: qui });
      else if ("oCerca" in k) apriOggetti(ctx, { cerca: x.nome, titolo: `Che cos'è ${x.nome}`, indietro: qui, scegli: o => { ctx.salva(conMassimo(ctx.S, eQuesto(ctx.S, posto(), o))); qui(); } });
      else return da.tocco(b, p);
      return true;
    },
    comandi: () => !r() ? [] : [
      { id: "togli", nome: "Togli", tono: "rosso", fai: p => { const q = togliDalloZaino(ctx.S, posto()), resta = (ctx.S.weapons || []).some(w => chiave(w.n) === chiave(t)); p.fatto(conMassimo(ctx.S, { ...ctx.S, ...q.campi }), frase(`Tolto dallo zaino: ${q.tolto}`, r().scorta ? "Tra gli attacchi adesso sono zero" : resta && "Resta tra gli attacchi")); } },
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
    vedi: () => `${testa(q.nome)}<p class="aiuto">Tira ${n}d${f} e segna che cosa è uscito${piu ? `: poi si aggiunge ${piu}` : ""}.</p>${caselleDadi(dadi, n, f, "cura")}${pieni() ? "" : tastierino(f, null, "data-o-dado")}
      <div class="totale">${pieni() ? `Recuperi<b>${tot()}</b>` : `<span>Scegli il numero di ogni dado</span>`}</div>`,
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
  const posto = segui(ctx, i), nome = righeZaino(ctx.S)[i].nome, t = ctx.S.inv[i], qui = () => apriPezzi(ctx, posto(), { indietro }), haAttacco = (ctx.S.weapons || []).some(a => chiave(a.n) === chiave(t));
  return apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Che cosa dà ${esc(nome)}</h2><div class="cosa-menu">${riga(`data-o-che="eff"`, "Un bonus", "La CA, un tiro salvezza, una caratteristica, una resistenza")}${riga(`data-o-che="inc"`, "Un incantesimo o un potere", "Quello che ti fa fare lui, senza spendere slot")}${haAttacco || ctx.catalogo ? "" : riga(`data-o-che="atk"`, "Un attacco", "Si aggiunge ai tuoi, con il suo nome")}</div>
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
    vedi() { const v = vista(); return !v ? `${testa("Non c'è più")}` : `${testa(v.n, sottoInc(v))}${testo(v.t) || `<p class="cosa-nota">Nessuna descrizione: scrivila con «Modifica».</p>`}<p class="cosa-nota">${v.potere ? `È un potere di ${esc(nome)}, non un incantesimo.` : `Te lo fa lanciare ${esc(nome)}: non spende slot.`}</p>`; },
    comandi: () => [{ id: "togli", nome: "Togli", tono: "rosso", fai: p => p.fatto(scrivi(null), `Tolto: ${sua().n}`) }, { id: "modifica", nome: "Modifica", tono: "up" }],
  });
}
