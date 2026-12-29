import type { BandId } from "./types";

/**
 * The empires, drawn as rivers. Each has a few years with the land it held then,
 * in millions of square kilometers. Large states follow Rein Taagepera's published
 * estimates as closely as a drawing needs; small and early ones are set by eye.
 * The chart turns the numbers into widths and never shows them.
 */
export type Power = {
  id: string;
  name: string;
  /** The river it belongs to */
  band: BandId;
  points: ReadonlyArray<readonly [year: number, area: number]>;
};

/** The rivers from top to bottom. */
export const RIVERS: ReadonlyArray<{ band: BandId; name: string; land: string }> = [
  { band: "egypt", name: "Egypt", land: "The Nile valley" },
  { band: "neareast", name: "The Near East", land: "Mesopotamia, Persia, Arabia, Anatolia" },
  { band: "greece", name: "Greece", land: "The Aegean and eastern Rome" },
  { band: "rome", name: "Rome", land: "Italy and the Roman Empire" },
  { band: "europe", name: "Europe", land: "Europe and its colonies" },
  { band: "india", name: "India", land: "South Asia" },
  { band: "eastasia", name: "East Asia", land: "China, Japan, Korea, the steppe, Southeast Asia" },
  { band: "africa", name: "Africa", land: "Africa beyond Egypt" },
  { band: "americas", name: "The Americas", land: "North and South America" },
];

