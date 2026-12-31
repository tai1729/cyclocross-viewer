const FONT_CSS = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@800&text=";

/** 使う文字だけの太字フォント。取得できなければ null（標準の字形で描く）。 */
export async function loadShareImageFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const characters = [...new Set(text)].sort().join("");
    const signal = AbortSignal.timeout(4000);
    const css = await fetch(FONT_CSS + encodeURIComponent(characters), { signal });
    const url = (await css.text()).match(/src: url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\) format\('truetype'\)/)?.[1];
    if (!css.ok || !url) return null;
    const font = await fetch(url, { signal });
    return font.ok ? await font.arrayBuffer() : null;
  } catch {
    return null;
  }
}
