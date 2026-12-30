/* Le classi disponibili. Per una classe nuova: un file qui accanto e una riga in questo elenco.
   L'ordine è quello in cui compaiono nella creazione del personaggio; il seguace resta in fondo (non si crea da lì). */
import artefice from "./artefice.js";
import barbaro from "./barbaro.js";
import bardo from "./bardo.js";
import chierico from "./chierico.js";
import druido from "./druido.js";
import guerriero from "./guerriero.js";
import ladro from "./ladro.js";
import mago from "./mago.js";
import monaco from "./monaco.js";
import paladino from "./paladino.js";
import ranger from "./ranger.js";
import stregone from "./stregone.js";
import warlock from "./warlock.js";
import seguaceGuerriero from "./seguace-guerriero.js";

export const CLASSI = { artefice, barbaro, bardo, chierico, druido, guerriero, ladro, mago, monaco, paladino, ranger, stregone, warlock, "seguace-guerriero": seguaceGuerriero };
