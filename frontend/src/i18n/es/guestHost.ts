import type en from "../en/guestHost.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Página de invitados",
  intro:
    "Las bebidas de esta noche en un televisor y en los teléfonos de tus invitados. Escanean el código y ven el menú, con ayuda para elegir: sin aplicación, cuenta ni inicio de sesión. Nunca ven cantidades, notas, calificaciones, el registro ni personas.",
  menu: "Qué se muestra",
  makeable: "Todo lo que se pueda preparar",
  drop: "Omitir lo que no se puede preparar, en vez de marcarlo",
  cold: "Mostrar qué tan frío está",
  coldHint: "En cervezas, vinos y refrescos, según el sensor de donde están. Solo mientras está en su punto.",
  bar: "En qué bar",
  eachBar: "Cada bar puede tener su propia página de invitados, con su propio código.",
  isOn: "activa",
  onAt: "Activa ahora: {bars}",
  leaveOut: "Omitir",
  water: "Agua",
  hours: "Termina por sí sola después de",
  hoursN: "{hours} horas",
  offMenuHint: "Para dejar algo fuera, abre el cóctel o la botella y marca «Fuera del menú de invitados».",
  address: "Dónde funciona el enlace",
  atHome: "Solo en casa",
  anywhere: "Desde cualquier lugar",
  wifi:
    "Tus invitados deben estar en una red wifi que llegue a Home Assistant. Muchas redes de invitados lo impiden, así que prueba antes el enlace en la tuya.",
  anywhereText:
    "Cualquiera que tenga el enlace puede abrir la página desde internet, sin iniciar sesión, hasta que termine.",
  start: "Iniciar la página de invitados",
  startAgain: "Iniciar de nuevo con otro código",
  confirmAgain: "¿Iniciar de nuevo? El enlace que tienen tus invitados dejará de funcionar.",
  running: "La página de invitados está activa",
  endsAt: "Termina: {time}",
  scan: "Tus invitados escanean el código o abren el enlace.",
  copyLink: "Copiar enlace",
  copied: "Copiado",
  copyFailed: "No se pudo copiar; selecciona el enlace y cópialo a mano.",
  openLarge: "Abrir la vista grande",
  end: "Terminar la página de invitados",
  confirmEnd: "¿Terminar la página de invitados? El enlace dejará de funcionar de inmediato.",
  tvTitle: "Mostrar en un televisor",
  tvText: "Abre esta dirección en el navegador del televisor. Muestra un código; escríbelo aquí.",
  tvCode: "Código del televisor",
  letIn: "Mostrar el menú",
  letInDone: "Listo. El televisor mostrará el menú en unos segundos.",
  settingsHint: "El menú de esta noche para tus invitados, en un televisor y en sus teléfonos, sin iniciar sesión. La inicias cuando lleguen.",
  open: "Abrir la página de invitados",
  remoteCheck: "Permitir la página de invitados en la URL externa",
  remoteText:
    "Desactivado, el enlace solo funciona en casa. Activado, quien inicie una página de invitados puede elegir que el enlace funcione desde internet: cualquiera que lo tenga verá el menú sin iniciar sesión, hasta que la página termine. Solo un administrador puede cambiarlo.",
  proxyText:
    "Si accedes a Home Assistant a través de tu propio proxy o túnel, asegúrate de que transmite la dirección del visitante. Si no, todos parecen estar en casa y el enlace funciona desde internet aunque esto esté desactivado.",
  noRemote: "Home Assistant no tiene una URL externa configurada, así que aún no hay nada que usar.",
  more: "Qué pueden hacer los invitados",
  orders: "Pedir algo del menú",
  ordersHint: "Lo que pidan aparece en Esta noche, con su nombre si lo dan. Nada se registra hasta que digas que está hecho. Los nombres no se guardan.",
  blind: "Calificar una cata a ciegas",
  blindHint: "La cata que inicies aparece por sí sola, y el resultado sale en la vista grande.",
  vitola: "Ir a la página de invitados de Vitola",
  vitolaHint: "Un enlace a los puros de esta noche, mientras esa página esté activa.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
