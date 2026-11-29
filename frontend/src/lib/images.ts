// Real photos (Unsplash licence: free to use, hot-linked from their CDN).
// Swap for MineNet's own photography when it exists.

const u = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const PHOTOS = {
  hero: u("1786209273552-3b57dec47c94", 1400), // haul truck in an open-pit mine
  pit: u("1625496146061-ab953566e1ea", 1800), // terraced open-pit mine from above
  engineer: u("1659353586512-bcc4c7182d01", 900), // engineer with a tablet on site
  hills: u("1647891684895-15c5b831fde1", 1600), // green hills
  site: u("1709489662983-3674d790b224", 1400), // truck on a mine road
  workers: u("1562167055-1afdc7ac7bca", 1400), // workers at a site
};

/** Photo for each mineral (ore samples; generic dark ore where no specific photo exists). */
const MINERALS: Record<string, string> = {
  Gold: "1737815914093-becb6c9ac064",
  Coltan: "1632734825563-e180215f0c90",
  Tantalum: "1609216970141-d981d693484a",
  Cassiterite: "1686071140689-1d84d0a5169d",
  Tin: "1630189179044-54e9d1de75e2",
  Wolframite: "1701542206760-b13339bd226d",
};
export const mineralPhoto = (mineral: string, w = 600) => u(MINERALS[mineral] ?? MINERALS.Coltan, w);
