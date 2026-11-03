export const AREAS = ["Madina Estate", "East Legon", "Osu", "Adenta", "Dzorwulu", "Kwabenya", "Legon"];
export const AMENITIES = ["Parking", "24/7 water", "ECG", "Security", "Fitted kitchen", "Wi-Fi", "Generator"];

export const cedi = (n) => "GH₵" + Number(n).toLocaleString();
export const mapsUrl = (area) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(area + ", Accra, Ghana");

// Match score out of 100, plus reasons a listing loses points
export function score(l, p) {
  let s = 0;
  const why = [];
  if (l.price <= p.budget) s += 40;
  else if (l.price <= p.budget * 1.2) { s += 15; why.push("slightly over budget"); }
  else why.push("over budget");
  if (!p.area || l.area === p.area) s += 25; else why.push("different area");
  if (l.beds >= p.beds) s += 15; else why.push("fewer bedrooms");
  if (p.furnished === "any" || (p.furnished === "yes") === l.furnished) s += 10;
  else why.push(l.furnished ? "furnished" : "unfurnished");
  const miss = p.must.filter((m) => !l.amenities.includes(m));
  s += p.must.length ? Math.round((10 * (p.must.length - miss.length)) / p.must.length) : 10;
  if (miss.length) why.push("missing " + miss.join(", "));
  return { s, why };
}