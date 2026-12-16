import type { MetadataRoute } from "next";

import { SITE_URL, allDocs } from "../lib/docs/pages";

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const docs = await allDocs();

  return [
    ...docs.map((doc) => ({ url: `${SITE_URL}${doc.href}` })),
    { url: `${SITE_URL}/privacy` },
  ];
};

export default sitemap;
