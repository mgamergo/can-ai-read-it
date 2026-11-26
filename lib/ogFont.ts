// Loads Bricolage Grotesque for OG images (satori needs TTF/OTF data). Falls back to the default font.
export async function displayFont(weight: 700 | 800, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@${weight}&text=${encodeURIComponent(text)}`, {
        next: { revalidate: 86400 },
      })
    ).text();
    const url = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    return await (await fetch(url, { next: { revalidate: 86400 } })).arrayBuffer();
  } catch {
    return null;
  }
}
