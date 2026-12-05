// La seule couleur de l'interface n'est pas choisie : elle est EXTRAITE de la pochette.
//
// Tout le reste de l'identité est monochrome. Les pages album et artiste gagnent une
// signature qui change à chaque disque, et elle reste sous 30 % d'opacité.
//
// Le pipeline est celui de V1, en plus court : un canvas de 64×64, les pixels regroupés par
// quantification, chaque groupe noté (saturation × luminosité, avec des pénalités sur les
// quasi-noirs, les quasi-blancs et les gris), le plus vibrant gagne. La luminosité est la
// pondération rec601, comme là-bas.
//
// **La lisibilité est CALCULÉE, pas réglée à la main** : une pochette claire donne une
// opacité basse, une pochette sombre une opacité plus haute. C'est ce calibrage qui évite
// d'avoir à poser une ombre sous le texte du filigrane.
//
// ⚠️ Défaut relevé sur la cible de parité : l'extraction échouait à chaque ouverture d'une
// page album. Le pipeline est le même ici, donc c'est à vérifier à l'écran avant de
// considérer la couleur comme portée.

export interface Ambiance {
  primaire: [number, number, number];
  secondaire: [number, number, number];
  /** 0..1, la luminosité de la primaire. */
  luminosite: number;
  /** L'opacité du bandeau, déduite de la luminosité. */
  opaciteBandeau: number;
  /** L'opacité du filigrane, déduite de la même façon. */
  opaciteFiligrane: number;
}

/** Le gris de repli : sans pochette, la bande est presque noire, et c'est la vérité. */
export const SANS_POCHETTE: Ambiance = {
  primaire: [100, 100, 100],
  secondaire: [100, 100, 100],
  luminosite: 0.39,
  opaciteBandeau: 0.19,
  opaciteFiligrane: 0.14,
};

function luminosite([r, v, b]: [number, number, number]): number {
  // rec601, la même pondération que V1.
  return (0.299 * r + 0.587 * v + 0.114 * b) / 255;
}

function note(couleur: [number, number, number]): number {
  const [r, v, b] = couleur;
  const max = Math.max(r, v, b);
  const min = Math.min(r, v, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  const lum = luminosite(couleur);
  // Les pénalités sont ce qui empêche une pochette noire de donner un noir « vibrant » et
  // une pochette blanche de donner un blanc : les deux rendraient la page illisible.
  if (lum < 0.08 || lum > 0.95) return 0;
  if (saturation < 0.12) return saturation * lum * 0.25;
  return saturation * (1 - Math.abs(lum - 0.55));
}

/**
 * Extrait l'ambiance d'une image déjà chargée. Rend `SANS_POCHETTE` si le canvas refuse de
 * rendre ses pixels — ce qui arrive sur une image d'une autre origine, et c'est précisément
 * le mode de défaut qu'il faut traiter sans faire tomber l'écran.
 */
export function ambianceDe(image: HTMLImageElement): Ambiance {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return SANS_POCHETTE;
  let pixels: Uint8ClampedArray;
  try {
    ctx.drawImage(image, 0, 0, 64, 64);
    pixels = ctx.getImageData(0, 0, 64, 64).data;
  } catch {
    return SANS_POCHETTE;
  }

  // Quantification sur 4 bits par canal : 4 096 cases au lieu de 16 millions, ce qui
  // regroupe les nuances d'une même zone sans confondre deux couleurs distinctes.
  const paquets = new Map<number, { n: number; r: number; v: number; b: number }>();
  for (let i = 0; i < pixels.length; i += 4) {
    if ((pixels[i + 3] ?? 0) < 128) continue;
    const r = pixels[i] ?? 0;
    const v = pixels[i + 1] ?? 0;
    const b = pixels[i + 2] ?? 0;
    const cle = ((r >> 4) << 8) | ((v >> 4) << 4) | (b >> 4);
    const deja = paquets.get(cle);
    if (deja) {
      deja.n += 1;
      deja.r += r;
      deja.v += v;
      deja.b += b;
    } else {
      paquets.set(cle, { n: 1, r, v, b });
    }
  }
  if (paquets.size === 0) return SANS_POCHETTE;

  const moyennes: [number, number, number][] = [...paquets.values()]
    // Les cinq paquets les plus présents, comme les cinq couleurs du k-means de V1.
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
    .map((p) => [Math.round(p.r / p.n), Math.round(p.v / p.n), Math.round(p.b / p.n)]);

  const classees = [...moyennes].sort((a, b) => note(b) - note(a));
  const primaire = classees[0] ?? SANS_POCHETTE.primaire;
  const secondaire = classees[1] ?? primaire;
  const lum = luminosite(primaire);

  return {
    primaire,
    secondaire,
    luminosite: lum,
    // Une pochette claire : 10 %. Une pochette sombre : 28 %. Entre les deux, linéaire.
    opaciteBandeau: Math.round((0.28 - 0.18 * lum) * 100) / 100,
    opaciteFiligrane: Math.round((0.22 - 0.14 * lum) * 100) / 100,
  };
}

/** Les variables à poser sur un élément. Les noms sont ceux que V1 posait, et le CSS les lit
 *  déjà avec des valeurs par défaut (INV-20). */
export function variablesDAmbiance(a: Ambiance): Record<string, string> {
  return {
    '--color-ambient-r': String(a.primaire[0]),
    '--color-ambient-g': String(a.primaire[1]),
    '--color-ambient-b': String(a.primaire[2]),
    '--color-ambient-2-r': String(a.secondaire[0]),
    '--color-ambient-2-g': String(a.secondaire[1]),
    '--color-ambient-2-b': String(a.secondaire[2]),
    '--ambient-luminosity': String(a.luminosite),
    '--ambient-gradient-opacity': String(a.opaciteBandeau),
    '--ambient-watermark-opacity': String(a.opaciteFiligrane),
  };
}