export const POWERS: Power[] = [
  // Egypt
  { id: "old-kingdom", name: "Old Kingdom", band: "egypt", points: [[-3100, 0.1], [-2800, 0.2], [-2400, 0.4], [-2181, 0.25]] },
  { id: "middle-kingdom", name: "Middle Kingdom", band: "egypt", points: [[-2055, 0.25], [-1850, 0.5], [-1650, 0.35]] },
  { id: "hyksos-kings", name: "Hyksos", band: "egypt", points: [[-1650, 0.3], [-1600, 0.4], [-1550, 0.3]] },
  { id: "new-kingdom", name: "New Kingdom", band: "egypt", points: [[-1550, 0.5], [-1450, 1], [-1280, 1], [-1070, 0.4]] },
  { id: "late-egypt", name: "Late period", band: "egypt", points: [[-1070, 0.4], [-920, 0.5], [-750, 0.3], [-650, 0.5], [-525, 0.6]] },
  { id: "ptolemies", name: "The Ptolemies", band: "egypt", points: [[-305, 0.8], [-240, 1.1], [-150, 0.7], [-30, 0.4]] },
  { id: "fatimids", name: "Fatimids", band: "egypt", points: [[969, 4.1], [1050, 2.6], [1171, 0.8]] },
  { id: "ayyubids", name: "Ayyubids", band: "egypt", points: [[1171, 1], [1190, 2], [1250, 1.3]] },
  { id: "mamluk", name: "Mamluks", band: "egypt", points: [[1250, 1.3], [1300, 2.1], [1517, 1.8]] },
  { id: "modern-egypt", name: "Modern Egypt", band: "egypt", points: [[1805, 0.9], [1840, 1.6], [1922, 1], [2026, 1]] },

  // The Near East
  { id: "sumer", name: "Cities of Sumer", band: "neareast", points: [[-3600, 0.05], [-2900, 0.12], [-2334, 0.12]] },
  { id: "akkad", name: "Akkad", band: "neareast", points: [[-2334, 0.3], [-2250, 0.8], [-2154, 0.3]] },
  { id: "ur-3", name: "Third dynasty of Ur", band: "neareast", points: [[-2112, 0.2], [-2050, 0.3], [-2004, 0.15]] },
  { id: "old-babylon", name: "Old Babylon", band: "neareast", points: [[-1894, 0.1], [-1760, 0.4], [-1595, 0.15]] },
  { id: "hittite-empire", name: "Hittites", band: "neareast", points: [[-1650, 0.2], [-1450, 0.25], [-1300, 0.4], [-1235, 0.45], [-1180, 0.3]] },
  { id: "kassites", name: "Kassite Babylon", band: "neareast", points: [[-1590, 0.15], [-1400, 0.25], [-1155, 0.15]] },
  { id: "assyria", name: "Assyria", band: "neareast", points: [[-1365, 0.15], [-1220, 0.4], [-1050, 0.15], [-850, 0.4], [-730, 0.9], [-670, 1.4], [-609, 0.3]] },
  { id: "medes", name: "Medes", band: "neareast", points: [[-670, 0.3], [-585, 2.8], [-550, 2.8]] },
  { id: "new-babylon", name: "Babylon", band: "neareast", points: [[-626, 0.2], [-600, 0.5], [-562, 0.5], [-539, 0.45]] },
  { id: "persia", name: "Persian Empire", band: "neareast", points: [[-550, 2.8], [-500, 5.5], [-400, 4.8], [-330, 4.4]] },
  { id: "seleucids", name: "Seleucids", band: "neareast", points: [[-312, 3], [-301, 3.9], [-240, 2.4], [-200, 2.6], [-140, 0.6], [-63, 0.1]] },
  { id: "parthians", name: "Parthia", band: "neareast", points: [[-247, 0.3], [-140, 1.8], [1, 2.8], [224, 2.6]] },
  { id: "sasanians", name: "Sasanian Persia", band: "neareast", points: [[224, 2.6], [550, 3.5], [622, 4.5], [651, 1.5]] },
  { id: "caliphs", name: "The caliphs", band: "neareast", points: [[632, 2.5], [655, 6.4], [720, 11.1], [750, 11.1], [850, 4.6], [945, 1.2], [1258, 0.4]] },
  { id: "seljuks", name: "Seljuks", band: "neareast", points: [[1037, 1], [1080, 3.9], [1194, 0.8]] },
  { id: "ilkhans", name: "Mongol Persia", band: "neareast", points: [[1256, 2.4], [1310, 3.7], [1335, 2]] },
  { id: "timur", name: "Timur's empire", band: "neareast", points: [[1370, 1.5], [1405, 4.4], [1450, 2], [1507, 0.8]] },
  { id: "ottomans", name: "Ottoman Empire", band: "neareast", points: [[1299, 0.05], [1451, 0.7], [1521, 3.4], [1683, 5.2], [1800, 4], [1880, 2.6], [1922, 0.8]] },
  { id: "safavids", name: "Safavid Persia and Iran", band: "neareast", points: [[1501, 1.2], [1630, 2.9], [1736, 2], [1922, 1.6]] },
  { id: "modern-near-east", name: "Modern Middle East", band: "neareast", points: [[1922, 3], [1950, 6], [2026, 6.5]] },

  // Greece
  { id: "minoans", name: "Minoans", band: "greece", points: [[-2700, 0.04], [-1800, 0.12], [-1450, 0.06]] },
  { id: "mycenaeans", name: "Mycenae", band: "greece", points: [[-1600, 0.06], [-1300, 0.15], [-1150, 0.05]] },
  { id: "city-states", name: "Greek cities", band: "greece", points: [[-800, 0.08], [-480, 0.4], [-400, 0.4], [-338, 0.3]] },
  { id: "alexander-empire", name: "Alexander", band: "greece", points: [[-338, 0.4], [-332, 2.6], [-323, 5.2], [-312, 0.9], [-200, 0.4], [-146, 0.15]] },
  { id: "east-rome", name: "Eastern Rome, Byzantium", band: "greece", points: [[395, 2], [450, 2.1], [555, 2.8], [650, 1.4], [780, 0.8], [1025, 1.35], [1100, 0.6], [1180, 0.7], [1300, 0.25], [1453, 0.03]] },
  { id: "modern-greece", name: "Greece", band: "greece", points: [[1830, 0.06], [2026, 0.13]] },

  // Rome
  { id: "roman-republic-land", name: "Roman Republic", band: "rome", points: [[-509, 0.02], [-300, 0.1], [-200, 0.6], [-100, 1.2], [-44, 2], [-27, 2.8]] },
  { id: "roman-empire", name: "Roman Empire", band: "rome", points: [[-27, 2.8], [14, 3.8], [117, 5], [250, 4.5], [390, 4.4], [395, 2.4], [440, 1.6], [476, 0.3]] },
  { id: "italy", name: "Italian cities and the popes", band: "rome", points: [[756, 0.08], [1200, 0.25], [1500, 0.3], [1861, 0.3]] },
  { id: "modern-italy", name: "Italy", band: "rome", points: [[1861, 0.3], [1938, 2.5], [1946, 0.3], [2026, 0.3]] },

  // Europe
  { id: "celtic-peoples", name: "Celtic peoples", band: "europe", points: [[-800, 0.4], [-300, 1.4], [-120, 0.9], [-50, 0.2]] },
  { id: "franks", name: "The Franks", band: "europe", points: [[481, 0.2], [560, 0.7], [800, 1.2], [843, 1]] },
  { id: "vikings-rus", name: "Kyivan Rus", band: "europe", points: [[882, 0.6], [1000, 2.1], [1130, 1.6], [1240, 0.8]] },
  { id: "holy-roman-empire", name: "Holy Roman Empire", band: "europe", points: [[962, 0.7], [1050, 1], [1250, 0.9], [1600, 0.7], [1806, 0.6]] },
  { id: "spain", name: "Spain", band: "europe", points: [[1492, 0.5], [1540, 4], [1640, 7], [1780, 13.7], [1810, 13], [1830, 0.8], [1898, 0.5]] },
  { id: "huns", name: "Huns", band: "europe", points: [[370, 1], [441, 4], [454, 1.5]] },
  { id: "portugal", name: "Portugal", band: "europe", points: [[1415, 0.1], [1540, 0.6], [1700, 3], [1820, 5.5], [1826, 1.2], [1900, 2], [1974, 2], [1976, 0.1]] },
  { id: "russia", name: "Russia", band: "europe", points: [[1400, 0.4], [1500, 1.5], [1600, 5], [1700, 14], [1800, 17], [1895, 22.8], [1950, 22.4], [1990, 22.4], [1992, 17.1], [2026, 17.1]] },
  { id: "france", name: "France", band: "europe", points: [[987, 0.3], [1500, 0.5], [1660, 1.5], [1754, 4.5], [1765, 0.8], [1812, 2.1], [1830, 0.8], [1890, 7], [1920, 11.5], [1950, 11], [1963, 0.7], [1990, 0.6]] },
  { id: "britain-empire", name: "British Empire", band: "europe", points: [[1600, 0.2], [1700, 1.5], [1765, 6], [1790, 4.5], [1860, 20], [1920, 35.5], [1946, 28], [1965, 1.5], [1990, 0.4]] },
  { id: "germany", name: "Germany", band: "europe", points: [[1871, 0.6], [1912, 3.4], [1920, 0.5], [1942, 3.6], [1946, 0.4], [1990, 0.4]] },
  { id: "eu", name: "European Union", band: "europe", points: [[1993, 2.4], [2005, 4], [2026, 4.2]] },

  // India
  { id: "indus", name: "Indus cities", band: "india", points: [[-2700, 0.2], [-2400, 0.6], [-1900, 0.3]] },
  { id: "vedic", name: "Vedic kingdoms", band: "india", points: [[-1500, 0.12], [-800, 0.35], [-400, 0.8], [-322, 1]] },
  { id: "maurya", name: "Maurya Empire", band: "india", points: [[-322, 1.4], [-250, 5], [-185, 1]] },
  { id: "satavahana", name: "Satavahanas", band: "india", points: [[-120, 0.4], [100, 0.9], [220, 0.3]] },
  { id: "kushans", name: "Kushans", band: "india", points: [[30, 0.8], [150, 2.2], [240, 1.2], [350, 0.2]] },
  { id: "gupta-empire", name: "Gupta Empire", band: "india", points: [[320, 0.6], [400, 3.5], [470, 2.8], [550, 0.4]] },
  { id: "indian-kingdoms", name: "Pala, Pratihara, Rashtrakuta", band: "india", points: [[606, 0.9], [700, 0.7], [860, 1.6], [1000, 1]] },
  { id: "cholas", name: "Cholas", band: "india", points: [[950, 0.3], [1030, 1], [1279, 0.3]] },
  { id: "delhi", name: "Delhi Sultanate", band: "india", points: [[1206, 1.2], [1312, 3.2], [1400, 0.8], [1526, 0.6]] },
  { id: "vijayanagara", name: "Vijayanagara", band: "india", points: [[1336, 0.4], [1450, 0.9], [1565, 0.7], [1646, 0.2]] },
  { id: "mughal", name: "Mughal Empire", band: "india", points: [[1526, 1], [1600, 2.5], [1690, 4], [1750, 1.6], [1800, 0.2]] },
  { id: "marathas", name: "Marathas", band: "india", points: [[1674, 0.3], [1760, 2.5], [1818, 0.8]] },
  { id: "modern-india", name: "India and its neighbors", band: "india", points: [[1947, 4.4], [2026, 4.4]] },

  // East Asia
  { id: "xia-dynasty", name: "Xia (tradition)", band: "eastasia", points: [[-2070, 0.2], [-1800, 0.45], [-1600, 0.4]] },
  { id: "shang", name: "Shang", band: "eastasia", points: [[-1600, 0.4], [-1300, 1], [-1120, 1.25], [-1046, 1]] },
  { id: "zhou-dynasty", name: "Zhou and the warring states", band: "eastasia", points: [[-1046, 1], [-800, 1], [-500, 1.4], [-300, 2], [-221, 2.2]] },
  { id: "qin-dynasty", name: "Qin", band: "eastasia", points: [[-221, 2.3], [-206, 2.3]] },
  { id: "xiongnu", name: "Xiongnu", band: "eastasia", points: [[-209, 2], [-176, 9], [-120, 4], [-50, 1.5]] },
  { id: "han-dynasty", name: "Han", band: "eastasia", points: [[-206, 2.5], [-110, 5.5], [-50, 6], [23, 4.7], [100, 6.5], [220, 4]] },
  { id: "jin", name: "Three Kingdoms to the Sui", band: "eastasia", points: [[220, 3], [280, 3.1], [350, 2.6], [450, 3], [589, 3], [618, 3.1]] },
  { id: "gokturks", name: "Turks of the steppe", band: "eastasia", points: [[552, 4], [560, 6], [620, 3], [744, 1]] },
  { id: "tang-dynasty", name: "Tang", band: "eastasia", points: [[618, 3.1], [660, 4.9], [715, 5.4], [800, 3.8], [907, 1.5]] },
  { id: "tibet", name: "Tibet", band: "eastasia", points: [[618, 1], [680, 3], [800, 4.6], [842, 1.5]] },
  { id: "song-dynasty", name: "Song", band: "eastasia", points: [[960, 1.5], [980, 3.1], [1120, 2.9], [1130, 2.1], [1279, 1.8]] },
  { id: "liao-jin", name: "Liao and Jin", band: "eastasia", points: [[916, 1.5], [950, 2.6], [1120, 2.4], [1200, 2.3], [1234, 1]] },
  { id: "mongols", name: "Mongol Empire", band: "eastasia", points: [[1206, 4], [1227, 13], [1279, 24], [1310, 24], [1340, 13], [1368, 5], [1400, 2]] },
  { id: "ming", name: "Ming", band: "eastasia", points: [[1368, 3.1], [1420, 6.5], [1500, 5], [1644, 3.5]] },
  { id: "qing-dynasty", name: "Qing", band: "eastasia", points: [[1644, 4.9], [1700, 8.8], [1790, 14.7], [1860, 12], [1912, 11]] },
  { id: "china-modern", name: "China", band: "eastasia", points: [[1912, 9], [1950, 9.3], [2026, 9.6]] },
  { id: "japan-empire", name: "Japan", band: "eastasia", points: [[1868, 0.4], [1910, 0.7], [1938, 2.5], [1942, 7.4], [1946, 0.4], [2026, 0.4]] },
  { id: "southeast-asia", name: "Khmer and Srivijaya", band: "eastasia", points: [[680, 0.5], [900, 0.8], [1180, 1], [1431, 0.4]] },

  // Africa
  { id: "kerma-kush", name: "Kerma", band: "africa", points: [[-2500, 0.08], [-1700, 0.3], [-1500, 0.1]] },
  { id: "kush", name: "Kush", band: "africa", points: [[-1000, 0.2], [-760, 0.6], [-715, 1.5], [-655, 0.6], [100, 0.4], [350, 0.1]] },
  { id: "carthage-empire", name: "Carthage", band: "africa", points: [[-814, 0.03], [-500, 0.25], [-220, 0.3], [-200, 0.15], [-146, 0.05]] },
  { id: "aksum-kingdom", name: "Aksum", band: "africa", points: [[80, 0.2], [350, 1.25], [600, 0.6], [940, 0.2]] },
  { id: "ghana", name: "Ghana", band: "africa", points: [[700, 0.2], [1067, 1.2], [1230, 0.3]] },
  { id: "almohads", name: "Almoravids, Almohads", band: "africa", points: [[1050, 0.6], [1120, 1], [1150, 2.3], [1200, 2], [1269, 0.4]] },
  { id: "ethiopia", name: "Ethiopia", band: "africa", points: [[1137, 0.25], [1450, 0.6], [1700, 0.4], [1900, 1.1], [1957, 1.2]] },
  { id: "mali", name: "Mali", band: "africa", points: [[1235, 0.4], [1380, 1.1], [1450, 0.6], [1600, 0.1]] },
  { id: "songhai-empire", name: "Songhai", band: "africa", points: [[1464, 0.5], [1550, 0.8], [1591, 0.4]] },
  { id: "bornu", name: "Bornu, Benin, Ashanti", band: "africa", points: [[1500, 0.3], [1650, 0.6], [1850, 0.7], [1900, 0.2]] },
  { id: "free-africa", name: "Independent Africa", band: "africa", points: [[1956, 3], [1961, 16], [1976, 27], [2026, 29]] },

  // The Americas
  { id: "norte-chico", name: "Caral", band: "americas", points: [[-3000, 0.02], [-2300, 0.06], [-1800, 0.02]] },
  { id: "olmecs", name: "Olmec", band: "americas", points: [[-1400, 0.04], [-1000, 0.12], [-400, 0.05]] },
  { id: "teotihuacan-city", name: "Teotihuacan", band: "americas", points: [[-100, 0.04], [350, 0.25], [550, 0.08]] },
  { id: "maya-cities", name: "Maya cities", band: "americas", points: [[-300, 0.05], [250, 0.2], [700, 0.35], [900, 0.12], [1200, 0.15], [1500, 0.1]] },
  { id: "wari", name: "Wari and Tiwanaku", band: "americas", points: [[600, 0.3], [800, 0.6], [1050, 0.2]] },
  { id: "mississippi", name: "Mississippi towns", band: "americas", points: [[900, 0.06], [1100, 0.3], [1400, 0.12]] },
  { id: "aztecs", name: "Aztecs", band: "americas", points: [[1428, 0.06], [1520, 0.25], [1522, 0.2]] },
  { id: "inca-empire", name: "Inca", band: "americas", points: [[1438, 0.2], [1475, 1.2], [1527, 2], [1533, 1.6]] },
  { id: "usa", name: "United States", band: "americas", points: [[1776, 1], [1783, 2.3], [1803, 4.4], [1853, 7.8], [1900, 9.7], [2026, 9.8]] },
  { id: "latin-america", name: "Latin America", band: "americas", points: [[1810, 0.5], [1825, 17], [1900, 19], [2026, 20]] },
  { id: "canada", name: "Canada", band: "americas", points: [[1867, 2], [1931, 9.6], [2026, 10]] },
];
