export interface DoshaProfile {
  id: "vata" | "pitta" | "kapha";
  name: string;
  hindi: string;
  elements: string;
  characteristics: string[];
  imbalance: string[];
  balance: string[];
}

export const doshas: DoshaProfile[] = [
  {
    id: "vata",
    name: "Vata Dosha",
    hindi: "वात दोष",
    elements: "Vayu + Akash (Air + Space)",
    characteristics: ["Patla shareer, halka weight", "Sukhi twacha aur baal", "Creative aur quick thinking", "Thanda pasand nahi", "Jaldi bhoolne wale", "Light sleeper"],
    imbalance: ["Anxiety aur nervousness", "Dry skin aur constipation", "Joint pain aur body ache", "Insomnia aur fatigue", "Gas aur bloating"],
    balance: ["Warm aur oily foods khayein", "Regular routine follow karein", "Adequate rest lein", "Oil massage karein", "Garam pani piyein"],
  },
  {
    id: "pitta",
    name: "Pitta Dosha",
    hindi: "पित्त दोष",
    elements: "Agni + Jal (Fire + Water)",
    characteristics: ["Medium body frame", "Strong appetite", "Sharp intellect", "Natural leaders", "Garmi zyada lagti hai", "Competitive nature"],
    imbalance: ["Acidity aur heartburn", "Skin rashes aur inflammation", "Gussa aur irritability", "Excessive sweating", "Hair fall aur premature greying"],
    balance: ["Cooling foods khayein", "Spicy aur oily avoid karein", "Meditation karein", "Cool environment mein rahein", "Nariyal pani piyein"],
  },
  {
    id: "kapha",
    name: "Kapha Dosha",
    hindi: "कफ दोष",
    elements: "Prithvi + Jal (Earth + Water)",
    characteristics: ["Heavy body structure", "Smooth, oily skin", "Calm aur patient", "Strong memory", "Deep sleeper", "Slow but steady"],
    imbalance: ["Weight gain aur obesity", "Lethargy aur laziness", "Sinus aur congestion", "Water retention", "Depression"],
    balance: ["Light aur warm foods khayein", "Regular exercise karein", "Heavy foods avoid karein", "Subah jaldi uthein", "Honey use karein"],
  },
];