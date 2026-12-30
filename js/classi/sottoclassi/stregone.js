/* Le origini dello stregone oltre alla Discendenza Draconica: Magia Selvaggia (Manuale del Giocatore), Anima Meccanica e Mente
   Aberrante (Calderone di Tasha). Il prezzo in punti stregoneria sta in testa a ogni testo: la pagina «Tocca a te» lo legge da lì.
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, perRiposo, almeno1, scelta } from "../comune.js";
import { perNome } from "../incantesimi.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha";
const unaVolta = (k, nome, testo, costo) => ({ k, nome, testo: `${testo} · riposo lungo`, max: 1, riposo: "lungo", ...(costo ? { poi: { k: "stregoneria", costo } } : {}) });
const poiCosta = n => `Una volta per riposo lungo; poi ogni volta costa ${n} punti stregoneria.`;

const magiaSelvaggia = { fonte: PHB, ...compatta({
  nome: "Magia Selvaggia", testo: "Il caos ti scorre nelle vene: a volte ti obbedisce, a volte esplode in effetti che nessuno si aspetta.",
  per: {
    1: [["Impulso di magia selvaggia", "Dopo un tuo incantesimo il master può farti tirare un d20: con 1 succede qualcosa di imprevedibile.",
        "Subito dopo un tuo incantesimo da stregone dal 1° livello in su il master può farti tirare un d20: con 1 tiri 1d100 sulla tabella della magia selvaggia del Manuale del Giocatore, e succede quello che dice."],
      ["Maree del caos", "Vantaggio a un tiro, una volta per riposo lungo; il master può ridarti l'uso prima, in cambio di un effetto a caso.",
        "Vantaggio a un tiro per colpire, a una prova o a un tiro salvezza: lo dici prima di tirare. Finché non ti torna, dopo un tuo incantesimo da stregone dal 1° livello in su il master può farti tirare subito sulla tabella della magia selvaggia: in quel caso l'uso ti torna. Una volta per riposo lungo."]],
    6: [["Piegare la fortuna", "Reazione, 2 punti stregoneria, quando un'altra creatura che vedi fa un tiro per colpire, una prova o un tiro salvezza: tiri 1d4 e lo aggiungi o lo togli a quel tiro. Lo decidi dopo il suo tiro, prima che se ne vedano gli effetti."]],
    14: [["Caos controllato", "Quando tiri sulla tabella della magia selvaggia tiri due volte e scegli quale dei due risultati vale."]],
    18: [["Bombardamento magico", "Una volta per turno, quando tiri i danni di un incantesimo e un dado fa il massimo: ritiri quel dado e aggiungi anche il nuovo risultato."]],
  },
  risorse: L => L >= 1 ? [unaVolta("mareeCaos", "Maree del caos", "Vantaggio a un tiro, detto prima di tirare")] : [],
}) };

/* Gli incantesimi che arrivano con l'origine, due per ogni livello di incantesimo (al 1°, 3°, 5°, 7° e 9° livello da stregone), senza
   contare tra i conosciuti. Salendo se ne può cambiare uno con un altro dello stesso livello, di certe scuole, dagli elenchi di
   stregone, warlock e mago: si parte da quelli del manuale, e si cambiano da «Rivedi le scelte» (dopo: true, il livello non lo chiede). */
const LIVELLI = [1, 3, 5, 7, 9], e = nomi => `${nomi.slice(0, -1).join(", ")} e ${nomi[nomi.length - 1]}`;
function dallOrigine({ id, nome, scuole, nomi, altri, fissi = [], segno }) {
  const presi = (S, l) => { const v = scelta(S, `${id}-${l}`); return Array.isArray(v) && v.length ? v : nomi[l]; };
  const cambio = `Salendo di livello puoi cambiarne uno con un altro dello stesso livello, di ${scuole}, degli elenchi di stregone, warlock o mago: da «Rivedi le scelte».`;
  return {
    per: l => l === 1 ? [[nome, `${e([...fissi, ...nomi[1]])}: li conosci sempre, senza contare tra gli altri; altri due arrivano al 3°, 5°, 7° e 9° livello. ${cambio} ${segno}`,
      (L, X, S) => `Sempre conosciuti, senza contare tra gli altri: ${[...fissi, ...LIVELLI.filter(x => x <= L).flatMap(x => presi(S, x))].join(", ")}. ${cambio}`]] : [[nome, `Conosci sempre anche ${e(nomi[l])}.`, null]],
    prontiScelti: (L, S) => [...fissi, ...LIVELLI.filter(l => l <= L).flatMap(l => presi(S, l))],
    scelte: l => LIVELLI.includes(l) ? [{ id: `${id}-${l}`, dopo: true, quante: 2, predefinita: nomi[l], titolo: `${nome}: ${(l + 1) / 2}° livello`,
      opzioni: perNome([...nomi[l], ...altri[l]]).map(i => ({ id: i.n, nome: i.n, testo: i.t })) }] : [],
  };
}

