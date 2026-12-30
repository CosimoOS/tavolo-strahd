/* Le sei caratteristiche e le diciotto abilità: i loro nomi, e quale caratteristica usa ogni abilità.
   Stanno da sole perché servono sia al calcolo della scheda (base.js) sia all'elenco delle cose che un effetto può cambiare (modifiche.js). */
export const AB = ["for", "des", "cos", "int", "sag", "car"];
export const ABN = { for: "For", des: "Des", cos: "Cos", int: "Int", sag: "Sag", car: "Car" };
export const ABL = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
export const SK = ["Acrobazia:des", "Addestrare animali:sag", "Arcano:int", "Atletica:for", "Furtività:des", "Indagare:int",
  "Inganno:car", "Intimidire:car", "Intrattenere:car", "Intuizione:sag", "Medicina:sag", "Natura:int", "Percezione:sag",
  "Persuasione:car", "Rapidità di mano:des", "Religione:int", "Sopravvivenza:sag", "Storia:int"].map(s => s.split(":"));

/* A che cosa serve ognuna, detto a chi gioca da poco: si legge scegliendola (js/creazioneGuidata.js) e nella sua pagina sulla scheda (js/cose/numero.js) */
export const SERVE = {
  "Acrobazia": "Restare in piedi dove si cade: corde tese, ghiaccio, capriole.",
  "Addestrare animali": "Calmare una bestia, capire che cosa vuole, tenere una cavalcatura spaventata.",
  "Arcano": "Sapere di magia: incantesimi, simboli, oggetti incantati, altri piani.",
  "Atletica": "Arrampicarsi, saltare, nuotare, afferrare o spingere qualcuno.",
  "Furtività": "Muoversi senza farsi vedere né sentire.",
  "Indagare": "Cercare indizi e metterli insieme: una trappola, una porta segreta, un delitto.",
  "Inganno": "Mentire senza farsi scoprire, a parole o con un travestimento.",
  "Intimidire": "Ottenere qualcosa con le minacce, o anche solo con la presenza.",
  "Intrattenere": "Musica, danza, racconti: tenere in pugno un pubblico.",
  "Intuizione": "Capire se qualcuno mente, e che cosa ha davvero in mente.",
  "Medicina": "Salvare chi sta morendo, riconoscere una malattia o la causa di una morte.",
  "Natura": "Sapere di piante, animali, terreni e stagioni.",
  "Percezione": "Accorgersi di quello che c'è: un rumore, un odore, chi si nasconde.",
  "Persuasione": "Convincere con il garbo: trattare, chiedere un favore, calmare gli animi.",
  "Rapidità di mano": "Borseggiare, nascondersi qualcosa addosso, fare un gioco di prestigio.",
  "Religione": "Sapere di divinità, riti, simboli sacri e culti segreti.",
  "Sopravvivenza": "Seguire tracce, cacciare, orientarsi, prevedere il tempo.",
  "Storia": "Sapere del passato: regni, guerre, casate, leggende.",
};
export const SERVE_TS = {
  for: "Per non farsi spingere, buttare a terra o stringere.",
  des: "Per togliersi in tempo da un'esplosione, una fiammata, una trappola.",
  cos: "Per reggere veleni e malattie, e per non perdere la concentrazione.",
  int: "Per difendere la mente da chi vuole confonderla o svuotarla.",
  sag: "Per resistere alla paura, al fascino e a chi comanda la volontà.",
  car: "Per restare padroni di sé: possessioni, esili su un altro piano.",
};
