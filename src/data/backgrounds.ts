export interface BackgroundScene {
  file: string;
  label: string;
  /** Two-stop accent gradient that replaces the brand violet->cyan while this
   *  scene is active, picked to match the image's own glow color. */
  accentA: string;
  accentB: string;
}

export const backgroundScenes: BackgroundScene[] = [
  {
    file: "bg-01-blue-shards.jpg",
    label: "Blue",
    accentA: "#2563eb",
    accentB: "#38bdf8",
  },
  {
    file: "bg-02-red-hex.jpg",
    label: "Red",
    accentA: "#dc2626",
    accentB: "#f43f5e",
  },
  {
    file: "bg-03-amber-lava.jpg",
    label: "Amber",
    accentA: "#ea580c",
    accentB: "#facc15",
  },
  {
    file: "bg-04-purple-swirl.jpg",
    label: "Purple",
    accentA: "#8b5cf6",
    accentB: "#d946ef",
  },
  {
    file: "bg-05-gold-circuit.jpg",
    label: "Gold",
    accentA: "#b45309",
    accentB: "#fcd34d",
  },
];
