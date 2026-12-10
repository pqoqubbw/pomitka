const SHADOW_TAG = "edge-shadow";

const attachShadow = (host: HTMLElement): void => {
  if (host.shadowRoot === null) {
    host.attachShadow({ mode: "open" }).innerHTML = host.dataset.shadow ?? "";
  }
};

if (customElements.get(SHADOW_TAG) === undefined) {
  customElements.define(
    SHADOW_TAG,
    class extends HTMLElement {
      connectedCallback(): void {
        attachShadow(this);
      }
    }
  );
}

const defineField = (name: string, formAssociated: boolean): void => {
  const field = class extends HTMLElement {};

  Object.defineProperty(field, "formAssociated", { value: formAssociated });

  if (!customElements.get(name)) {
    customElements.define(name, field);
  }
};

defineField("form-field", true);
defineField("plain-box", false);

export { SHADOW_TAG };
