import type { MeetCategory } from "@/lib/types";

const GROUPS: readonly [RegExp, string][] = [
  [/kids|^CK/i, "キッズ"],
  [/junior|^(MJ|WJ|CJ|J|MU|WU|U)\d*$|^(MU|WU|U)\d/i, "ジュニア・U"],
  [/^(MM|WM|CM|M\d|A\d)/i, "マスターズ・年代別"],
  [/women|^(WE|CL|W\d)/i, "女子"],
  [/men|^(ME|E\d|C\d)/i, "男子"],
];

export function getCategoryGroupLabel(name: string): string {
  return GROUPS.find(([pattern]) => pattern.test(name.trim()))?.[1] ?? "その他";
}

/** 並びは変えず、同じ種類が続く部分だけをまとめる。 */
export function groupConsecutiveCategories(
  categories: readonly MeetCategory[],
): { label: string; categories: MeetCategory[] }[] {
  const groups: { label: string; categories: MeetCategory[] }[] = [];
  for (const category of categories) {
    const label = getCategoryGroupLabel(category.name);
    const last = groups.at(-1);
    if (last?.label === label) last.categories.push(category);
    else groups.push({ label, categories: [category] });
  }
  return groups;
}
