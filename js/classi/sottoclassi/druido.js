/* I circoli del druido: tutti quelli dei manuali del gruppo (Manuale del Giocatore e Calderone di Tasha), più i due della
   Guida di Xanathar, che il gruppo non ha dato: scritti a memoria delle regole, il master li controlli prima di usarli.
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/druido.test.js. */
import { compatta, scelta } from "../comune.js";

const cd = X => 8 + X.P + X.M.sag, colpire = X => `${X.P + X.M.sag >= 0 ? "+" : ""}${X.P + X.M.sag}`;
const sagMin1 = X => Math.max(1, X.M.sag);
const volte = n => n === 1 ? "una volta" : `${n} volte`;

/** I territori del Circolo della Terra, ognuno con i suoi incantesimi: due al 3°, 5°, 7° e 9° livello da druido. */
export const TERRITORI = [
  ["artico", "Artico", ["Blocca persone", "Crescita spinosa", "Tempesta di nevischio", "Lentezza", "Libertà di movimento", "Tempesta di ghiaccio", "Comunione con la natura", "Cono di freddo"]],
  ["costa", "Costa", ["Immagine speculare", "Passo velato", "Respirare sott'acqua", "Camminare sull'acqua", "Controllare acqua", "Libertà di movimento", "Evoca elementale", "Scrutare"]],
  ["deserto", "Deserto", ["Sfocatura", "Silenzio", "Creare cibo e acqua", "Protezione dall'energia", "Inaridire", "Terreno illusorio", "Piaga degli insetti", "Muro di pietra"]],
  ["foresta", "Foresta", ["Pelle di corteccia", "Movimenti del ragno", "Invocare il fulmine", "Crescita vegetale", "Divinazione", "Libertà di movimento", "Comunione con la natura", "Passo arboreo"]],
  ["montagna", "Montagna", ["Movimenti del ragno", "Crescita spinosa", "Fulmine", "Fondersi nella pietra", "Scolpire pietra", "Pelle di pietra", "Passapareti", "Muro di pietra"]],
  ["palude", "Palude", ["Oscurità", "Freccia acida", "Camminare sull'acqua", "Nube maleodorante", "Libertà di movimento", "Localizzare creatura", "Piaga degli insetti", "Scrutare"]],
  ["prateria", "Prateria", ["Invisibilità", "Passare senza tracce", "Luce diurna", "Velocità", "Divinazione", "Libertà di movimento", "Sogno", "Piaga degli insetti"]],
  ["underdark", "Underdark", ["Movimenti del ragno", "Ragnatela", "Forma gassosa", "Nube maleodorante", "Invisibilità superiore", "Scolpire pietra", "Nube mortale", "Piaga degli insetti"]],
].map(([id, nome, incantesimi]) => ({ id, nome, incantesimi }));
const territorioDi = S => TERRITORI.find(t => t.id === scelta(S || {}, "territorio"));
const delTerritorio = (L, S) => { const t = territorioDi(S); return t && L >= 3 ? t.incantesimi.slice(0, 2 * Math.min(4, Math.floor((L - 1) / 2))) : []; };

/** Fino a che grado di sfida ci si trasforma: da druido, o da druido della Luna. */
export const gradoForma = (L, luna) => luna ? String(Math.max(1, Math.floor(L / 3))) : L >= 8 ? "1" : L >= 4 ? "1/2" : "1/4";

