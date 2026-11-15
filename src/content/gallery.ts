/**
 * MUSEUM GALLERY EXHIBITS: view content, not the M1 data schema (not frozen).
 *
 * Placement follows the approved proposal (docs/m2/05): each chapter's
 * photographs lead up to its club door, in career order. Every exhibit is a
 * clearly labelled placeholder until a photograph with verified usage rights
 * is approved (candidates: docs/m2/06; none approved). No dates or events are
 * stated here: the year stays pending until the evidence process verifies it.
 */

export type ExhibitSize = "centre" | "standard" | "small";
export type Orientation = "landscape" | "portrait";

/** A licensed photograph. Every field is required before an image may be shown. */
export type LicensedImage = {
  /** Shortlist entry the owner approved (docs/m2/06). */
  shortlistId: string;
  src: string;
  width: number;
  height: number;
  author: string;
  licence: string;
  licenceUrl: string;
  /** The file's page on Wikimedia Commons. */
  sourceUrl: string;
  /** Credit line shown with the photograph. */
  attribution: string;
};

export type Exhibit = {
  id: string;
  /** Career chapter (1..6). */
  chapter: number;
  club: string;
  /** Wall: -1 left, 1 right (looking down the tunnel). */
  side: -1 | 1;
  /** Centre of the frame along the tunnel (metres, negative = deeper). */
  z: number;
  size: ExhibitSize;
  orientation: Orientation;
  /** null = placeholder ("Photograph pending licence"). */
  image: LicensedImage | null;
  /** A year appears only once verified through the evidence process. */
  year: { value: string; sourceId: string } | null;
};

const e = (
  chapter: number,
  club: string,
  n: number,
  side: -1 | 1,
  z: number,
  size: ExhibitSize,
  orientation: Orientation,
): Exhibit => ({
  id: `ch${chapter}-${n}`,
  chapter,
  club,
  side,
  z,
  size,
  orientation,
  image: APPROVED[`ch${chapter}-${n}`] ?? null,
  year: null,
});

/**
 * Photographs approved by the owner on 2026-11-15 ("recommended set" of the
 * shortlist, 15 files). Resized copies from Wikimedia Commons, not cropped.
 * Licence, author and source were read from each file's Commons record.
 */
