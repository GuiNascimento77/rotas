import type { Result } from "../../../api/travel/model";

function markdownText(text: string) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_{}[\]()#+\-.!|~]/g, "\\$&")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function attraction(name: string, source: string) {
  const text = markdownText(name);
  try {
    const url = new URL(source);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return `[${text}](<${url.href}>)`;
    }
  } catch {
    // Keep the attraction even if the source URL is missing or invalid.
  }
  return text;
}

export function itineraryDownload({ trip, itinerary, mode }: Result) {
  const lines = [
    `# Roteiro: ${markdownText(trip.destination)}`,
    "",
    `- Chegada: ${trip.arrival}`,
    `- Saída: ${trip.departure}`,
    ...(mode === "demo" ? ["- Roteiro de demonstração"] : []),
    "",
  ];

  itinerary.forEach((day, i) => {
    lines.push(`## Dia ${i + 1} — ${markdownText(day.title)}`, "");
    for (const place of day.places) lines.push(`- ${attraction(place.name, place.url)}`);
    lines.push("");
  });
  if (mode === "open") {
    lines.push(
      "Localização: [© colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright)",
      "",
    );
  }

  return {
    href: `data:text/markdown;charset=utf-8,${encodeURIComponent(lines.join("\n"))}`,
    download: `roteiro-${trip.arrival}.md`,
  };
}
