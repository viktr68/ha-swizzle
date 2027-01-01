import type en from "../en/guestHost.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Page des invités",
  intro:
    "Les cocktails de ce soir sur un téléviseur et sur les téléphones de vos invités. Ils scannent le code et voient la carte, avec une aide au choix : sans application, compte ni connexion. Ils ne voient jamais les quantités, les remarques, les notes, le journal ni les personnes.",
  menu: "Ce qu'elle propose",
  makeable: "Tout ce qui est faisable",
  drop: "Laisser de côté ce qui n'est pas faisable, au lieu de le signaler",
  cold: "Afficher la température",
  coldHint: "Pour les bières, les vins et les boissons sans alcool, d'après le capteur de leur lieu. Seulement quand elle est juste bien.",
  bar: "À quel bar",
  eachBar: "Chaque bar peut avoir sa propre page des invités, avec son propre code.",
  isOn: "en cours",
  onAt: "En cours : {bars}",
  leaveOut: "Laisser de côté",
  water: "Eau",
  hours: "Se termine d'elle-même après",
  hoursN: "{hours} heures",
  offMenuHint: "Pour écarter quelque chose de la carte, ouvrez le cocktail ou la bouteille et cochez « Pas sur la carte des invités ».",
  address: "Où le lien fonctionne",
  atHome: "Seulement à la maison",
  anywhere: "De partout",
  wifi:
    "Vos invités doivent être sur un Wi-Fi qui atteint Home Assistant. Beaucoup de réseaux invités l'empêchent ; essayez d'abord le lien sur le vôtre.",
  anywhereText:
    "Jusqu'à sa fin, la page est accessible depuis Internet, sans connexion, à toute personne qui a le lien.",
  start: "Démarrer la page des invités",
  startAgain: "Redémarrer avec un nouveau code",
  confirmAgain: "Redémarrer ? Le lien de vos invités ne fonctionnera plus.",
  running: "La page des invités est en cours",
  endsAt: "Fin : {time}",
  scan: "Vos invités scannent le code ou ouvrent le lien.",
  copyLink: "Copier le lien",
  copied: "Copié",
  copyFailed: "Copie impossible ; sélectionnez le lien et copiez-le à la main.",
  openLarge: "Ouvrir la grande vue",
  end: "Terminer la page des invités",
  confirmEnd: "Terminer la page des invités ? Le lien cessera aussitôt de fonctionner.",
  tvTitle: "Afficher sur un téléviseur",
  tvText: "Ouvrez cette adresse dans le navigateur du téléviseur. Un code s'affiche ; saisissez-le ici.",
  tvCode: "Code affiché sur le téléviseur",
  letIn: "Afficher la carte",
  letInDone: "C'est fait. Le téléviseur affichera la carte dans quelques secondes.",
  settingsHint: "La carte de ce soir pour vos invités, sur un téléviseur et sur leurs téléphones, sans connexion. Vous la démarrez quand ils arrivent.",
  open: "Ouvrir la page des invités",
  remoteCheck: "Autoriser la page des invités sur l'URL externe",
  remoteText:
    "Désactivé, le lien ne fonctionne qu'à la maison. Activé, la personne qui démarre une page des invités peut choisir que le lien fonctionne depuis Internet : toute personne qui l'a voit alors la carte sans connexion, jusqu'à la fin de la page. Seul un administrateur peut changer ce réglage.",
  proxyText:
    "Si vous accédez à Home Assistant par votre propre proxy ou tunnel, vérifiez qu'il transmet l'adresse du visiteur. Sinon, tout le monde semble être à la maison et le lien fonctionne depuis Internet même si ce réglage est désactivé.",
  noRemote: "Aucune URL externe n'est définie dans Home Assistant ; il n'y a donc encore rien à utiliser.",
  more: "Ce que les invités peuvent faire",
  orders: "Commander un cocktail",
  ordersHint: "Leurs commandes arrivent dans Ce soir, avec leur prénom s'ils en donnent un. Rien n'est noté dans le journal avant que vous disiez que c'est fait. Les prénoms ne sont pas conservés.",
  blind: "Noter une dégustation à l'aveugle",
  blindHint: "La dégustation que vous préparez s'affiche toute seule, et la révélation apparaît sur la grande vue.",
  vitola: "Aller à la page des invités de Vitola",
  vitolaHint: "Un lien vers les cigares de ce soir, tant que cette page est active.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