const meccanica = dallOrigine({ id: "meccanici", nome: "Magia meccanica", scuole: "abiurazione o trasmutazione",
  segno: "Mentre lanci si vede un segno dell'ordine, a tua scelta: ingranaggi alle spalle, lancette negli occhi, pelle d'ottone…",
  nomi: { 1: ["Allarme", "Protezione dal bene e dal male"], 3: ["Aiuto", "Ristorare inferiore"], 5: ["Dissolvi magie", "Protezione dall'energia"], 7: ["Evoca costrutto", "Libertà di movimento"], 9: ["Muro di forza", "Ristorare superiore"] },
  altri: { 1: ["Armatura di Agathys", "Armatura magica", "Caduta morbida", "Passo veloce", "Ritirata rapida", "Saltare", "Scudo"],
    3: ["Alterare se stesso", "Arma magica", "Ingrandire/Ridurre", "Levitazione", "Movimenti del ragno", "Potenziare caratteristica", "Scassinare", "Scurovisione", "Serratura arcana", "Trucco della corda"],
    5: ["Anti-individuazione", "Camminare sull'acqua", "Cerchio magico", "Controincantesimo", "Forma gassosa", "Fortezza della mente", "Glifo di interdizione", "Intermittenza", "Lentezza", "Respirare sott'acqua", "Rimuovi maledizione", "Velocità", "Volare"],
    7: ["Controllare acqua", "Esilio", "Fabbricare", "Metamorfosi", "Pelle di pietra", "Santuario privato", "Scolpire pietra"],
    9: ["Animare oggetti", "Legame planare", "Passapareti", "Telecinesi"] } });
const animaMeccanica = { fonte: TASHA, ...compatta({
  nome: "Anima Meccanica", testo: "La magia ordinata di Mechanus: annulli la fortuna e la sfortuna, e dai una regola al caos.",
  per: {
    1: [...meccanica.per(1), ["Ripristino dell'equilibrio", "Reazione, quando una creatura che vedi entro 9 m sta per tirare un d20 con vantaggio o svantaggio: quel tiro diventa normale. Tante volte quanto il bonus di competenza per riposo lungo.",
      (L, X) => `Reazione, quando una creatura che vedi entro 9 m sta per tirare un d20 con vantaggio o svantaggio: quel tiro diventa normale. ${perRiposo(X.P)}`]],
    3: meccanica.per(3), 5: meccanica.per(5),
    6: [["Bastione della legge", "Azione, da 1 a 5 punti stregoneria: attorno a te, o a un'altra creatura che vedi entro 9 m, compare una barriera con 1d8 per ogni punto speso. Quando subisce danni, chi è protetto spende quanti di quei dadi vuole, li tira e toglie il totale. Dura fino al tuo riposo lungo, o finché non ne crei un'altra."]],
    7: meccanica.per(7), 9: meccanica.per(9),
    14: [["Trance dell'ordine", `Azione bonus: per 1 minuto nessuno può avere vantaggio ai tiri per colpire contro di te; e quando tiri tu un d20 per colpire, per una prova o per un tiro salvezza, un risultato di 9 o meno vale 10. ${poiCosta(5)}`]],
    18: [["Cavalleria meccanica", `Azione: spiriti dell'ordine riempiono un cubo di 9 m che parte da te. Ridanno fino a 100 punti ferita, divisi come vuoi tra chi ci sta dentro; aggiustano gli oggetti rovinati; fanno finire gli incantesimi fino al 6° livello su chi e su ciò che scegli. ${poiCosta(7)}`]],
  },
  prontiScelti: meccanica.prontiScelti, scelte: meccanica.scelte,
  risorse: (L, X) => [
    { k: "ripristinoEquilibrio", nome: "Ripristino dell'equilibrio", testo: "Reazione: un tiro senza vantaggio né svantaggio · riposo lungo", max: X.P, riposo: "lungo" },
    ...(L >= 14 ? [unaVolta("tranceOrdine", "Trance dell'ordine", "Azione bonus, 1 minuto; poi 5 punti stregoneria", 5)] : []),
    ...(L >= 18 ? [unaVolta("cavalleriaMeccanica", "Cavalleria meccanica", "Azione; poi 7 punti stregoneria", 7)] : [])],
}) };

