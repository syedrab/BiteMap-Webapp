// Reverse geocoding utility to convert coordinates to city names
// Uses BigDataCloud free API (no API key required)

// In-memory cache for geocoding results
const geocodeCache = new Map<string, string>();

interface BigDataCloudResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

/**
 * Convert coordinates to a human-readable city/locality name
 * Returns null if geocoding fails
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  // Round to 1 decimal place for caching (~10km precision)
  const roundedLat = Math.round(lat * 10) / 10;
  const roundedLng = Math.round(lng * 10) / 10;
  const cacheKey = `${roundedLat},${roundedLng}`;

  // Check cache first
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${roundedLat}&longitude=${roundedLng}&localityLanguage=en`,
      { next: { revalidate: 86400 } } // Cache for 24 hours
    );

    if (!response.ok) {
      return null;
    }

    const data: BigDataCloudResponse = await response.json();

    // Try city first, then locality, then state/province
    const locationName = data.city || data.locality || data.principalSubdivision;

    if (locationName) {
      geocodeCache.set(cacheKey, locationName);
      return locationName;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Batch reverse geocode multiple coordinates
 * Returns a Map of "lat,lng" -> "City Name"
 */
export async function batchReverseGeocode(
  coordinates: Array<{ lat: number; lng: number }>
): Promise<Map<string, string>> {
  const results = new Map<string, string>();

  // Deduplicate coordinates by rounding
  const uniqueCoords = new Map<string, { lat: number; lng: number }>();
  for (const coord of coordinates) {
    const roundedLat = Math.round(coord.lat * 10) / 10;
    const roundedLng = Math.round(coord.lng * 10) / 10;
    const key = `${roundedLat},${roundedLng}`;
    if (!uniqueCoords.has(key)) {
      uniqueCoords.set(key, { lat: roundedLat, lng: roundedLng });
    }
  }

  // Process in batches of 5 to avoid rate limiting
  const entries = Array.from(uniqueCoords.entries());
  const batchSize = 5;

  for (let i = 0; i < entries.length; i += batchSize) {
    const batch = entries.slice(i, i + batchSize);
    const promises = batch.map(async ([key, coord]) => {
      const name = await reverseGeocode(coord.lat, coord.lng);
      if (name) {
        results.set(key, name);
      }
    });
    await Promise.all(promises);
  }

  return results;
}
