export interface DesignPiece {
  slug: string;
  title: string;
  client: string;
  type: string;
  file: string;
  description: string;
}

export const designPieces: DesignPiece[] = [
  {
    slug: "aromallure-black-friday",
    title: "Black Friday Campaign",
    client: "Aromallure",
    type: "Social media flyer",
    file: "design-01-aromallure-black-friday.webp",
    description: "A limited-time promotional flyer built around the brand's gold-on-maroon identity, with a countdown badge and clear discount hierarchy for a two-day sale.",
  },
  {
    slug: "kiki-beauty-store",
    title: "Glow Starts Here",
    client: "Kiki's Beauty Store",
    type: "Brand launch flyer",
    file: "design-02-kiki-beauty-store.webp",
    description: "A playful, scrapbook-style product showcase for a beauty brand's new stock drop, using a magenta palette and taped-polaroid category cards.",
  },
  {
    slug: "aromallure-girlfriends-day",
    title: "Girlfriend's Day Special",
    client: "Aromallure",
    type: "Promotional flyer",
    file: "design-03-aromallure-girlfriend-day.webp",
    description: "A week-long perfume sale announcement in a deep purple and gold palette, staging three hero products as overlapping cards beneath the campaign headline.",
  },
  {
    slug: "mk-clothing",
    title: "M&K Clothing",
    client: "M&K Clothing",
    type: "Catalog flyer",
    file: "design-04-mk-clothing.png",
    description: "A black-and-gold luxury fashion catalog layout numbering five featured pieces against a monogram wordmark, built for a multi-category clothing storefront.",
  },
];
