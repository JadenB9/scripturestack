/** Names of lands and waters on the map: [name, lon, lat, size, shown from, shown up to] in pixels per map unit. */
export type AreaName = {
  name: string;
  lon: number;
  lat: number;
  size: number;
  from: number;
  to: number;
  water?: boolean;
};

const area = (
  name: string,
  lon: number,
  lat: number,
  size: number,
  from: number,
  to: number,
  water = false,
): AreaName => ({ name, lon, lat, size, from, to, water });

export const AREA_NAMES: AreaName[] = [
  area("The Great Sea", 19.5, 34.6, 19, 0, 0.09, true),
  area("The Great Sea", 27.6, 33.9, 21, 0.09, 0.5, true),
  area("Aegean Sea", 25.1, 38.6, 13, 0.09, 0.6, true),
  area("Black Sea", 35, 43.3, 16, 0, 0.4, true),
  area("Red Sea", 38.2, 21.6, 14, 0, 0.4, true),
  area("Persian Gulf", 50.6, 27.8, 13, 0.06, 0.4, true),
  area("Adriatic Sea", 16.2, 42.6, 13, 0.08, 0.4, true),
  area("Salt Sea", 35.47, 31.38, 13, 0.35, 5, true),
  area("Sea of Galilee", 35.6, 32.8, 12, 1.2, 5, true),
  area("Egypt", 30.4, 27.6, 18, 0, 0.7),
  area("Sinai", 33.75, 29.45, 15, 0.12, 1.2),
  area("Arabia", 43.5, 25.4, 18, 0, 0.6),
  area("Assyria", 42.6, 35.5, 16, 0, 0.7),
  area("Babylonia", 45.4, 31.9, 15, 0.06, 0.7),
  area("Elam", 48.6, 31.9, 14, 0.09, 0.7),
  area("Media", 48.2, 35.6, 14, 0.06, 0.6),
  area("Syria", 38.2, 34.7, 15, 0.08, 0.7),
  area("Cilicia", 35.1, 37.05, 13, 0.14, 0.8),
  area("Cappadocia", 35.0, 38.65, 14, 0.09, 0.6),
  area("Galatia", 32.8, 39.2, 14, 0.06, 0.6),
  area("Asia", 28.8, 38.7, 15, 0.07, 0.6),
  area("Lycia", 29.7, 36.65, 12, 0.18, 0.9),
  area("Macedonia", 22.3, 41.05, 14, 0.06, 0.6),
  area("Achaia", 22.1, 37.6, 12, 0.14, 0.8),
  area("Italy", 14.2, 41.4, 15, 0.05, 0.5),
  area("Spain", -3.5, 39.6, 16, 0, 0.4),
  area("Cush", 32.6, 19.2, 16, 0, 0.4),
  area("Libya", 24.4, 31.4, 14, 0.05, 0.4),
  area("Crete", 24.9, 35.25, 12, 0.14, 0.8),
  area("Cyprus", 33.1, 35.05, 12, 0.12, 0.8),
  area("Midian", 35.2, 28.4, 13, 0.14, 1),
  area("Galilee", 35.3, 32.88, 14, 0.5, 5),
  area("Samaria", 35.15, 32.4, 14, 0.5, 1.6),
  area("Judah", 34.95, 31.45, 14, 0.4, 3),
  area("Philistia", 34.55, 31.6, 12, 0.6, 3),
  area("Phoenicia", 35.45, 33.75, 12, 0.35, 2),
  area("Gilead", 35.85, 32.35, 13, 0.4, 3),
  area("Ammon", 36.1, 31.95, 13, 0.4, 3),
  area("Moab", 35.85, 31.3, 13, 0.35, 3),
  area("Edom", 35.55, 30.45, 13, 0.25, 2),
  area("Negev", 34.85, 30.95, 13, 0.4, 2),
  area("Upper City", 35.2297, 31.774, 13, 14, 99),
  area("City of David", 35.2357, 31.7728, 12, 26, 99),
  area("Kidron Valley", 35.2392, 31.7752, 12, 14, 99, true),
  area("Hinnom Valley", 35.2292, 31.7678, 12, 14, 99, true),
];

/**
 * A plan of Jerusalem about AD 30, drawn when the map is close: the outer walls,
 * the line of the old north wall, Herod's temple platform and the two valleys.
 * The course of the walls follows the usual reconstruction and is only rough.
 */
export const JERUSALEM: Record<"walls" | "inner" | "platform" | "valleys", Array<Array<[lon: number, lat: number]>>> = {
  walls: [
    [
      [35.2277, 31.7763],
      [35.2275, 31.7745],
      [35.2277, 31.7722],
      [35.2283, 31.7703],
      [35.231, 31.7693],
      [35.2337, 31.7692],
      [35.2356, 31.7696],
      [35.2364, 31.7715],
      [35.2368, 31.7735],
      [35.23725, 31.7762],
      [35.23665, 31.78045],
      [35.23365, 31.78015],
      [35.2312, 31.7805],
      [35.2308, 31.7793],
      [35.2305, 31.7779],
      [35.23, 31.7765],
    ],
  ],
  inner: [
    [
      [35.2277, 31.7763],
      [35.23, 31.7765],
      [35.2341, 31.7768],
    ],
  ],
  platform: [
    [
      [35.23425, 31.7758],
      [35.23725, 31.7762],
      [35.23665, 31.78045],
      [35.23365, 31.78015],
    ],
  ],
  valleys: [
    [
      [35.2385, 31.784],
      [35.2382, 31.7805],
      [35.2385, 31.7775],
      [35.2378, 31.7745],
      [35.2369, 31.7715],
      [35.2362, 31.769],
      [35.238, 31.766],
      [35.2425, 31.763],
    ],
    [
      [35.2265, 31.7772],
      [35.2262, 31.7735],
      [35.2268, 31.7705],
      [35.2295, 31.7686],
      [35.233, 31.7682],
      [35.2362, 31.7687],
    ],
  ],
};
