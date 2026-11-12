// The places a car can be picked up from. Used by the staff "Add a car" form
// and by the customer search. Edit this list to match your real branches.
export const LOCATIONS = ["Downtown Toronto, ON", "Downtown Vancouver, BC", "Downtown Montréal, QC", 
  "Toronto Pearson International Airport (YYZ), ON" , "Vancouver International Airport (YVR), BC", "Montréal-Trudeau Airport (YUL), QC",
  "Calgary International Airport (YYC), AB", "Edmonton International Airport (YEG), AB", "Midtown Toronto (Yonge & Eglinton), ON", 
  "Midtown Montréal (Plateau-Mont-Royal), QC", "Midtown Vancouver (Broadway Corridor), BC", "Midtown Calgary (Beltline / 17th Ave), AB"] as const;

export type Location = (typeof LOCATIONS)[number];

export const isLocation = (value: string): value is Location =>
  (LOCATIONS as readonly string[]).includes(value);
