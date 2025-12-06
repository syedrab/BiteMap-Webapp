import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

let initialized = false;

function initializeLoader() {
  if (!initialized) {
    setOptions({
      key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
      v: 'weekly',
    });
    initialized = true;
  }
}

export async function loadGoogleMaps(): Promise<google.maps.MapsLibrary> {
  initializeLoader();
  return importLibrary('maps') as Promise<google.maps.MapsLibrary>;
}

export async function loadGoogleMapsWithMarkers(): Promise<{
  maps: google.maps.MapsLibrary;
  markers: google.maps.MarkerLibrary;
}> {
  initializeLoader();

  const [maps, markers] = await Promise.all([
    importLibrary('maps') as Promise<google.maps.MapsLibrary>,
    importLibrary('marker') as Promise<google.maps.MarkerLibrary>,
  ]);

  return { maps, markers };
}
