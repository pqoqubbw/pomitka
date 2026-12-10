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

export { SHADOW_TAG };
