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
