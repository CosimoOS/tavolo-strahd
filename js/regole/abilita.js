/* Le sei caratteristiche e le diciotto abilità: i loro nomi, e quale caratteristica usa ogni abilità.
   Stanno da sole perché servono sia al calcolo della scheda (base.js) sia all'elenco delle cose che un effetto può cambiare (modifiche.js). */
export const AB = ["for", "des", "cos", "int", "sag", "car"];
export const ABN = { for: "For", des: "Des", cos: "Cos", int: "Int", sag: "Sag", car: "Car" };
export const ABL = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
export const SK = ["Acrobazia:des", "Addestrare animali:sag", "Arcano:int", "Atletica:for", "Furtività:des", "Indagare:int",
  "Inganno:car", "Intimidire:car", "Intrattenere:car", "Intuizione:sag", "Medicina:sag", "Natura:int", "Percezione:sag",
  "Persuasione:car", "Rapidità di mano:des", "Religione:int", "Sopravvivenza:sag", "Storia:int"].map(s => s.split(":"));
