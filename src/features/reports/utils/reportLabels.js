import { SOURCE_OPTIONS } from "@/features/leads/utils/leadFormatters";
export const leadSources = {
  ...Object.fromEntries(SOURCE_OPTIONS.map((x) => [x.value, x.label])),
  landing: "Сайт",
  social: "Соціальні мережі",
};
