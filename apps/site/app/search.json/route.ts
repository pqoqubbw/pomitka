import { searchIndex } from "../../lib/docs/agents";

export const dynamic = "force-static";

const GET = async () => Response.json(await searchIndex());

export { GET };
