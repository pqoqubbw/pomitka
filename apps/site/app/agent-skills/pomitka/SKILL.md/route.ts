import { skill } from "../../../../lib/docs/agents";

export const dynamic = "force-static";

const GET = () =>
  new Response(skill().body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });

export { GET };
