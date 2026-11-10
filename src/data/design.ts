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
  {
    slug: "living-faith-church",
    title: "Winners Satellite Fellowship",
    client: "Living Faith Church, Winners' Chapel Akure",
    type: "Event flyer",
    file: "design-05-living-faith-church.webp",
    description: "A recurring-fellowship announcement set over a dusk aerial cityscape, with an ornate gold frame and bold day/time pills carrying the key details at a glance.",
  },
  {
    slug: "ej-nexus-services",
    title: "Digital Work That Elevates Your Brand",
    client: "ej_nexus",
    type: "Business flyer",
    file: "design-06-ej-nexus-services.webp",
    description: "A self-promotional service flyer for my own web development and design practice, pairing a moody product shot with a clean four-service breakdown and a direct WhatsApp call to action.",
  },
  {
    slug: "aromallure-collection",
    title: "Elegance in a Bottle",
    client: "Aromallure",
    type: "Brand catalog flyer",
    file: "design-07-aromallure-collection.webp",
    description: "A general brand flyer staging the full fragrance shelf against a soft cream backdrop, with the hand-drawn gold logo up top and every contact channel laid out for ongoing orders rather than a time-boxed sale.",
  },
];
