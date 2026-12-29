import { COMPANY } from "./catalog";

// The head office pin. Both offices, with their own maps, live in COMPANY.locations.
const headOffice = COMPANY.locations[0];

export const officeMap = {
  url: headOffice.mapsUrl,
  latitude: headOffice.coordinates.lat,
  longitude: headOffice.coordinates.lng,
};

export const officeMapEmbed = headOffice.embedUrl;
