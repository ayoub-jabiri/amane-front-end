/** OpenStreetMap link to a public grid cell centre (opens in a new tab; never sent anywhere else). */
export function mapUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}
