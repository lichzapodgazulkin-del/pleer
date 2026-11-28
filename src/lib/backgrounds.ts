import type { OnlineImage } from "../types";

export interface BackgroundPreset {
  id: string;
  url: string;
  css: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: "architecture", url: "/backgrounds/architecture.svg", css: "linear-gradient(135deg,#1b2430,#0d1117)" },
  { id: "bridge", url: "/backgrounds/bridge.svg", css: "linear-gradient(135deg,#12283a,#0a1016)" },
  { id: "landscape", url: "/backgrounds/landscape.svg", css: "linear-gradient(135deg,#241a2e,#0d0a12)" },
  { id: "neon", url: "/backgrounds/neon.svg", css: "linear-gradient(135deg,#1b1030,#08060f)" },
];

export function backgroundPreset(id: string): BackgroundPreset | undefined {
  return BACKGROUND_PRESETS.find((preset) => preset.id === id);
}

const COMMONS_ENDPOINT = "https://commons.wikimedia.org/w/api.php";

export async function searchOnlineImages(query: string): Promise<OnlineImage[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${trimmed}`,
    gsrnamespace: "6",
    gsrlimit: "24",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "480",
    format: "json",
    origin: "*",
  });
  const response = await fetch(`${COMMONS_ENDPOINT}?${params.toString()}`);
  if (!response.ok) throw new Error(`search failed: ${response.status}`);
  const data = (await response.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            extmetadata?: Record<string, { value?: string }>;
          }>;
        }
      >;
    };
  };
  const pages = Object.values(data.query?.pages ?? {});
  return pages
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info?.thumburl) return null;
      const meta = info.extmetadata ?? {};
      const strip = (value?: string) =>
        value ? value.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim() : "";
      const fileName = (page.title ?? "").replace(/^File:/, "");
      return {
        id: `${page.title ?? fileName}`,
        url: info.url ?? info.thumburl,
        thumb: info.thumburl,
        title: fileName,
        author: strip(meta.Artist?.value) || "Wikimedia Commons",
        source: "commons",
      } satisfies OnlineImage;
    })
    .filter((item): item is OnlineImage => Boolean(item));
}

export async function randomOnlineImages(count = 12): Promise<OnlineImage[]> {
  const page = 1 + Math.floor(Math.random() * 8);
  const response = await fetch(`https://picsum.photos/v2/list?page=${page}&limit=${count}`);
  if (!response.ok) throw new Error(`random failed: ${response.status}`);
  const list = (await response.json()) as Array<{ id: string; author: string; url: string; download_url: string }>;
  return list.map((item) => ({
    id: item.id,
    url: `https://picsum.photos/id/${item.id}/1920/1080`,
    thumb: `https://picsum.photos/id/${item.id}/480/270`,
    title: `Photo ${item.id}`,
    author: item.author,
    source: "picsum",
  }));
}