import { skill } from "../../../lib/docs/agents";

export const dynamic = "force-static";

const GET = () => {
  const { description, name } = skill();

  return Response.json({
    skills: [{ description, files: ["SKILL.md"], name }],
  });
};

export { GET };
