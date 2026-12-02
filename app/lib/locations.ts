// The places a car can be picked up from. Used by the staff "Add a car" form
// and by the customer search. Edit this list to match your real branches.
export const LOCATIONS = ["Downtown Toronto, ON", "Downtown Vancouver, BC", "Downtown Montréal, QC",
  "Toronto Pearson International Airport (YYZ), ON" , "Vancouver International Airport (YVR), BC", "Montréal-Trudeau Airport (YUL), QC",
  "Calgary International Airport (YYC), AB", "Edmonton International Airport (YEG), AB", "Midtown Toronto (Yonge & Eglinton), ON",
  "Midtown Montréal (Plateau-Mont-Royal), QC", "Midtown Vancouver (Broadway Corridor), BC", "Midtown Calgary (Beltline / 17th Ave), AB"] as const;

export type Location = (typeof LOCATIONS)[number];

export const isLocation = (value: string): value is Location =>
  (LOCATIONS as readonly string[]).includes(value);

// ---- For the city-then-branch picker ----
// The strings above stay exactly as they are (they're saved on cars and bookings).
// This only adds how to group and label them. TypeScript makes sure every location is listed.

export type LocationInfo = {
  city: string;
  branch: string; // short name shown under the city, e.g. "Pearson Airport (YYZ)"
  airport: boolean;
};

export const LOCATION_INFO: Record<Location, LocationInfo> = {
  "Downtown Toronto, ON": { city: "Toronto", branch: "Downtown", airport: false },
  "Midtown Toronto (Yonge & Eglinton), ON": { city: "Toronto", branch: "Midtown (Yonge & Eglinton)", airport: false },
  "Toronto Pearson International Airport (YYZ), ON": { city: "Toronto", branch: "Pearson Airport (YYZ)", airport: true },
  "Downtown Montréal, QC": { city: "Montréal", branch: "Downtown", airport: false },
  "Midtown Montréal (Plateau-Mont-Royal), QC": { city: "Montréal", branch: "Midtown (Plateau-Mont-Royal)", airport: false },
  "Montréal-Trudeau Airport (YUL), QC": { city: "Montréal", branch: "Trudeau Airport (YUL)", airport: true },
  "Downtown Vancouver, BC": { city: "Vancouver", branch: "Downtown", airport: false },
  "Midtown Vancouver (Broadway Corridor), BC": { city: "Vancouver", branch: "Midtown (Broadway Corridor)", airport: false },
  "Vancouver International Airport (YVR), BC": { city: "Vancouver", branch: "Airport (YVR)", airport: true },
  "Midtown Calgary (Beltline / 17th Ave), AB": { city: "Calgary", branch: "Midtown (Beltline / 17th Ave)", airport: false },
  "Calgary International Airport (YYC), AB": { city: "Calgary", branch: "Airport (YYC)", airport: true },
  "Edmonton International Airport (YEG), AB": { city: "Edmonton", branch: "Airport (YEG)", airport: true },
};

/** Cities in the order the chips show them, each with its branches in LOCATION_INFO order. */
export const CITIES: { city: string; locations: Location[] }[] = (() => {
  const byCity = new Map<string, Location[]>();
  for (const [location, info] of Object.entries(LOCATION_INFO) as [Location, LocationInfo][]) {
    byCity.set(info.city, [...(byCity.get(info.city) ?? []), location]);
  }
  return [...byCity].map(([city, locations]) => ({ city, locations }));
})();

/** "Midtown Vancouver (Broadway Corridor), BC" -> "Vancouver · Midtown (Broadway Corridor)" */
export const shortLocationName = (location: string) =>
  isLocation(location) ? `${LOCATION_INFO[location].city} · ${LOCATION_INFO[location].branch}` : location;
