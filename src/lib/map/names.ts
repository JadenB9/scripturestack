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
  area("The Great Sea", 27.6, 33.9, 22, 0, 0.5, true),
  area("Aegean Sea", 25.1, 38.6, 14, 0.05, 0.6, true),
  area("Black Sea", 35, 43.3, 17, 0, 0.4, true),
  area("Red Sea", 36.3, 25.1, 15, 0, 0.4, true),
  area("Persian Gulf", 50.4, 28.4, 13, 0.05, 0.4, true),
  area("Adriatic Sea", 16.2, 42.6, 13, 0.05, 0.4, true),
  area("Salt Sea", 35.47, 31.38, 13, 0.35, 5, true),
  area("Sea of Galilee", 35.6, 32.8, 12, 1.2, 5, true),
  area("Egypt", 30.4, 27.6, 19, 0, 0.7),
  area("Sinai", 33.75, 29.45, 15, 0.12, 1.2),
  area("Arabia", 41, 28, 20, 0, 0.6),
  area("Assyria", 42.6, 35.5, 17, 0, 0.7),
  area("Babylonia", 45.4, 31.9, 16, 0, 0.7),
  area("Elam", 48.6, 32.1, 14, 0.07, 0.7),
  area("Media", 48.2, 35.2, 14, 0.05, 0.6),
  area("Syria", 38.2, 34.7, 16, 0.05, 0.7),
  area("Cilicia", 35.1, 37.05, 13, 0.1, 0.8),
  area("Cappadocia", 35.6, 38.7, 15, 0.05, 0.6),
  area("Galatia", 32.6, 39.4, 15, 0.05, 0.6),
  area("Asia", 28.8, 38.7, 16, 0.05, 0.6),
  area("Lycia", 29.7, 36.65, 12, 0.14, 0.9),
  area("Macedonia", 21.8, 41.3, 14, 0.05, 0.6),
  area("Achaia", 22.1, 37.6, 12, 0.1, 0.8),
  area("Italy", 14.2, 41.4, 15, 0.04, 0.5),
  area("Crete", 24.9, 35.25, 12, 0.1, 0.8),
  area("Cyprus", 33.1, 35.05, 12, 0.1, 0.8),
  area("Galilee", 35.35, 32.9, 14, 0.5, 5),
  area("Samaria", 35.15, 32.4, 14, 0.5, 1.6),
  area("Judah", 34.95, 31.45, 14, 0.4, 3),
  area("Philistia", 34.55, 31.6, 12, 0.6, 3),
  area("Phoenicia", 35.45, 33.75, 12, 0.35, 2),
  area("Gilead", 35.85, 32.35, 13, 0.4, 3),
  area("Ammon", 36.1, 31.95, 13, 0.4, 3),
  area("Moab", 35.85, 31.4, 13, 0.35, 3),
  area("Edom", 35.6, 30.5, 13, 0.25, 2),
  area("Negev", 34.75, 30.85, 13, 0.4, 2),
];
