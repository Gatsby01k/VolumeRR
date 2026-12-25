/** Direction of the sun over a place. Accurate to about a degree. */
export function sunOver(date: Date, longitude: number, latitude: number) {
  const rad = Math.PI / 180;
  const days = date.getTime() / 86400000 - 10957.5;
  const mean = (357.529 + 0.98560028 * days) * rad;
  const long =
    (280.459 +
      0.98564736 * days +
      1.915 * Math.sin(mean) +
      0.02 * Math.sin(2 * mean)) *
    rad;
  const tilt = 23.439 * rad;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(long));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long));
  const sidereal = (280.46061837 + 360.98564736629 * days + longitude) * rad;
  const hour = sidereal - ascension;
  const lat = latitude * rad;
  const altitude = Math.asin(
    Math.sin(lat) * Math.sin(declination) +
      Math.cos(lat) * Math.cos(declination) * Math.cos(hour),
  );
  const azimuth = Math.atan2(
    -Math.sin(hour),
    Math.tan(declination) * Math.cos(lat) - Math.sin(lat) * Math.cos(hour),
  );
  return {
    altitude: altitude / rad,
    azimuth: (((azimuth / rad) % 360) + 360) % 360,
  };
}
