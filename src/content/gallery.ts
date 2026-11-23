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
 * Photographs approved by the owner: the shortlist's recommended set (15 files,
 * 2026-11-15) and a second set filling every remaining frame (14 files, 2026-11-16). Resized copies from Wikimedia Commons, not cropped.
 * Licence, author and source were read from each file's Commons record.
 */
const APPROVED: Record<string, LicensedImage> = {
  // Second set (2026-11-16, owner request to fill every frame): ids S/M/R/J/N refer to
  // the candidate review in docs/m2/07; all freely licensed on Wikimedia Commons.
  "ch1-1": {
    shortlistId: "S4",
    src: "/gallery/ch1-1.jpg",
    width: 768,
    height: 1024,
    author: "Threeohsix",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Inscri%C3%A7%C3%A3o_na_AFL_de_Cristiano_Ronaldo_em_1997-98_no_Museu_Sporting.jpg",
    attribution: "Photo: Threeohsix · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch1-2": {
    shortlistId: "S1",
    src: "/gallery/ch1-2.jpg",
    width: 1024,
    height: 768,
    author: "Threeohsix",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:C.Ronaldo_at_Museum_Mundo_Sporting.JPG",
    attribution: "Photo: Threeohsix · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch1-3": {
    shortlistId: "S3",
    src: "/gallery/ch1-3.jpg",
    width: 1024,
    height: 768,
    author: "Threeohsix",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ficha_de_jogador_de_Cristiano_Ronaldo_no_Museu_Sporting.jpg",
    attribution: "Photo: Threeohsix · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch1-4": {
    shortlistId: "S5",
    src: "/gallery/ch1-4.jpg",
    width: 768,
    height: 1024,
    author: "Threeohsix",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Sec%C3%A7%C3%A3o_dedicada_a_Cristiano_Ronaldo_no_Museu_Sporting.jpg",
    attribution: "Photo: Threeohsix · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch1-6": {
    shortlistId: "S2",
    src: "/gallery/ch1-6.jpg",
    width: 1024,
    height: 768,
    author: "Threeohsix",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Espa%C3%A7o_dedicado_a_Cristiano_Ronaldo_no_Museu_Sporting.jpg",
    attribution: "Photo: Threeohsix · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch2-2": {
    shortlistId: "M1",
    src: "/gallery/ch2-2.jpg",
    width: 683,
    height: 1025,
    author: "Photo beople / gowestphoto / Tsutomu Takasu",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_of_Manchester_United,_November_5,_2008.jpg",
    attribution:
      "Photo: Photo beople / gowestphoto / Tsutomu Takasu · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch2-3": {
    shortlistId: "M2",
    src: "/gallery/ch2-3.jpg",
    width: 819,
    height: 1024,
    author: "Paolo Camera",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_~_Manchester_United.jpg",
    attribution: "Photo: Paolo Camera · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch2-4": {
    shortlistId: "M3",
    src: "/gallery/ch2-4.jpg",
    width: 682,
    height: 1025,
    author: "Gordon Flood",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cristiano_Tevez_Anderson.jpg",
    attribution: "Photo: Gordon Flood · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch3-2": {
    shortlistId: "R1",
    src: "/gallery/ch3-2.jpg",
    width: 719,
    height: 1023,
    author: "Ruben Ortega",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cristiano_RonaldoEn_el_Real_Madrid.JPG",
    attribution: "Photo: Ruben Ortega · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch3-4": {
    shortlistId: "R3",
    src: "/gallery/ch3-4.jpg",
    width: 909,
    height: 1024,
    author: "Ultraslansi",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Eboue_Ronaldo.JPG",
    attribution: "Photo: Ultraslansi · CC BY-SA 3.0 · via Wikimedia Commons",
  },
  "ch3-5": {
    shortlistId: "R4",
    src: "/gallery/ch3-5.jpg",
    width: 480,
    height: 1025,
    author: "Goatling",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo,_2012.JPG",
    attribution: "Photo: Goatling · CC BY-SA 2.0 · via Wikimedia Commons",
  },
  "ch4-2": {
    shortlistId: "J1",
    src: "/gallery/ch4-2.jpg",
    width: 428,
    height: 1025,
    author: "IamAlwaysHere (original); Henrymorgan92, FMSky (derivative)",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:CR7_2_11_2019.jpg",
    attribution:
      "Photo: IamAlwaysHere (original); Henrymorgan92, FMSky (derivative) · CC BY-SA 4.0 · via Wikimedia Commons",
  },
  "ch4-4": {
    shortlistId: "J3",
    src: "/gallery/ch4-4.jpg",
    width: 1024,
    height: 576,
    author: "Greger Ravik",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Atl%C3%A9tico_de_Madrid_v_Juventus,_10_August_2019_(5).jpg",
    attribution: "Photo: Greger Ravik · CC BY 2.0 · via Wikimedia Commons",
  },
  "ch6-3": {
    shortlistId: "N2",
    src: "/gallery/ch6-3.jpg",
    width: 867,
    height: 1170,
    author: "Mehrdad Esfahani, SNN news agency",
    licence: "Attribution",
    licenceUrl: "https://commons.wikimedia.org/wiki/Template:Attribution",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_playing_for_Al_Nassr_FC_against_Persepolis,_September_2023.jpg",
    attribution: "Photo: Mehrdad Esfahani, SNN news agency · Attribution · via Wikimedia Commons",
  },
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
  e(1, "sporting-cp", 1, R, -2.4, "standard", "portrait"),
  e(1, "sporting-cp", 2, L, -2.9, "small", "landscape"),
  e(1, "sporting-cp", 3, L, -3.85, "small", "landscape"),
  e(1, "sporting-cp", 4, L, -4.7, "small", "portrait"),
  e(1, "sporting-cp", 5, R, -6.8, "centre", "portrait"),
  e(1, "sporting-cp", 6, L, -8.8, "standard", "landscape"),
  // Chapter 2 · Manchester United (first era) — up to the right-hand door at z −29.
  e(2, "manchester-united", 1, R, -17.2, "standard", "landscape"),
  e(2, "manchester-united", 2, R, -19.9, "small", "portrait"),
  e(2, "manchester-united", 3, R, -20.65, "small", "portrait"),
  e(2, "manchester-united", 4, R, -21.4, "small", "portrait"),
  e(2, "manchester-united", 5, L, -22.5, "centre", "landscape"),
  e(2, "manchester-united", 6, R, -25.0, "standard", "landscape"),
  // Chapter 3 · Real Madrid — up to the left-hand door at z −44.
  e(3, "real-madrid", 1, L, -32.4, "standard", "landscape"),
  e(3, "real-madrid", 2, L, -34.3, "standard", "portrait"),
  e(3, "real-madrid", 3, R, -36.5, "centre", "portrait"),
  e(3, "real-madrid", 4, L, -38.4, "small", "portrait"),
  e(3, "real-madrid", 5, L, -39.15, "small", "portrait"),
  e(3, "real-madrid", 6, L, -41.2, "standard", "landscape"),
  // Chapter 4 · Juventus — up to the right-hand door at z −58.
  e(4, "juventus", 1, R, -47.6, "standard", "portrait"),
  e(4, "juventus", 2, R, -50.3, "small", "portrait"),
  e(4, "juventus", 3, L, -51.0, "centre", "landscape"),
  e(4, "juventus", 4, R, -51.15, "small", "landscape"),
  e(4, "juventus", 5, R, -55.2, "standard", "landscape"),
  // Chapter 5 · Manchester United (return) — a small collection beside the return trace.
  e(5, "manchester-united", 1, R, -60.4, "standard", "portrait"),
  e(5, "manchester-united", 2, R, -62.0, "standard", "landscape"),
  e(5, "manchester-united", 3, R, -63.7, "standard", "landscape"),
  // Chapter 6 · Al Nassr — two before its left-hand door at z −72, the finale after it.
  e(6, "al-nassr", 1, L, -66.6, "standard", "landscape"),
  e(6, "al-nassr", 2, L, -68.9, "standard", "landscape"),
  e(6, "al-nassr", 3, R, -77.0, "centre", "portrait"),
];

/** Outer frame size in metres [width, height]. */
export function frameSize(x: Pick<Exhibit, "size" | "orientation">): [number, number] {
  if (x.size === "centre") return x.orientation === "landscape" ? [2.1, 1.42] : [1.4, 1.85];
  if (x.size === "standard") return x.orientation === "landscape" ? [1.06, 0.8] : [0.8, 1.06];
  return x.orientation === "landscape" ? [0.8, 0.62] : [0.62, 0.8];
}

/** Height of the frame's centre above the floor (metres). */
export function frameCentreY(x: Pick<Exhibit, "size">): number {
  return x.size === "centre" ? 1.66 : 1.6;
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

/**
 * The photograph filling the end of the tunnel, past the last door (owner request, 2026-11-23:
 * "a picture of Ronaldo" in place of the white floodlit opening). Resized copy from Wikimedia
 * Commons, not cropped; licence, author and source read from the file's Commons record.
 */
export const END_PHOTO: LicensedImage = {
  shortlistId: "END-C",
  src: "/gallery/end-cr7.jpg",
  width: 1920,
  height: 1280,
  author: "Anish Morarji",
  licence: "CC BY 2.0",
  licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_-_Ballon_d%27Or.jpg",
  attribution: "Photo: Anish Morarji · CC BY 2.0 · via Wikimedia Commons",
};
