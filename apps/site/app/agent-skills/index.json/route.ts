import { skill } from "../../../lib/docs/agents";

export const dynamic = "force-static";

const GET = () => {
  const { description, digest, name } = skill();

  return Response.json({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        description,
        digest,
        name,
        type: "skill-md",
        url: `/.well-known/agent-skills/${name}/SKILL.md`,
      },
    ],
  });
};

export { GET };