export const CIRCOLI = {
  terra: { fonte: "Manuale del Giocatore", trucchettiInPiu: () => 1, incantesimiPronti: delTerritorio, ...compatta({
    nome: "Circolo della Terra", testo: "Custodi degli antichi saperi: un trucchetto in più, slot che tornano con un riposo breve e gli incantesimi della terra in cui ti sei formato.",
    per: {
      2: [["Un trucchetto in più", "Scegli un altro trucchetto da druido.", null],
        ["Recupero naturale", "Una volta al giorno, durante un riposo breve, recuperi slot per un totale di livelli pari a metà del tuo livello da druido (per eccesso), nessuno dal 6° in su.",
          L => `Una volta per riposo lungo, durante un riposo breve: recuperi slot già spesi per un totale di ${Math.ceil(L / 2)} ${Math.ceil(L / 2) === 1 ? "livello" : "livelli"}, nessuno dal 6° in su.`]],
      3: [["Incantesimi del circolo", "Scegli la terra in cui sei diventato druido: due suoi incantesimi restano sempre pronti, e altri due arrivano al 5°, al 7° e al 9° livello.",
        (L, X, S) => { const t = territorioDi(S); return t ? `${t.nome}. Sempre pronti, senza contare tra i preparati: ${delTerritorio(L, S).join(", ")}.` : "Devi ancora scegliere il tuo territorio: i suoi incantesimi restano sempre pronti."; }]],
      6: [["Andatura sul territorio", "Il terreno difficile non magico non ti rallenta e le piante non ti feriscono; vantaggio ai tiri salvezza contro le piante create con la magia."]],
      10: [["Protezione della natura", "Elementali e folletti non possono affascinarti né spaventarti; sei immune a veleni e malattie."]],
      14: [["Santuario della natura", "Bestie e vegetali devono superare un tiro salvezza su Saggezza per attaccarti.", (L, X) => `Una bestia o un vegetale che ti attacca fa prima un tiro salvezza su Saggezza CD ${cd(X)}: se fallisce deve scegliere un altro bersaglio o manca. Se riesce, è immune per 24 ore.`]],
    },
    scelte: l => l === 3 ? [{ id: "territorio", titolo: "In quale terra sei diventato druido?", opzioni: TERRITORI.map(t => ({ id: t.id, nome: t.nome, testo: `${t.incantesimi.slice(0, 2).join(" e ")}; poi ${t.incantesimi.slice(2).join(", ")}.` })) }] : [],
    risorse: L => [{ k: "recuperoNaturale", nome: "Recupero naturale", testo: `Durante un riposo breve: slot per ${Math.ceil(L / 2)} ${Math.ceil(L / 2) === 1 ? "livello" : "livelli"} in tutto · riposo lungo`, max: 1, riposo: "lungo" }],
  }) },

  luna: { fonte: "Manuale del Giocatore", ...compatta({
    nome: "Circolo della Luna", testo: "I mutaforma: ti trasformi in un attimo, in bestie più forti, e in forma di bestia ti curi con gli slot.",
    per: {
      2: [["Forma selvatica da combattimento", "Ti trasformi con l'azione bonus. Da bestia, con l'azione bonus spendi uno slot e recuperi 1d8 PF per livello dello slot."],
        ["Forme del circolo", "Puoi diventare bestie con grado di sfida fino a 1; dal 6° livello, fino a un terzo del tuo livello da druido.", L => `Le bestie in cui ti trasformi possono avere grado di sfida fino a ${gradoForma(L, true)}${L < 8 ? ` (senza ${L < 4 ? "velocità di nuoto e di volo" : "velocità di volo"})` : ""}.`]],
      6: [["Colpo primordiale", "Da bestia i tuoi attacchi contano come magici contro resistenze e immunità."]],
      10: [["Forma selvatica elementale", "Spendendo insieme due usi di Forma selvatica diventi un elementale dell'acqua, dell'aria, del fuoco o della terra."]],
      14: [["Mille forme", "Lanci Alterare se stesso quante volte vuoi, senza slot."]],
    },
  }) },

  spore: { fonte: "Calderone di Tasha", ...compatta({
    nome: "Circolo delle Spore", testo: "La vita che nasce dalla morte: funghi e spore che feriscono chi ti sta vicino e rianimano i caduti.",
    pronti: { 2: ["Tocco gelido"], 3: ["Cecità/Sordità", "Riposo inviolato"], 5: ["Animare morti", "Forma gassosa"], 7: ["Confusione", "Inaridire"], 9: ["Contagio", "Nube mortale"] },
    per: {
      2: [["Incantesimi del circolo", "Conosci il trucchetto Tocco gelido; dal 3° livello altri incantesimi restano sempre pronti senza contare tra i preparati."],
        ["Alone di spore", "Reazione: una creatura che si muove o comincia il turno entro 3 m da te, tiro salvezza su Costituzione o 1d4 danni necrotici.",
          (L, X) => `Reazione: una creatura che vedi e che entra o comincia il turno entro 3 m da te fa un tiro salvezza su Costituzione CD ${cd(X)}, o subisce 1d${L >= 14 ? 10 : L >= 10 ? 8 : L >= 6 ? 6 : 4} danni necrotici.`],
        ["Entità simbiotica", "Azione e un uso di Forma selvatica: PF temporanei, un Alone di spore più forte e danni in più in mischia, per 10 minuti.",
          L => `Azione e un uso di Forma selvatica, per 10 minuti: ${4 * L} PF temporanei; l'Alone di spore tira i danni due volte e li somma; i tuoi attacchi con armi da mischia fanno +1d6 danni necrotici. Finisce se perdi quei PF temporanei.`]],
      6: [["Alone di spore: 1d6", "Il danno dell'Alone cresce.", null],
        ["Infestazione fungina", "Reazione: una bestia o un umanoide Piccolo o Medio che muore entro 3 m si rialza come zombi con 1 PF per 1 ora.",
          (L, X) => `Reazione, ${volte(sagMin1(X))} per riposo lungo: una bestia o un umanoide Piccolo o Medio che muore entro 3 m si rialza come zombi con 1 PF. Agisce subito dopo di te, ti obbedisce e può solo attaccare; dopo 1 ora crolla.`]],
      10: [["Alone di spore: 1d8", "Il danno dell'Alone cresce.", null],
        ["Diffusione di spore", "Con Entità simbiotica attiva, azione bonus: un cubo di spore di 3 m entro 9 m, per 1 minuto, fa i danni dell'Alone a chi ci entra o ci comincia il turno. Intanto non usi l'Alone."]],
      14: [["Alone di spore: 1d10", "Il danno dell'Alone cresce.", null],
        ["Corpo fungino", "Non puoi essere accecato, assordato, spaventato o avvelenato, e i critici contro di te contano come colpi normali (tranne quando sei incapacitato)."]],
    },
    risorse: (l, X) => l >= 6 ? [{ k: "infestazione", nome: "Infestazione fungina", testo: "Reazione: chi muore entro 3 m si rialza come zombi · riposo lungo", max: sagMin1(X), riposo: "lungo" }] : [],
    extraDanni: () => [{ id: "simbiotica", nome: "Entità simbiotica", mischia: true, parti: [{ n: 1, f: 6, t: "necrotici" }], nota: "mentre Entità simbiotica è attiva" }],
  }) },

  stelle: { fonte: "Calderone di Tasha", ...compatta({
    nome: "Circolo delle Stelle", testo: "Il cielo come guida: una carta delle stelle, una forma luminosa e presagi che aiutano o ostacolano.",
    pronti: { 2: ["Guida", "Dardo tracciante"] },
    per: {
      2: [["Carta celeste", "Una mappa del cielo che ti fa da focus: con lei conosci Guida, Dardo tracciante è sempre pronto e alcune volte al giorno lo lanci senza slot.",
          (L, X) => `La mappa ti fa da focus. Finché la tieni conosci Guida e Dardo tracciante è sempre pronto: lo lanci senza slot ${volte(X.P)} per riposo lungo. Se la perdi, con 1 ora di cerimonia ne crei un'altra.`],
        ["Forma siderale", "Azione bonus e un uso di Forma selvatica: per 10 minuti il tuo corpo brilla come il cielo stellato e scegli una costellazione: Arciere, Calice o Drago.",
          (L, X) => { const d = `${L >= 10 ? 2 : 1}d8 ${X.M.sag >= 0 ? "+" : "−"} ${Math.abs(X.M.sag)}`;
            return `Azione bonus e un uso di Forma selvatica, per 10 minuti. Arciere: subito, e poi con l'azione bonus, attacco con incantesimo ${colpire(X)} entro 18 m per ${d} danni radianti. Calice: quando curi con uno slot, tu o una creatura entro 9 m recuperate ${d} PF. Drago: a prove di Intelligenza e Saggezza e ai tiri su Costituzione per la concentrazione, un 9 o meno sul d20 vale 10${L >= 10 ? "; e voli a 6 m" : ""}.`; }]],
      6: [["Profezia cosmica", "Dopo ogni riposo lungo tiri un dado: finché non riposi puoi aggiungere (pari) o togliere (dispari) 1d6 al tiro di una creatura entro 9 m, con la reazione.",
        (L, X) => `Dopo ogni riposo lungo tira un dado. Pari, Fortuna: con la reazione aggiungi 1d6 al tiro per colpire, alla prova o al tiro salvezza di una creatura entro 9 m. Dispari, Sventura: ne togli 1d6. ${volte(X.P).replace(/^./, c => c.toUpperCase())} per riposo lungo.`]],
      10: [["Costellazioni scintillanti", "Arciere e Calice passano a 2d8, il Drago ti fa volare a 6 m, e a ogni inizio turno puoi cambiare costellazione."]],
      14: [["Manto di stelle", "Nella Forma siderale resisti ai danni contundenti, perforanti e taglienti."]],
    },
    risorse: (l, X) => [{ k: "dardoStelle", nome: "Dardo tracciante senza slot", testo: "Con la Carta celeste in mano · riposo lungo", max: X.P, riposo: "lungo" },
      ...(l >= 6 ? [{ k: "presagioCosmico", nome: "Profezia cosmica", testo: "Reazione: ±1d6 al tiro di una creatura entro 9 m · riposo lungo", max: X.P, riposo: "lungo" }] : [])],
  }) },

  fiamma: { fonte: "Calderone di Tasha", ...compatta({
    nome: "Circolo della Fiamma", testo: "Il fuoco che distrugge e fa rinascere: uno spirito di fiamma combatte e ti sposta sul campo.",
    pronti: { 2: ["Cura ferite", "Mani brucianti"], 3: ["Raggio rovente", "Sfera infuocata"], 5: ["Crescita vegetale", "Rinascita"], 7: ["Aura di vita", "Scudo di fuoco"], 9: ["Colpo infuocato", "Cura ferite di massa"] },
    per: {
      2: [["Incantesimi del circolo", "Cura ferite e Mani brucianti restano sempre pronti senza contare tra i preparati; altri due arrivano al 3°, 5°, 7° e 9° livello."],
        ["Spirito della Fiamma", "Azione e un uso di Forma selvatica: evochi per 1 ora uno spirito di fuoco che combatte per te e teletrasporta chi gli sta vicino.",
          (L, X) => `Azione e un uso di Forma selvatica: lo spirito compare entro 9 m per 1 ora, e chi è entro 3 m da lui fa un tiro salvezza su Destrezza CD ${cd(X)} o subisce 2d6 danni da fuoco. CA 13, ${5 + 5 * L} PF, vola a 9 m. Agisce subito dopo di te e, se non gli dai un ordine con l'azione bonus, schiva soltanto. Fiamma: ${colpire(X)} entro 18 m, 1d6 + ${X.P} da fuoco. Teletrasporto: lui e chi vuole entro 1,5 m si spostano di 4,5 m, e chi resta lì vicino, se fallisce lo stesso tiro, subisce 1d6 + ${X.P} da fuoco.`]],
      6: [["Legame migliorato", "Con lo spirito evocato: +1d8 a un tiro dei tuoi incantesimi che curano o fanno danni da fuoco, e puoi lanciare incantesimi come se partissero da lui."]],
      10: [["Fiamme cauterizzanti", "Quando una creatura muore vicino a te o allo spirito resta una fiamma: chi ci passa puoi curarlo o bruciarlo con la reazione.",
        (L, X) => `Quando una creatura Piccola o più grande muore entro 9 m da te o dallo spirito, lì resta una fiamma per 1 minuto. Con la reazione, quando qualcuno ci entra, la spegni e lo curi o lo bruci: 2d10 + ${X.M.sag}. ${volte(X.P).replace(/^./, c => c.toUpperCase())} per riposo lungo.`]],
      14: [["Recupero ardente", "Se scendi a 0 PF con lo spirito entro 36 m, lui si spegne e tu torni con metà dei PF massimi e ti rialzi. Una volta per riposo lungo."]],
    },
    risorse: (l, X) => [...(l >= 10 ? [{ k: "fiammeSpettrali", nome: "Fiamme cauterizzanti", testo: "Reazione: curi o bruci chi entra nella fiamma · riposo lungo", max: X.P, riposo: "lungo" }] : []),
      ...(l >= 14 ? [{ k: "fiammaVitale", nome: "Recupero ardente", testo: "A 0 PF: lo spirito si spegne e torni con metà PF · riposo lungo", max: 1, riposo: "lungo" }] : [])],
  }) },

  sogni: { fonte: "Guida di Xanathar (da controllare con il master)", ...compatta({
    nome: "Circolo dei Sogni", testo: "Legati alla Selva Fatata: curi a distanza, proteggi i riposi e passi da un luogo all'altro. Dalla Guida di Xanathar: chiedi al master.",
    per: {
      2: [["Balsamo della corte d'estate", "Una riserva di d6, uno per livello da druido: con l'azione bonus curi una creatura entro 36 m, che riceve anche PF temporanei.",
        L => `Azione bonus: una creatura entro 36 m recupera i PF di fino a ${Math.max(1, Math.floor(L / 2))}d6 presi dalla tua riserva di ${L}d6, più 1 PF temporaneo per ogni dado speso. La riserva torna con un riposo lungo.`]],
      6: [["Focolare di luna e ombra", "Durante un riposo, entro 9 m da un punto che tocchi, tu e gli alleati avete +5 a Furtività e Percezione e le luci non si vedono da fuori."]],
      10: [["Sentieri nascosti", "Azione bonus: ti teletrasporti fino a 18 m; oppure, con un'azione, teletrasporti fino a 9 m una creatura consenziente che tocchi.",
        (L, X) => `Azione bonus: ti teletrasporti fino a 18 m in un punto che vedi; oppure, con un'azione, sposti fino a 9 m una creatura consenziente che tocchi. ${volte(sagMin1(X)).replace(/^./, c => c.toUpperCase())} per riposo lungo.`]],
      14: [["Viandante dei sogni", "Dopo un riposo breve lanci senza slot Sogno, Scrutare o Cerchio di teletrasporto (verso l'ultimo posto in cui hai fatto un riposo lungo). Una volta per riposo lungo."]],
    },
    riserva: L => ({ k: "balsamo", nome: "Balsamo della corte d'estate (d6)", testo: `Azione bonus: curi entro 36 m, fino a ${Math.max(1, Math.floor(L / 2))}d6 alla volta · riposo lungo`, max: L, riposo: "lungo" }),
    risorse: (l, X) => [...(l >= 10 ? [{ k: "sentieri", nome: "Sentieri nascosti", testo: "Azione bonus: teletrasporto di 18 m · riposo lungo", max: sagMin1(X), riposo: "lungo" }] : []),
      ...(l >= 14 ? [{ k: "viandante", nome: "Viandante dei sogni", testo: "Sogno, Scrutare o Cerchio di teletrasporto senza slot · riposo lungo", max: 1, riposo: "lungo" }] : [])],
  }) },

  pastore: { fonte: "Guida di Xanathar (da controllare con il master)", ...compatta({
    nome: "Circolo del Pastore", testo: "Amici delle bestie e dei folletti: spiriti totem che proteggono il gruppo ed evocazioni più robuste. Dalla Guida di Xanathar: chiedi al master.",
    per: {
      2: [["Linguaggio dei boschi", "Parli Silvano; le bestie capiscono le tue parole e tu i loro versi."],
        ["Spirito totem", "Azione bonus: per 1 minuto uno spirito d'orso, di falco o di unicorno aiuta chi è entro 9 m da lui.",
          L => `Azione bonus, una volta per riposo breve: per 1 minuto uno spirito entro 18 m aiuta chi è entro 9 m da lui; con l'azione bonus lo sposti di 18 m. Orso: ${5 + L} PF temporanei e vantaggio a prove e tiri salvezza su Forza. Falco: con la reazione dai vantaggio a un attacco contro chi è nell'aura; vantaggio a Percezione. Unicorno: quando curi con uno slot, tutti quelli che scegli nell'aura recuperano ${L} PF.`]],
      6: [["Evocatore possente", "Le bestie e i folletti che evochi hanno 2 PF in più per dado vita e i loro attacchi naturali sono magici."]],
      10: [["Spirito guardiano", "Le bestie e i folletti evocati che finiscono il turno nell'aura del totem recuperano PF.", L => `Le bestie e i folletti che hai evocato e che finiscono il turno nell'aura del totem recuperano ${Math.floor(L / 2)} PF.`]],
      14: [["Evocazione fedele", "Se scendi a 0 PF o vieni incapacitato, quattro bestie di grado di sfida 2 o inferiore compaiono a proteggerti per 1 ora. Una volta per riposo lungo."]],
    },
    risorse: l => [{ k: "totem", nome: "Spirito totem", testo: "Azione bonus: orso, falco o unicorno per 1 minuto · riposo breve", max: 1, riposo: "breve" },
      ...(l >= 14 ? [{ k: "evocazioneFedele", nome: "Evocazione fedele", testo: "A 0 PF: quattro bestie ti proteggono · riposo lungo", max: 1, riposo: "lungo" }] : [])],
  }) },
};
