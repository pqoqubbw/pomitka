const SHADOW_TAG = "edge-shadow";

const attachShadow = (host: HTMLElement): void => {
  if (host.shadowRoot === null) {
    host.attachShadow({ mode: "open" }).innerHTML = host.dataset.shadow ?? "";
  }
};

const define = (
  name: string,
  { formAssociated, shadow }: { formAssociated: boolean; shadow: boolean }
): void => {
  const element = class extends HTMLElement {
    connectedCallback(): void {
      if (shadow) {
        attachShadow(this);
      }
    }
  };

  Object.defineProperty(element, "formAssociated", { value: formAssociated });

  if (customElements.get(name) === undefined) {
    customElements.define(name, element);
  }
};

define(SHADOW_TAG, { formAssociated: false, shadow: true });
define("form-field", { formAssociated: true, shadow: false });
define("plain-box", { formAssociated: false, shadow: false });

export { SHADOW_TAG };
