import { llmsTxt } from "../../lib/docs/agents";

export const dynamic = "force-static";

const GET = async () =>
  new Response(await llmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

export { GET };
