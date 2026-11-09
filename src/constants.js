export const AREAS = ["Madina Estate", "East Legon", "Osu", "Adenta", "Dzorwulu", "Kwabenya", "Ogbojo", "Airport Residential Area", "Labone", "North Ridge", "Cantonments", "Ashaley Botwe", "Spintex Road", "Tema Community 1", "Tema Community 2", "Tema Community 3", "Tema Community 4", "Tema Community 5", "Tema Community 6", "Tema Community 7", "Tema Community 8", "Tema Community 9", "Tema Community 10",];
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
}export const STATUS = {
  pending: ["Pending review", "s-pending"],
  approved: ["Live", "s-ok"],
  rejected: ["Rejected", "s-bad"],
  changes_requested: ["Changes requested", "s-warn"],
  rented: ["Rented", "s-rented"],
};

export const directionsUrl = (lat, lng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

// Approximate mode: shift the point 300 to 600 m in a random direction.
// The exact point is never saved.
export function fuzz(lat, lng) {
  const dist = 300 + Math.random() * 300;
  const ang = Math.random() * 2 * Math.PI;
  const dLat = (dist * Math.cos(ang)) / 111320;
  const dLng = (dist * Math.sin(ang)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return { lat: +(lat + dLat).toFixed(4), lng: +(lng + dLng).toFixed(4) };
}
export const REPORT_REASONS = [
  "Scam or fake listing", "Wrong price or details", "Already rented",
  "Photos don’t match", "Abusive or inappropriate", "Other",
];
// Turns 024 123 4567 or +233241234567 into 233241234567 for wa.me links
export function waNumber(n) {
  const d = String(n).replace(/\D/g, "");
  if (d.startsWith("233")) return d;
  if (d.startsWith("0")) return "233" + d.slice(1);
  return d;
}
export const LISTED_BY = [
  ["owner", "Owner"],
  ["manager", "Property manager"],
  ["agent", "Agent"],
];
export const listedByLabel = (v) => (LISTED_BY.find(([k]) => k === v) || [])[1] || "";

export const AGENT_FEES = [
  [0, "No agent fee"],
  [0.5, "Half a month"],
  [1, "1 month"],
  [2, "2 months"],
];
export const feeLabel = (m) => (AGENT_FEES.find(([k]) => k === m) || [])[1] || "";

export const prettyPhone = (n) => {
  const d = String(n || "");
  return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : d ? `+${d}` : "";
};