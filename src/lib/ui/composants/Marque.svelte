<script lang="ts">
  // Le logotype, repris tel quel du canevas : le monogramme, le mot « hean », et le cartouche
  // « beta ».
  //
  // **Il manquait entièrement.** La barre latérale n'avait qu'un bouton de repli là où le
  // canevas pose la marque — c'est la première chose que Thomas a vue en lançant l'app, et la
  // première qu'il a nommée. Le tracé vient du canevas, pas d'un redessin.
  //
  // Les deux couleurs sont des CLASSES et non des attributs `fill` : un `fill="white"` en dur
  // serait une couleur hors palette, et surtout le creux du monogramme doit valoir le fond de
  // la surface qui le porte, pas un noir absolu. Le jour où une surface claire existe, la
  // marque suit sans être retouchée.
  interface Props {
    /** La largeur en pixels. La hauteur suit le rapport du tracé. */
    largeur?: number;
  }

  let { largeur = 152 }: Props = $props();
</script>

<svg
  viewBox="135 108 1555.5 212.4"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  role="img"
  aria-label="Hean beta"
  style:--marque-largeur="{largeur}px"
>
    <circle cx="163.837" cy="215.565" r="28.8367" class="plein"/>
    <path d="M198.166 215.108C191.941 194.602 173.449 186.729 165.21 186.729C165.668 203.054 164.844 237.811 165.21 244.402C187.181 244.402 196.335 223.805 198.166 215.108Z" class="plein"/>
    <circle cx="420.163" cy="215.566" r="28.8367" transform="rotate(-180 420.163 215.566)" class="plein"/>
    <path d="M385.834 216.023C392.059 236.529 410.551 244.402 418.79 244.402C418.332 228.077 419.156 193.32 418.79 186.729C396.819 186.729 387.665 207.327 385.834 216.023Z" class="plein"/>
    <rect x="198.166" y="151.942" width="58.5889" height="126.332" rx="29.2945" class="plein"/>
    <rect x="260.417" y="108" width="63.1662" height="212.385" rx="29.2945" class="plein"/>
    <rect x="327.245" y="151.942" width="58.5889" height="126.332" rx="29.2945" class="plein"/>
    <circle cx="292" cy="215.566" r="35.2449" class="creux"/>
    <path d="M199.082 214.974C203.933 205.143 236.921 192.185 255.84 214.974C241.481 235.35 204.903 228.826 199.082 214.974Z" class="creux"/>
    <path d="M328.16 214.974C333.011 205.143 365.999 192.185 384.918 214.974C370.559 235.35 333.981 228.826 328.16 214.974Z" class="creux"/>
    <path d="M548.64 289V154.1H568.59V219.08L559.66 211.86H630.34L621.41 219.08V154.1H641.36V289H621.41V223.26L630.34 230.48H559.66L568.59 223.26V289H548.64ZM708.546 289V154.1H791.386V172.91H728.496V212.24H789.106V230.48H728.496V270.19H792.906V289H708.546ZM850.212 289L889.732 154.1H915.572L955.092 289H934.382L902.652 174.81L870.922 289H850.212ZM872.252 253.85L878.332 235.42H926.972L933.052 253.85H872.252ZM1012.4 289V154.1H1036.72L1080.99 260.69V154.1H1100.56V289H1076.24L1031.97 182.41V289H1012.4Z" class="plein"/>
    <rect x="1242" y="133" width="448.514" height="167" rx="33.4" class="plein"/>
    <path d="M1316.13 247.05V184.377H1334.31C1341.2 184.377 1346.43 185.878 1350.02 188.879C1353.61 191.88 1355.41 196.059 1355.41 201.414C1355.41 204.003 1354.82 206.327 1353.64 208.387C1352.46 210.388 1350.73 212.006 1348.43 213.242C1346.2 214.419 1343.52 215.037 1340.4 215.096V214.566C1344.23 214.566 1347.43 215.213 1350.02 216.508C1352.67 217.744 1354.67 219.509 1356.03 221.804C1357.38 224.041 1358.06 226.659 1358.06 229.661C1358.06 235.192 1356.14 239.488 1352.32 242.548C1348.55 245.549 1343.26 247.05 1336.43 247.05H1316.13ZM1325.39 238.399H1336.52C1340.58 238.399 1343.58 237.605 1345.52 236.016C1347.46 234.368 1348.43 232.103 1348.43 229.219C1348.43 226.159 1347.4 223.776 1345.34 222.069C1343.34 220.363 1340.4 219.509 1336.52 219.509H1325.39V238.399ZM1325.39 210.947H1334.49C1338.37 210.947 1341.22 210.182 1343.05 208.652C1344.87 207.063 1345.79 204.856 1345.79 202.032C1345.79 199.148 1344.87 196.941 1343.05 195.411C1341.22 193.822 1338.37 193.028 1334.49 193.028H1325.39V210.947ZM1401.27 247.05V184.377H1439.76V193.116H1410.54V211.388H1438.7V219.862H1410.54V238.311H1440.47V247.05H1401.27ZM1500.1 247.05V193.116H1481.74V184.377H1527.64V193.116H1509.28V247.05H1500.1ZM1565.04 247.05L1583.4 184.377H1595.4L1613.76 247.05H1604.14L1589.4 193.999L1574.66 247.05H1565.04ZM1575.28 230.72L1578.1 222.158H1600.7L1603.52 230.72H1575.28Z" class="creux"/>
</svg>

<style>
  svg {
    display: block;
    width: var(--marque-largeur, 152px);
    height: auto;
    flex: 0 0 auto;
  }

  /* La matière de la marque suit la couleur du texte : repliée, survolée ou non, elle ne
     décide pas de sa teinte toute seule. */
  .plein {
    fill: currentColor;
  }

  /* Les creux — le disque central du monogramme, les deux sourires, le mot « beta » — valent
     le fond de la page, et non un noir choisi. */
  .creux {
    fill: var(--color-bg);
  }
</style>
