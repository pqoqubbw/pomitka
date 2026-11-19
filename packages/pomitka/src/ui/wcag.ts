const SLUGS: Record<string, string> = {
  "1.1.1": "non-text-content",
  "1.2.2": "captions-prerecorded",
  "1.3.1": "info-and-relationships",
  "1.3.4": "orientation",
  "1.3.5": "identify-input-purpose",
  "1.4.1": "use-of-color",
  "1.4.10": "reflow",
  "1.4.11": "non-text-contrast",
  "1.4.12": "text-spacing",
  "1.4.2": "audio-control",
  "1.4.3": "contrast-minimum",
  "1.4.4": "resize-text",
  "1.4.6": "contrast-enhanced",
  "1.4.8": "visual-presentation",
  "2.1.1": "keyboard",
  "2.1.3": "keyboard-no-exception",
  "2.1.4": "character-key-shortcuts",
  "2.2.1": "timing-adjustable",
  "2.2.2": "pause-stop-hide",
  "2.2.4": "interruptions",
  "2.3.3": "animation-from-interactions",
  "2.4.1": "bypass-blocks",
  "2.4.11": "focus-not-obscured-minimum",
  "2.4.12": "focus-not-obscured-enhanced",
  "2.4.13": "focus-appearance",
  "2.4.2": "page-titled",
  "2.4.3": "focus-order",
  "2.4.7": "focus-visible",
  "2.5.3": "label-in-name",
  "2.5.5": "target-size-enhanced",
  "2.5.8": "target-size-minimum",
  "3.1.1": "language-of-page",
  "3.1.2": "language-of-parts",
  "3.2.1": "on-focus",
  "3.2.2": "on-input",
  "3.2.5": "change-on-request",
  "3.3.1": "error-identification",
  "3.3.2": "labels-or-instructions",
  "3.3.8": "accessible-authentication-minimum",
  "3.3.9": "accessible-authentication-enhanced",
  "4.1.2": "name-role-value",
};

const understandingOf = (criterion: string): string | null => {
  const slug = SLUGS[criterion];

  return slug === undefined
    ? null
    : `https://www.w3.org/WAI/WCAG22/Understanding/${slug}.html`;
};

export { understandingOf };
