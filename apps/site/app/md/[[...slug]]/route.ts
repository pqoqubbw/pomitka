import { HOME } from "../../../content/nav";
import { twin } from "../../../lib/docs/agents";
import { allDocs } from "../../../lib/docs/pages";

type Context = { params: Promise<{ slug?: string[] }> };

export const dynamic = "force-static";

export const dynamicParams = false;

const generateStaticParams = async () => {
  const docs = await allDocs();

  return [
    { slug: [] },
    ...docs
      .filter((doc) => doc.slug !== HOME)
      .map((doc) => ({ slug: [doc.slug] })),
  ];
};

const GET = async (_request: Request, { params }: Context) => {
  const { slug = [] } = await params;
  const body =
    slug.length === 0 ? await twin(HOME) : await twin(slug.join("/"));

  if (body === null || (slug.length === 1 && slug[0] === HOME)) {
    return new Response("Not found\n", {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      status: 404,
    });
  }

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
    },
  });
};

export { generateStaticParams, GET };
