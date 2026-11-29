type CityXMarkProps = { size?: "small" | "large" };

export function CityXMark({ size = "small" }: CityXMarkProps) {
  return (
    <span className={`cityx-mark cityx-mark-${size}`} aria-hidden="true">
      <span className="cityx-mark-road cityx-mark-road-a" />
      <span className="cityx-mark-road cityx-mark-road-b" />
      <span className="cityx-mark-node" />
    </span>
  );
}
