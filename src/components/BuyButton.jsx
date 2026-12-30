import { useEffect, useRef } from "react";
import { SHOPIFY } from "../artist.js";

// One shared Shopify UI for the whole site, so every button adds to the same cart.
let uiPromise;
function loadShopifyUI() {
  if (!uiPromise) {
    uiPromise = new Promise((resolve, reject) => {
      if (window.ShopifyBuy?.UI) return resolve();
      const script = document.createElement("script");
      script.async = true;
      script.src = SHOPIFY.sdk;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    })
      .then(() => {
        const client = window.ShopifyBuy.buildClient({
          domain: SHOPIFY.domain,
          storefrontAccessToken: SHOPIFY.storefrontAccessToken,
        });
        return window.ShopifyBuy.UI.onReady(client);
      })
      .catch((err) => {
        uiPromise = undefined; // let the next page try again
        throw err;
      });
  }
  return uiPromise;
}

// Start loading Shopify while the visitor browses the gallery, so the first
// sticker page doesn't wait for the script. Runs when the browser is idle.
export function preloadShopify() {
  const start = () => loadShopifyUI().catch(() => {});
  if (window.requestIdleCallback) {
    const id = requestIdleCallback(start, { timeout: 3000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(start, 1500);
  return () => clearTimeout(id);
}

// Same look as the site's other buttons (.buy in styles.css).
const siteFont = {
  "font-family": '"Courier New", ui-monospace, monospace',
  "font-size": "13px",
  "font-weight": "bold",
  "letter-spacing": "0.25em",
  "text-transform": "uppercase",
};
const pink = {
  ...siteFont,
  "background-color": "#e4269d",
  ":hover": { "background-color": "#cd228d", color: "#ffffff" },
  ":focus": { "background-color": "#cd228d" },
  color: "#ffffff",
  "border-radius": "3px",
};

const options = {
  cart: {
    styles: { button: { ...pink, ":focus": { "background-color": "#cd228d", color: "#ffffff" } } },
  },
  toggle: {
    styles: {
      toggle: {
        "background-color": "#e4269d",
        ":hover": { "background-color": "#cd228d" },
        ":focus": { "background-color": "#cd228d" },
      },
      count: { ...siteFont, color: "#ffffff", ":hover": { color: "#ffffff" } },
      iconPath: { fill: "#ffffff" },
    },
  },
  product: {
    styles: {
      product: { "text-align": "left" },
      buttonWrapper: { "margin-top": "0" },
      button: { ...pink, "margin-top": "0", "white-space": "nowrap" },
    },
    contents: { img: false, imgWithCarousel: false, title: false, price: false, description: false },
    text: { button: "Add sticker to cart" },
    buttonDestination: "cart",
    layout: "vertical",
    width: "292px",
  },
  modalProduct: {
    contents: { img: false, imgWithCarousel: true },
  },
};

export function BuyButton({ productId }) {
  const node = useRef(null);

  useEffect(() => {
    const el = node.current;
    let cancelled = false;
    let component;
    loadShopifyUI()
      .then((ui) => {
        // The page may have closed while Shopify's script was loading.
        if (cancelled) return null;
        return ui.createComponent("product", {
          id: productId,
          node: el,
          moneyFormat: "${{amount}}",
          options,
        });
      })
      .then((c) => {
        component = c;
        if (cancelled) c?.destroy?.();
      })
      .catch((err) => console.error("Shopify buy button failed to load", err));
    return () => {
      cancelled = true;
      component?.destroy?.();
      el.innerHTML = "";
    };
  }, [productId]);

  return <div className="shopify-buy" ref={node} />;
}
