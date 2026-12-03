import { Literata, Manrope, Montserrat, Nunito_Sans, Pixelify_Sans, Rubik } from "next/font/google";

const montserrat = Montserrat({ subsets: ["cyrillic"], weight: ["500", "600", "700", "800"], variable: "--font-montserrat", display: "swap" });
const manrope = Manrope({ subsets: ["latin", "cyrillic"], weight: ["500", "600", "700", "800"], variable: "--font-manrope", display: "swap", preload: false });
const rubik = Rubik({ subsets: ["latin", "cyrillic"], weight: ["500", "600", "700", "800"], variable: "--font-rubik", display: "swap", preload: false });
const pixelify = Pixelify_Sans({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700"], variable: "--font-pixelify", display: "swap", preload: false });
const nunito = Nunito_Sans({ subsets: ["latin", "cyrillic"], weight: ["500", "600", "700", "800"], variable: "--font-nunito", display: "swap", preload: false });
const literata = Literata({ subsets: ["latin", "cyrillic"], weight: ["600", "700"], variable: "--font-literata", display: "swap", preload: false });

export const fontVars = [montserrat, manrope, rubik, pixelify, nunito, literata].map((f) => f.variable).join(" ");
