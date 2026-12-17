import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocBody } from "../../../components/doc-body";
import { Pager } from "../../../components/pager";
import { Rail } from "../../../components/rail";
import { HOME } from "../../../content/nav";
import { SITE_URL, allDocs, docOf, neighbors } from "../../../lib/docs/pages";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export const dynamicParams = false;

const slugOf = (slug: string[] | undefined): string | null => {
  if (slug === undefined || slug.length === 0) {
    return HOME;
  }

  return slug.length === 1 && slug[0] !== HOME ? (slug[0] ?? null) : null;
};

const generateStaticParams = async () => {
  const docs = await allDocs();

  return [
    { slug: [] },
    ...docs
      .filter((doc) => doc.slug !== HOME)
      .map((doc) => ({ slug: [doc.slug] })),
  ];
};

const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug: parts } = await params;
  const slug = slugOf(parts);
  const doc = slug === null ? null : await docOf(slug);

  if (doc === null) {
    return {};
  }

  const twin = doc.slug === HOME ? "/docs.md" : `${doc.href}.md`;

  return {
    alternates: {
      canonical: `${SITE_URL}${doc.href}`,
      types: { "text/markdown": `${SITE_URL}${twin}` },
    },
    description: doc.description,
    openGraph: {
      description: doc.description,
      siteName: "Pomitka",
      title: doc.title,
      type: "article",
      url: `${SITE_URL}${doc.href}`,
    },
    title: doc.slug === HOME ? { absolute: "Pomitka docs" } : doc.title,
  };
};

const Page = async ({ params }: Props) => {
  const { slug: parts } = await params;
  const slug = slugOf(parts);
  const doc = slug === null ? null : await docOf(slug);

  if (doc === null) {
    notFound();
  }

  const { next, previous } = await neighbors(doc.slug);

  return (
    <>
      <main
        className="doc flex min-w-0 flex-col gap-14 pt-2 pb-30 [grid-area:main] focus:outline-none max-md:pt-8"
        id="content"
        tabIndex={-1}
      >
        <p className="sr-only">
          An index of these docs for coding agents is at /llms.txt, and every
          page is also available as Markdown at its URL with .md added.
        </p>
        <div className="flex flex-col gap-3">
          <h1
            className={`text-32 font-semibold text-balance text-fg max-md:text-24 ${doc.mono ? "font-mono" : ""}`}
          >
            {doc.title}
          </h1>
          <p className="text-18 text-pretty text-fg-muted">{doc.description}</p>
        </div>
        <DocBody doc={doc} />
        <Pager next={next} previous={previous} />
      </main>
      {doc.toc.length > 0 ? (
        <nav
          aria-labelledby="rail-label"
          className="sticky top-0 flex flex-col gap-2.5 pt-4 pb-6 [grid-area:rail] max-lg:hidden"
        >
          <p className="text-13 font-medium text-fg" id="rail-label">
            On this page
          </p>
          <Rail
            items={doc.toc.map((heading) => ({
              id: heading.id,
              label: heading.label,
            }))}
          />
        </nav>
      ) : null}
    </>
  );
};

export { generateMetadata, generateStaticParams };
export default Page;
