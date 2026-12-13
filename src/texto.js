import { partesFormato } from "../shared/formato.js";
import { el } from "./dom.js";

export function nodoTexto(escrito) {
  const nodo = el("p", { class: "texto" });
  for (const parte of partesFormato(escrito)) {
    if (parte.tipo === "negrita") nodo.append(el("strong", { text: parte.texto }));
    else if (parte.tipo === "resalte") nodo.append(el("mark", { class: "resalte", text: parte.texto }));
    else if (parte.tipo === "cursiva") nodo.append(el("em", { text: parte.texto }));
    else if (parte.tipo === "tachado") nodo.append(el("s", { text: parte.texto }));
    else nodo.append(parte.texto);
  }
  return nodo;
}
