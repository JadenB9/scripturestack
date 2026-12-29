/**
 * The atlas is a Mercator map cut to the lands of the Bible. Map units run from
 * 0,0 in the north-west corner, 400 to a degree of longitude.
 */

/** west, south, east, north: from Tarshish in Spain to Susa, and from the Black Sea down to Sheba and Cush */
export const BOUNDS = [-11, 12, 56, 47];

const UNITS = 400;
const mercator = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
const TOP = mercator(BOUNDS[3]);

/** @param {[number, number] | number[]} lonLat @returns {[number, number]} */
export function project([lon, lat]) {
  return [(lon - BOUNDS[0]) * UNITS, (TOP - mercator(lat)) * UNITS];
}

/** The latitude of a map unit. @param {number} y */
export const latitude = (y) => (Math.atan(Math.exp(((TOP - y / UNITS) * Math.PI) / 180)) * 360) / Math.PI - 90;

export const WIDTH = (BOUNDS[2] - BOUNDS[0]) * UNITS;
export const HEIGHT = Math.round((TOP - mercator(BOUNDS[1])) * UNITS);
