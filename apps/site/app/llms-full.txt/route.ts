import { llmsFullTxt } from "../../lib/docs/agents";

export const dynamic = "force-static";

const GET = async () =>
  new Response(await llmsFullTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

export { GET };