const psionici = dallOrigine({ id: "psionici", nome: "Incantesimi psionici", scuole: "divinazione o ammaliamento", fissi: ["Scheggia della mente"],
  segno: "Decidi tu che cosa ti ha cambiato: un essere di un altro mondo, un parassita, un incubo che non se n'è mai andato…",
  nomi: { 1: ["Braccia di Hadar", "Sussurri dissonanti"], 3: ["Calmare emozioni", "Individuazione dei pensieri"], 5: ["Fame di Hadar", "Inviare"], 7: ["Evoca aberrazione", "Tentacoli neri"], 9: ["Legame telepatico", "Telecinesi"] },
  altri: { 1: ["Charme su persone", "Comprensione dei linguaggi", "Identificare", "Individuazione del magico", "Risata incontenibile", "Sonno", "Sortilegio"],
    3: ["Blocca persone", "Corona di follia", "Estasiare", "Localizzare oggetto", "Scudiscio mentale", "Suggestione", "Vedere invisibilità"],
    5: ["Chiaroveggenza", "Linguaggi"], 7: ["Confusione", "Dominare bestie", "Localizzare creatura", "Occhio arcano"],
    9: ["Blocca mostri", "Conoscenza delle leggende", "Contattare altri piani", "Costrizione", "Dominare persone", "Modificare memoria", "Scrutare"] } });
const telepatia = X => `${String(1.5 * almeno1(X.M.car)).replace(".", ",")} km`;
const menteAberrante = { fonte: TASHA, resiste: l => l >= 6 ? ["Psichico"] : [], ...compatta({
  nome: "Mente Aberrante", testo: "Qualcosa di alieno ti è entrato nella testa: parli nei pensieri degli altri e pieghi la carne e lo spazio.",
  per: {
    1: [...psionici.per(1), ["Conversazione telepatica", "Azione bonus: ti colleghi con la mente a una creatura entro 9 m, e per qualche minuto vi parlate a distanza.",
      (L, X) => `Azione bonus: ti colleghi con la mente a una creatura entro 9 m. Per ${L === 1 ? "1 minuto" : `${L} minuti`} vi parlate in silenzio fino a ${telepatia(X)} di distanza, in una lingua che capite tutti e due. Finisce prima se resti incapacitato o se ti colleghi con un'altra creatura.`]],
    3: psionici.per(3), 5: psionici.per(5),
    6: [["Stregoneria psionica", "I tuoi incantesimi psionici li lanci anche con i punti stregoneria: tanti quanto il livello dell'incantesimo, al posto dello slot.",
        L => `Da 1 a ${Math.min(5, Math.ceil(L / 2))} punti stregoneria, al posto dello slot: lanci un incantesimo psionico spendendo tanti punti quanto il suo livello. Così non servono componenti, a parte quelle materiali che l'incantesimo consuma.`],
      ["Difese psichiche", "Resisti ai danni psichici e hai vantaggio ai tiri salvezza per non essere affascinato o spaventato.",
        "Resistenza ai danni psichici, già segnata sulla scheda, e vantaggio ai tiri salvezza per non essere affascinato o spaventato."]],
    7: psionici.per(7), 9: psionici.per(9),
    14: [["Rivelazione della carne", "Azione bonus, da 1 a 4 punti stregoneria: il tuo corpo cambia per 10 minuti, e per ogni punto scegli un beneficio. Vedi le creature invisibili entro 18 m, se non sono dietro una copertura totale; oppure voli alla tua velocità e resti sospeso in aria; oppure nuoti al doppio della tua velocità e respiri sott'acqua; oppure passi da fessure di 2,5 cm e con 1,5 m di movimento ti liberi da legami non magici o da chi ti afferra."]],
    18: [["Implosione distorcente", "Azione: sparisci e ricompari entro 36 m, e lo spazio che lasci si chiude su chi ti stava vicino. Una volta per riposo lungo; poi costa 5 punti stregoneria.",
      (L, X) => `Azione: ti teletrasporti in un posto libero che vedi entro 36 m. Chi è entro 9 m da dove eri fa un tiro salvezza su Forza CD ${cdDi(X, "car")}: se fallisce subisce 3d10 danni da forza ed è tirato verso quel punto, se riesce subisce la metà e resta dov'è. ${poiCosta(5)}`]],
  },
  prontiScelti: psionici.prontiScelti, scelte: psionici.scelte,
  risorse: L => L >= 18 ? [unaVolta("implosione", "Implosione distorcente", "Azione; poi 5 punti stregoneria", 5)] : [],
}) };

export const STREGONE = { "magia-selvaggia": magiaSelvaggia, "anima-meccanica": animaMeccanica, "mente-aberrante": menteAberrante };