const APPROVED: Record<string, LicensedImage> = {
  "ch1-5": {
    shortlistId: "G1",
    src: "/gallery/ch1-5.jpg",
    width: 1200,
    height: 1600,
    author: "Threeohsix",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Camisola_28_de_Cristiano_Ronaldo_no_Museu_Sporting.jpg",
    attribution: "Photo: Threeohsix · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch2-5": {
    shortlistId: "G6",
    src: "/gallery/ch2-5.jpg",
    width: 1600,
    height: 1200,
    author: "Sam & Emer",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_and_Andriy_Shevchenko,_2007.jpg",
    attribution: "Photo: Sam & Emer · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch2-1": {
    shortlistId: "G5",
    src: "/gallery/ch2-1.jpg",
    width: 1024,
    height: 768,
    author: "Ray Booysen",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ronaldo_-_Manchester_United_vs_Chelsea.jpg",
    attribution: "Photo: Ray Booysen · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch2-6": {
    shortlistId: "G9",
    src: "/gallery/ch2-6.jpg",
    width: 1024,
    height: 681,
    author: "Sdo216",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:2009-3-14_ManUtd_vs_LFC_Ronaldo_Freekick_Front.JPG",
    attribution: "Photo: Sdo216 · CC BY-SA 3.0 · via Wikimedia Commons",
  },
  "ch3-3": {
    shortlistId: "G10",
    src: "/gallery/ch3-3.jpg",
    width: 1067,
    height: 1601,
    author: "Chris Deahr",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ronaldo_vs._FC_Schalke_04_(16854146922)_(2).jpg",
    attribution: "Photo: Chris Deahr · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch3-1": {
    shortlistId: "G11",
    src: "/gallery/ch3-1.jpg",
    width: 1024,
    height: 699,
    author: "Ruben Ortega",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_ante_el_Celta_de_Vigo.JPG",
    attribution: "Photo: Ruben Ortega · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch3-6": {
    shortlistId: "G12",
    src: "/gallery/ch3-6.jpg",
    width: 1024,
    height: 683,
    author: "LauraHale",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Real_Madrid_vs._Atl%C3%A9tico_Madrid_28_September_2013_a.JPG",
    attribution: "Photo: LauraHale · CC BY-SA 3.0 · via Wikimedia Commons",
  },
  "ch4-3": {
    shortlistId: "G15",
    src: "/gallery/ch4-3.jpg",
    width: 1500,
    height: 1000,
    author: "Anton Zaitsev / Soccer.ru",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cristiano-ronaldo-juventus-2019.jpg",
    attribution: "Photo: Anton Zaitsev / Soccer.ru · CC BY-SA 3.0 · via Wikimedia Commons",
  },
  "ch4-1": {
    shortlistId: "G16",
    src: "/gallery/ch4-1.jpg",
    width: 487,
    height: 1024,
    author: "IamAlwaysHere",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:2019-20_Serie_A_-_Torino_v_Juventus_-_Cristiano_Ronaldo.jpg",
    attribution: "Photo: IamAlwaysHere · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch4-5": {
    shortlistId: "G17",
    src: "/gallery/ch4-5.jpg",
    width: 1024,
    height: 576,
    author: "Greger Ravik",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Atl%C3%A9tico_de_Madrid_v_Juventus,_10_August_2019_(4).jpg",
    attribution: "Photo: Greger Ravik · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch5-1": {
    shortlistId: "G18",
    src: "/gallery/ch5-1.jpg",
    width: 716,
    height: 1024,
    author: "Ardfern",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Manchester_United_v_Newcastle_United,_11_September_2021_(05).jpg",
    attribution: "Photo: Ardfern · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch5-2": {
    shortlistId: "G19",
    src: "/gallery/ch5-2.jpg",
    width: 1024,
    height: 768,
    author: "Ardfern",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Manchester_United_v_Aston_Villa,_25_September_2021_(06).jpg",
    attribution: "Photo: Ardfern · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch5-3": {
    shortlistId: "G20",
    src: "/gallery/ch5-3.jpg",
    width: 1024,
    height: 768,
    author: "Ardfern",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Manchester_United_v_Tottenham_Hotspur,_12_March_2022_(21).jpg",
    attribution: "Photo: Ardfern · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch6-1": {
    shortlistId: "G21",
    src: "/gallery/ch6-1.jpg",
    width: 1024,
    height: 682,
    author: "M. Reza Abbasi / Foad Ashtari, Mehr News Agency",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:(Tehran)_Persepolis_F.C._v_Al_Nassr_FC,_19_September_2023_01.jpg",
    attribution:
      "Photo: M. Reza Abbasi / Foad Ashtari, Mehr News Agency · CC BY 4.0 · via Wikimedia Commons",
  },
  "ch6-2": {
    shortlistId: "G22",
    src: "/gallery/ch6-2.jpg",
    width: 1024,
    height: 683,
    author: "Mehdi Marizad, Fars News Agency",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_with_Al_Nassr,_19_September_2023_-_21.jpg",
    attribution: "Photo: Mehdi Marizad, Fars News Agency · CC BY 4.0 · via Wikimedia Commons",
  },
};

const L = -1 as const;
const R = 1 as const;

export const exhibits: Exhibit[] = [
  // Chapter 1 · Sporting CP — the entrance, leading up to the left-hand door at z −14.
  e(1, "sporting-cp", 1, R, -2.6, "standard", "portrait"),
  e(1, "sporting-cp", 2, L, -3.4, "small", "portrait"),
  e(1, "sporting-cp", 3, L, -4.02, "small", "portrait"),
  e(1, "sporting-cp", 4, L, -4.64, "small", "portrait"),
  e(1, "sporting-cp", 5, R, -6.5, "centre", "portrait"),
  e(1, "sporting-cp", 6, L, -8.6, "standard", "landscape"),
  // Chapter 2 · Manchester United (first era) — up to the right-hand door at z −29.
  e(2, "manchester-united", 1, R, -17.5, "standard", "landscape"),
  e(2, "manchester-united", 2, R, -20.6, "small", "portrait"),
  e(2, "manchester-united", 3, R, -21.22, "small", "portrait"),
  e(2, "manchester-united", 4, R, -21.84, "small", "portrait"),
  e(2, "manchester-united", 5, L, -22.5, "centre", "landscape"),
  e(2, "manchester-united", 6, R, -25.2, "standard", "landscape"),
  // Chapter 3 · Real Madrid — up to the left-hand door at z −44.
  e(3, "real-madrid", 1, L, -32.5, "standard", "landscape"),
  e(3, "real-madrid", 2, L, -34.6, "standard", "portrait"),
  e(3, "real-madrid", 3, R, -36.5, "centre", "portrait"),
  e(3, "real-madrid", 4, L, -38.6, "small", "portrait"),
  e(3, "real-madrid", 5, L, -39.22, "small", "portrait"),
  e(3, "real-madrid", 6, L, -41.2, "standard", "landscape"),
  // Chapter 4 · Juventus — up to the right-hand door at z −58.
  e(4, "juventus", 1, R, -47.6, "standard", "portrait"),
  e(4, "juventus", 2, R, -50.6, "small", "portrait"),
  e(4, "juventus", 3, L, -51.0, "centre", "landscape"),
  e(4, "juventus", 4, R, -51.22, "small", "portrait"),
  e(4, "juventus", 5, R, -55.0, "standard", "landscape"),
  // Chapter 5 · Manchester United (return) — a small collection beside the return trace.
  e(5, "manchester-united", 1, R, -60.6, "standard", "portrait"),
  e(5, "manchester-united", 2, R, -62.2, "standard", "landscape"),
  e(5, "manchester-united", 3, R, -63.8, "standard", "landscape"),
  // Chapter 6 · Al Nassr — two before its left-hand door at z −72, the finale after it.
  e(6, "al-nassr", 1, L, -66.8, "standard", "landscape"),
  e(6, "al-nassr", 2, L, -68.9, "standard", "landscape"),
  e(6, "al-nassr", 3, R, -77.0, "centre", "landscape"),
];

/** Outer frame size in metres [width, height]. */
export function frameSize(x: Pick<Exhibit, "size" | "orientation">): [number, number] {
  if (x.size === "centre") return x.orientation === "landscape" ? [1.7, 1.15] : [1.15, 1.5];
  if (x.size === "standard") return x.orientation === "landscape" ? [0.85, 0.64] : [0.64, 0.85];
  return [0.5, 0.64];
}

/** Height of the frame's centre above the floor (metres). */
export function frameCentreY(x: Pick<Exhibit, "size">): number {
  return x.size === "centre" ? 1.62 : 1.58;
}

export function getExhibit(id: string): Exhibit | undefined {
  return exhibits.find((x) => x.id === id);
}

/** Number of the exhibit within its chapter (1-based). */
export function exhibitNumber(x: Exhibit): number {
  return exhibits.filter((y) => y.chapter === x.chapter).indexOf(x) + 1;
}

/** Where the camera stands on the tunnel rail when an exhibit is open (z, metres). */
export function exhibitViewZ(x: Pick<Exhibit, "z">): number {
  return x.z + 1.5;
}
