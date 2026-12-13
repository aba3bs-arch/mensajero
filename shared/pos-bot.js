import { TUTORIALES_POS } from "./tutoriales-pos.js";

const SALUDO =
  "Pregúntame cómo se usa el POS de Las 3B. Puedo explicar cómo cobrar, el corte de caja, el PIN, los turnos, el alta, la baja, el cambio de tienda, el cubre turnos, CEDIS, las compras, el checador y un negativo. Respondo con las guías del punto de venta. No veo las ventas ni la caja.";

const SIN_RESPUESTA =
  "Eso no está en los tutoriales del POS que tengo. Pregúntame por cobrar, el corte, servicios, venta en ruta, el PIN, turnos, empleados, cubre turnos, CEDIS, compras o un negativo. En el POS abre el menú Tutorial.";

export const SUGERENCIAS = [
  { id: "cobrar", texto: "¿Cómo cobro?" },
  { id: "corte", texto: "Corte de caja" },
  { id: "acceso", texto: "Mi PIN" },
  { id: "baja", texto: "Dar de baja" },
  { id: "cubre", texto: "Cubre turno" },
  { id: "negativos", texto: "Negativo" },
];

const TEMAS = [
  {
    id: "cobrar",
    claves: [
      "cobrar",
      "como cobro",
      "como cobrar",
      "vender",
      "mostrador",
      "escanear",
      "codigo de barras",
      "finalizar venta",
      "monto exacto",
      "favorito",
      "favoritos",
      "tarjeta",
      "efectivo",
      "dolar",
      "dolares",
      "cambio",
    ],
    respuesta: [
      "Para cobrar en el mostrador:",
      "1. Entra con tu PIN y revisa que arriba diga tu tienda.",
      "2. Abre Ventas.",
      "3. Escanea el código, busca el nombre o toca un favorito.",
      "4. Ajusta la cantidad. Si sobra una línea, quítala.",
      "5. Toca Cobrar. En efectivo elige pesos o dólares; Monto exacto o el billete, y el POS dice el cambio. En tarjeta cobra en la terminal y luego confirma aquí.",
      "6. Toca Finalizar venta. Antes de eso puedes volver y corregir el carrito.",
    ].join("\n"),
  },
  {
    id: "corte",
    claves: ["corte de caja", "corte", "arqueo", "cerrar el turno", "contar el dinero", "efectivo neto"],
    respuesta: [
      "El corte es uno por tienda, fecha y turno. El cajero corta su turno, no el del otro.",
      "1. Abre Corte de caja.",
      "2. Confirma tienda, turno (diurno o nocturno) y fecha. El nocturno usa el día en que empezó ese turno.",
      "3. Revisa lo que el sistema espera: ventas, tickets, cancelaciones y efectivo neto.",
      "4. Cuenta el dinero y escríbelo en Arqueo de efectivo. Si sobra o falta, avisa. No inventes el número.",
      "5. Guarda el corte. Si ya existe, no hagas otro: Corregir corte solo si te lo indica el encargado.",
      "La guía con imágenes está en Tutorial → Cómo cerrar el corte de caja.",
    ].join("\n"),
  },
  {
    id: "acceso",
    claves: [
      "mi pin",
      "el pin",
      "pin no",
      "no funciona el pin",
      "no puedo entrar",
      "primer acceso",
      "iniciar sesion",
      "tienda incorrecta",
      "pin de otra tienda",
      "liberar equipo",
    ],
    respuesta: [
      "Entras con tu PIN. No lo compartas. Arriba debe decir tu tienda; si no, avisa antes de vender.",
      "Si el PIN no entra: confirma que este equipo esté en tu sucursal. Un PIN de otra tienda no pasa hasta que el admin te mueva o cambies la tienda fijada.",
      "Si el equipo se quedó trabado, en Usuarios el admin puede pulsar Liberar equipo.",
      "Solo el administrador crea el PIN, en Usuarios.",
    ].join("\n"),
  },
  {
    id: "turnos",
    claves: ["turno diurno", "turno nocturno", "diurno", "nocturno", "turno incorrecto", "horario", "12 horas"],
    respuesta: [
      "La tienda trabaja turnos de 12 horas: Diurno y Nocturno.",
      "El cajero diurno no entra en el nocturno, y al revés. Si ves turno incorrecto, revisen en Usuarios qué turno tienes.",
      "Cada venta queda en el turno activo. El corte solo suma ese turno.",
      "El administrador cambia los horarios en Configuración → Turnos de caja.",
    ].join("\n"),
  },
  {
    id: "alta",
    claves: ["dar de alta", "alta de empleado", "nuevo empleado", "anadir empleado", "añadir empleado"],
    respuesta: [
      "Alta es una persona nueva. Si ya tuvo baja, no crees otro usuario: usa reingreso.",
      "En Usuarios (administrador): nombre, PIN, sucursal, rol y turno → Añadir empleado. Con ese PIN ya entra.",
      "En RH ABA3B (gerente o admin): + Alta de empleado → Registrar alta. Si va a cobrar, el admin igual le crea el PIN en Usuarios.",
    ].join("\n"),
  },
  {
    id: "reingreso",
    claves: ["reingresar", "reingreso", "ya tuvo baja", "inactivos"],
    respuesta: [
      "Reingreso es alguien que ya tuvo baja. No crees un usuario duplicado.",
      "En Usuarios abre Cómo reingresar, elige el nombre dado de baja y pulsa Reingresar alta.",
      "O en RH ABA3B → Inactivos / bajas → Reingresar alta.",
      "Si está marcado como no recontratable, hace falta el PUN del administrador principal.",
      "Vuelve a nómina, turnos y Usuarios, y puede entrar con su PIN.",
    ].join("\n"),
  },
  {
    id: "tienda",
    claves: ["cambiar de tienda", "cambio de tienda", "otra sucursal", "mover empleado"],
    respuesta: [
      "Lo hace el administrador en Usuarios, o el gerente en RH ABA3B.",
      "En Usuarios: Cómo cambiar de tienda → nombre y tienda destino → Cambiar de tienda. También se puede en la columna Sucursal.",
      "Hay máximo 2 empleados de tienda activos por sucursal. Los indirectos y MAIN no se mueven.",
      "El PIN pasa a la tienda nueva. Si no puede entrar, Liberar equipo en Usuarios.",
    ].join("\n"),
  },
  {
    id: "baja",
    claves: ["dar de baja", "baja de empleado", "ya no entra", "confirmar baja"],
    respuesta: [
      "No borres el usuario: la baja guarda el historial y permite reingreso.",
      "En Usuarios: Cómo dar de baja un empleado → elige el nombre → Dar de baja → motivo, fecha y si puede reingresar → Confirmar baja.",
      "O en RH ABA3B → Activos → Dar de baja.",
      "Ese PIN ya no entra y sale de nómina y turnos. El expediente queda en Inactivos / bajas.",
    ].join("\n"),
  },
  {
    id: "checador",
    claves: ["checador", "reloj", "checar entrada", "checar salida", "entrada o salida"],
    respuesta: [
      "Para checar:",
      "1. Abre Checador → Reloj empleados.",
      "2. Escribe el PIN de la tienda y Continuar.",
      "3. Confirma Entrada o Salida.",
      "Fuera de horario pide PIN de administrador. Si es cubre turno, pide el PIN de cubre más nombre y teléfono.",
      "La guía está en Tutorial → Reloj checador de empleados.",
    ].join("\n"),
  },
  {
    id: "cubre",
    claves: ["cubre turno", "cubre turnos", "cubreturno", "pin temporal", "pin movil", "portal ct"],
    respuesta: [
      "Hay tres PIN distintos: el móvil (celular del cubre), el temporal (caja ese día) y el de la tienda.",
      "Para pedir un cubre: Plan horario → día de descanso → Pedir CT → elige uno en verde y envía.",
      "Cuando acepta, nace el PIN temporal de esa tienda y ese día. El admin no lo inventa.",
      "El PIN móvil lo genera el admin o RH en el perfil (Generar PIN móvil) y solo sirve en el celular del cubre.",
      "El cubre puede ver un negativo, pero no abona ni liquida. Eso lo hace el cajero al recibir el turno.",
    ].join("\n"),
  },
  {
    id: "cedis",
    claves: ["cedis", "bodega", "salida a tienda"],
    respuesta: [
      "CEDIS se usa entrando en la sucursal CEDIS, no en MAIN.",
      "1. Productos: catálogo propio y el proveedor CEDIS LAS 3B.",
      "2. El stock de bodega entra con un ajuste o al recibir compras.",
      "3. La salida es Traspasos a tienda, o Venta en Ruta → Carga de camión.",
      "La guía con imágenes está en Tutorial → CEDIS: catálogo, stock y salidas.",
    ].join("\n"),
  },
  {
    id: "compras",
    claves: [
      "ingreso de inventario",
      "ingresar compra",
      "ingresar mercancia",
      "ajuste de inventario",
      "compras",
      "proveedor",
      "recibir mercancia",
    ],
    respuesta: [
      "Para recibir un pedido: Compras → elige proveedor → arma el pedido → recibe escaneando → confirma. Eso suma al inventario. Solo el administrador da de alta proveedores nuevos.",
      "Para meter piezas con el ticket en la mano: Productos → menú de tres puntos → Ajuste de inventario → Ingreso de inventario → escanea → cantidad del ticket → Aceptar. Al final, Aplicar.",
    ].join("\n"),
  },
  {
    id: "negativos",
    claves: ["negativo", "pagare", "abono", "abonar", "liquidar", "dinero en recuperacion"],
    respuesta: [
      "En el corte, DINERO EN RECUPERACIÓN muestra Negativo (lo que falta) y Recuperado (lo que ya cubrió la venta).",
      "Si el negativo sigue arriba de cero, el cajero toca Abono y captura el monto.",
      "Cuando llega a cero, toca Liquidar para quitar la alerta.",
      "El pagaré solo se genera si el negativo sigue durante una recolección. Lo hace admin, gerente o recolector, e imprime dos tickets. No cierra la deuda.",
      "Después de la recolección, el cajero abona o liquida lo que quede. El cubre turno no abona ni liquida.",
    ].join("\n"),
  },
  {
    id: "roles",
    claves: ["que puede el cajero", "que puede un cajero", "roles", "auditor", "supervisor"],
    respuesta: [
      "Cajero: ventas, cortes, checador, compras, proveedores, consultas, reportes, traspasos, preinventario y vales. En productos solo consulta.",
      "Supervisor y gerente: la operación. El gerente también configura.",
      "Administrador: usuarios, proveedores y el acceso total.",
      "Auditor: consultas e inventario, sin ventas de mostrador.",
    ].join("\n"),
  },
  {
    id: "carga",
    claves: ["no carga", "pantalla blanca", "no abre", "limpiar y recargar", "se queda en blanco"],
    respuesta: [
      "Si el POS se queda en blanco, revisa el internet y pulsa Limpiar y recargar. La tienda y el equipo no se pierden.",
      "También puedes abrir la dirección con ?limpiar=1 para borrar el caché del navegador y volver a cargar.",
      "Si sale un aviso de actualización, acéptalo para que la caja tome la versión nueva.",
    ].join("\n"),
  },
  {
    id: "rif",
    claves: ["rif", "requisicion", "requisicion de fondo", "vales y prestamos"],
    respuesta:
      "La requisición de fondo está en Vales y Préstamos → RIF. Sirve entre tiendas, o en la misma tienda para compra de mercancía. El detalle del formato está en ese módulo del POS.",
  },
  {
    id: "ruta",
    claves: ["venta en ruta", "corte de ruta"],
    respuesta:
      "La venta en ruta y el corte de ruta tienen su guía en el POS: menú Tutorial → Venta en ruta. Desde CEDIS, la carga del camión sale por Venta en Ruta → Carga de camión.",
  },
];

