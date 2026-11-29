import type { Issue } from "../types";

const isFine = (issue: Issue): boolean => issue.answered === "fine";

const shownOf = (issue: Issue): Issue =>
  issue.answered === "bug" && issue.tier === "review"
    ? { ...issue, tier: "certain" }
    : issue;

export { isFine, shownOf };
