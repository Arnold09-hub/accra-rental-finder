export default function Icon({ name, size = 20, fill = false, color, style }) {
  return (
    <span
      className="icon"
      aria-hidden="true"
      style={{ fontSize: size, color, fontVariationSettings: `"FILL" ${fill ? 1 : 0}`, ...style }}
    >
      {name}
    </span>
  );
}