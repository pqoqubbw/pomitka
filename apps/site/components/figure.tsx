import { Icon } from "./icon";

type Props = {
  alt: string;
};

type ChipProps = {
  label: string;
  mono: boolean;
};

const Chip = ({ label, mono }: ChipProps) => (
  <>
    <span className="mock-chip-tile">
      <Icon name="contrast" size={12} />
    </span>
    <span className={mono ? "mock-chip-label mono" : "mock-chip-label"}>
      {label}
    </span>
  </>
);

const Figure = ({ alt }: Props) => (
  <figure className="figure">
    <div aria-hidden="true" className="mock">
      <div className="mock-page">
        <span className="mock-title">Plans for every team</span>
        <span className="mock-sub">Billed yearly. Cancel any time.</span>
        <span className="mock-button">Start free trial</span>
        <span className="mock-image" />
        <span className="mock-caption">Most popular</span>
        <span className="mock-ring" data-tier="certain" />
        <span className="mock-chip" data-at="certain">
          <Chip label="2.4:1" mono />
        </span>
        <span className="mock-ring" data-tier="review" />
        <span className="mock-chip" data-at="review">
          <Chip label="Contrast?" mono={false} />
        </span>
      </div>
    </div>
    <figcaption className="sr-only">{alt}</figcaption>
  </figure>
);

export { Figure };
