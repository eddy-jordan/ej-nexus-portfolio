export interface ShowcaseCard {
  slug: string;
  title: string;
  /** Filename under src/assets/showcase/, resolved against projects.ts by slug. */
  file: string;
}

/**
 * Screenshots of this portfolio's own live projects, used by Showcase.astro's
 * reveal strip. Deliberately plain astro:assets files (not a 3D ribbon), see
 * CLAUDE.md for why the earlier WebGL version was replaced.
 */
export const showcaseCards: ShowcaseCard[] = [
  { slug: "mlops-portfolio", title: "MLOps Portfolio", file: "mlops-portfolio.jpg" },
  { slug: "aromallure", title: "Aromallure", file: "aromallure.jpg" },
  { slug: "thefacialmask-store", title: "The Facial Mask Store", file: "thefacialmask-store.jpg" },
  { slug: "stride-shoe-store", title: "STRIDE", file: "stride-shoe-store.jpg" },
  { slug: "cloth-store", title: "Cloth Store", file: "cloth-store.jpg" },
  { slug: "diabetes-risk-predictor", title: "Diabetes Risk Predictor", file: "diabetes-risk-predictor.jpg" },
  { slug: "loan-approval-predictor", title: "Loan Approval Predictor", file: "loan-approval-predictor.jpg" },
  { slug: "house-price-prediction", title: "House Price Prediction", file: "house-price-prediction.jpg" },
];
