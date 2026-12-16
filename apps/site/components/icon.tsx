import { glyphOf } from "../lib/icons";

type Props = {
  className?: string;
  name: string;
  size: number;
};

const Icon = ({ className, name, size }: Props) => {
  const glyph = glyphOf(name);

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      viewBox={glyph.box}
      width={size}
    >
      {glyph.paths.map((part) => (
        <path
          d={part.d}
          fill={part.fill ?? "none"}
          key={part.d}
          stroke={part.stroke ?? undefined}
          strokeLinecap={part.stroke === null ? undefined : "round"}
          strokeLinejoin={part.stroke === null ? undefined : "round"}
          strokeWidth={part.width ?? undefined}
        />
      ))}
    </svg>
  );
};

export { Icon };
