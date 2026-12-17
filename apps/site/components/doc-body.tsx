import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { Components } from "hast-util-to-jsx-runtime";
import Link from "next/link";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import { hastOf } from "../lib/docs/hast";
import type { Doc } from "../lib/docs/pages";
import { CodeScroll } from "./code-scroll";
import { CopyButton } from "./copy-button";
import { Figure } from "./figure";
import { Icon } from "./icon";
import { Tabs } from "./tabs";

type Props = {
  doc: Doc;
};

type TabsProps = { children?: ReactNode; labels?: string; titles?: string };

type FigureProps = { alt?: string; name?: string };

const copy = (
  <CopyButton
    copy={<Icon name="copy" size={12} />}
    done={<Icon name="check" size={12} />}
  />
);

const Anchor = ({ children, className, href = "", id }: ComponentProps<"a">) =>
  href.startsWith("/") ? (
    <Link className={className} href={href} id={id}>
      {children}
    </Link>
  ) : (
    <a className={className} href={href} id={id}>
      {children}
    </a>
  );

const DocsTabs = ({ children, labels = "[]", titles = "[]" }: TabsProps) => (
  <Tabs copy={copy} labels={labels} titles={titles}>
    {children}
  </Tabs>
);

const DocsFigure = ({ alt = "" }: FigureProps) => <Figure alt={alt} />;

const CopySlot = () => copy;

const CUSTOM: Record<string, ComponentType<TabsProps & FigureProps>> = {
  "docs-copy": CopySlot,
  "docs-figure": DocsFigure,
  "docs-tabs": DocsTabs,
};

const COMPONENTS: Partial<Components> = {
  ...CUSTOM,
  a: Anchor,
  pre: CodeScroll,
};

const DocBody = ({ doc }: Props) =>
  toJsxRuntime(hastOf(doc.tree), {
    Fragment,
    components: COMPONENTS,
    jsx,
    jsxs,
  });

export { DocBody };
