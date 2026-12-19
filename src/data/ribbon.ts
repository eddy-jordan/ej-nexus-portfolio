export interface RibbonCard {
  slug: string;
  title: string;
  /** Filename under public/ribbon/, resolved with BASE_URL at render time. */
  file: string;
}

/**
 * Screenshots of this portfolio's own live projects, used as the ribbon's card
 * textures. The first 6 land in the closing grid; the last 2 only ever appear
 * on the ribbon itself, same split RibbonHero's source material used.
 */
export const ribbonCards: RibbonCard[] = [
  { slug: "mlops-portfolio", title: "MLOps Portfolio", file: "mlops-portfolio.jpg" },
  { slug: "aromallure", title: "Aromallure", file: "aromallure.jpg" },
  { slug: "stride-shoe-store", title: "STRIDE", file: "stride-shoe-store.jpg" },
  { slug: "cloth-store", title: "Cloth Store", file: "cloth-store.jpg" },
  { slug: "thefacialmask-store", title: "The Facial Mask Store", file: "thefacialmask-store.jpg" },
  { slug: "diabetes-risk-predictor", title: "Diabetes Risk Predictor", file: "diabetes-risk-predictor.jpg" },
  { slug: "loan-approval-predictor", title: "Loan Approval Predictor", file: "loan-approval-predictor.jpg" },
  { slug: "house-price-prediction", title: "House Price Prediction", file: "house-price-prediction.jpg" },
];
