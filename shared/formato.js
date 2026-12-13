const MARCAS = [
  { abre: "*", cierra: "*", tipo: "negrita" },
  { abre: '"', cierra: '"', tipo: "resalte" },
  { abre: "“", cierra: "”", tipo: "resalte" },
  { abre: "_", cierra: "_", tipo: "cursiva" },
  { abre: "~", cierra: "~", tipo: "tachado" },
];

/** Parte un mensaje en texto, negrita, resalte, cursiva o tachado. */
export function partesFormato(texto) {
  const fuente = String(texto ?? "");
  const partes = [];
  let plano = "";
  let i = 0;
  const soltar = () => {
    if (!plano) return;
    partes.push({ tipo: "texto", texto: plano });
    plano = "";
  };
  while (i < fuente.length) {
    const marca = MARCAS.find((item) => fuente.startsWith(item.abre, i));
    if (!marca) {
      plano += fuente[i];
      i += 1;
      continue;
    }
    const desde = i + marca.abre.length;
    const fin = fuente.indexOf(marca.cierra, desde);
    const cuerpo = fin === -1 ? "" : fuente.slice(desde, fin);
    if (fin === -1 || !cuerpo.trim() || cuerpo !== cuerpo.trim() || cuerpo.includes("\n")) {
      plano += fuente[i];
      i += 1;
      continue;
    }
    soltar();
    partes.push({ tipo: marca.tipo, texto: cuerpo });
    i = fin + marca.cierra.length;
  }
  soltar();
  return partes;
}

export function textoPlano(texto) {
  return partesFormato(texto)
    .map((parte) => parte.texto)
    .join("");
}

/** Uno a tres emojis, sin letras: se pegan grandes, como en un mensajero. */
export function esSoloEmoji(texto) {
  const limpio = String(texto ?? "").trim();
  if (!limpio || typeof Intl.Segmenter !== "function") return false;
  const partes = [...new Intl.Segmenter("es", { granularity: "grapheme" }).segment(limpio)]
    .map((item) => item.segment)
    .filter((item) => item.trim());
  if (!partes.length || partes.length > 3) return false;
  return partes.every((parte) => /\p{Extended_Pictographic}/u.test(parte));
}
