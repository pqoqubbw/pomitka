import type { NextConfig } from "next";

const MARKDOWN = [
  { key: "accept", type: "header" as const, value: "(.*)text/markdown(.*)" },
];

const LLMS =
  '</llms.txt>; rel="llms-txt", </llms-full.txt>; rel="llms-full-txt"';

const config: NextConfig = {
  agentRules: false,
  headers: () => [
    {
      headers: [
        {
          key: "Link",
          value: `</docs.md>; rel="alternate"; type="text/markdown", ${LLMS}`,
        },
      ],
      source: "/docs",
    },
    {
      headers: [
        {
          key: "Link",
          value: `</docs/:slug.md>; rel="alternate"; type="text/markdown", ${LLMS}`,
        },
      ],
      source: "/docs/:slug([^/.]+)",
    },
  ],
  poweredByHeader: false,
  reactStrictMode: true,
  redirects: () => [
    { destination: "/docs", permanent: false, source: "/" },
    { destination: "/docs/changelog", permanent: true, source: "/changelog" },
    { destination: "/docs", permanent: true, source: "/docs/introduction" },
    {
      destination: "/docs.md",
      permanent: true,
      source: "/docs/introduction.md",
    },
  ],
  rewrites: () => ({
    afterFiles: [],
    beforeFiles: [
      { destination: "/md", source: "/docs.md" },
      { destination: "/md/:slug", source: "/docs/:slug([^/.]+).md" },
      { destination: "/md", has: MARKDOWN, source: "/docs" },
      {
        destination: "/md/:slug",
        has: MARKDOWN,
        source: "/docs/:slug([^/.]+)",
      },
      {
        destination: "/agent-skills/index.json",
        source: "/.well-known/agent-skills/index.json",
      },
      {
        destination: "/agent-skills/pomitka/SKILL.md",
        source: "/.well-known/agent-skills/pomitka/SKILL.md",
      },
      {
        destination: "/skills/index.json",
        source: "/.well-known/skills/index.json",
      },
      {
        destination: "/agent-skills/pomitka/SKILL.md",
        source: "/.well-known/skills/pomitka/:file(SKILL.md|skill.md)",
      },
    ],
    fallback: [],
  }),
};

export default config;
