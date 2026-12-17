import { Icon } from "./icon";

type Props = {
  alt: string;
};

type Tier = "certain" | "review";

type RingProps = {
  tier: Tier;
};

type ChipProps = {
  label: string;
  tier: Tier;
};

const Ring = ({ tier }: RingProps) => (
  <span
    className={
      tier === "certain"
        ? "top-[78.5px] left-[34.5px] h-[31px] w-[209px] rounded-[5.5px] [box-shadow:inset_0_0_0_1.5px_var(--color-fix)]"
        : "top-[158.5px] left-[350.5px] h-[31px] w-[94px] rounded-[5.5px] [box-shadow:inset_0_0_0_1.5px_var(--color-review)]"
    }
  />
);

const Chip = ({ label, tier }: ChipProps) => (
  <span
    className={`flex h-5 items-center overflow-clip rounded-[5.5px] bg-fg [box-shadow:0_1px_1px_var(--color-shadow)] ${tier === "certain" ? "top-[115.5px] left-[34.5px]" : "top-[132.5px] left-[350.5px]"}`}
  >
    <span className="flex size-5 items-center justify-center bg-group-contrast text-group-contrast-fg">
      <Icon name="contrast" size={12} />
    </span>
    <span
      className={`px-[7px] text-12 leading-[12px] font-medium tracking-0 text-fg-inverse ${tier === "certain" ? "font-mono" : ""}`}
    >
      {label}
    </span>
  </span>
);

const Figure = ({ alt }: Props) => (
  <figure className="@container relative aspect-[640/264] overflow-clip rounded-[11px] bg-bg-subtle">
    <div
      aria-hidden="true"
      className="absolute top-0 left-0 h-[264px] w-[640px] origin-top-left scale-[min(1,calc(100cqw/640px))] select-none"
    >
      <div className="absolute top-10 left-10 h-[300px] w-[560px] rounded-[8.25px] bg-bg [box-shadow:inset_0_0_0_1px_var(--color-shadow),0_1px_2px_var(--color-shadow)] *:absolute *:whitespace-pre">
        <span className="top-11 left-10 text-24 font-semibold text-fg">
          Plans for every team
        </span>
        <span className="top-21 left-10 text-14 tracking-0 text-gray-400">
          Billed yearly. Cancel any time.
        </span>
        <span className="top-40 left-10 flex h-9 items-center rounded-[8.25px] bg-fg px-3.5 text-14 font-medium tracking-0 text-fg-inverse">
          Start free trial
        </span>
        <span className="top-11 left-[340px] h-38 w-45 rounded-[8.25px] bg-[linear-gradient(in_oklab_160deg,var(--color-gray-200)_0%,var(--color-gray-300)_45%,var(--color-gray-400)_100%)]" />
        <span className="top-41 left-89 text-13 font-medium tracking-0 text-fg-inverse">
          Most popular
        </span>
        <Ring tier="certain" />
        <Chip label="2.4:1" tier="certain" />
        <Ring tier="review" />
        <Chip label="Contrast?" tier="review" />
      </div>
    </div>
    <figcaption className="sr-only">{alt}</figcaption>
  </figure>
);

export { Figure };