function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ñ/g, "n")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function contiene(pregunta, clave) {
  const c = normalizar(clave);
  if (!c) return false;
  if (c.includes(" ")) return pregunta.includes(c);
  return new RegExp(`(?:^|\\s)${c}(?:\\s|$)`).test(pregunta);
}

function esSaludo(pregunta) {
  return /^(hola|buenas|buenos dias|hey|ayuda|que puedes|que sabes|menu)( pos)?$/.test(pregunta);
}

function mejorCoincidencia(lista, pregunta) {
  let mejor = null;
  let puntos = 0;
  let largo = 0;
  for (const tema of lista) {
    let n = 0;
    let len = 0;
    for (const clave of tema.claves) {
      if (!contiene(pregunta, clave)) continue;
      const c = normalizar(clave);
      n += c.includes(" ") ? 3 : 1;
      len = Math.max(len, c.length);
    }
    if (n > puntos || (n === puntos && n > 0 && len > largo)) {
      puntos = n;
      largo = len;
      mejor = tema;
    }
  }
  return { mejor, puntos, largo };
}

export function responderPos(pregunta) {
  const q = normalizar(pregunta);
  if (!q) {
    return { id: "vacio", texto: "Escribe la pregunta. Por ejemplo: ¿cómo cobro una venta?" };
  }
  const guia = mejorCoincidencia(TEMAS, q);
  const tutorial = mejorCoincidencia(TUTORIALES_POS, q);
  if (tutorial.mejor && tutorial.largo > guia.largo) {
    return {
      id: tutorial.mejor.id,
      texto: `Según el tutorial «${tutorial.mejor.titulo}» del POS:\n${tutorial.mejor.texto}`,
    };
  }
  if (guia.mejor && guia.puntos >= 1) return { id: guia.mejor.id, texto: guia.mejor.respuesta };
  if (tutorial.mejor && tutorial.puntos >= 1) {
    return {
      id: tutorial.mejor.id,
      texto: `Según el tutorial «${tutorial.mejor.titulo}» del POS:\n${tutorial.mejor.texto}`,
    };
  }
  if (esSaludo(q)) return { id: "saludo", texto: SALUDO };
  return { id: "sin-respuesta", texto: SIN_RESPUESTA };
}
