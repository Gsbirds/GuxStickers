export const ARTIST = {
  name: "Gabby Burgard",
  alias: "GuxStickers",
  role: "Artist and Fullstack Developer",
  links: [
    { label: "Patreon", handle: "GuxStickers", url: "https://www.patreon.com/GuxStickers", hue: 20 },
    { label: "Instagram", handle: "@guxstickers", url: "https://www.instagram.com/guxstickers/", hue: 310 },
    { label: "Reddit", handle: "u/GuxStickers", url: "https://www.reddit.com/user/GuxStickers/", hue: 150 },
    {
      label: "Portfolio",
      handle: "gsbirds.github.io/donut_portfolio",
      url: "https://gsbirds.github.io/donut_portfolio/#/",
      hue: 185,
    },
  ],
};

// Shopify Buy Button settings. The storefront access token is meant to be
// public: it can only read products and create carts.
export const SHOPIFY = {
  domain: "etb0jd-yn.myshopify.com",
  storefrontAccessToken: "0de04f137ca1d624de98989cb86642a9",
  sdk: "https://sdks.shopifycdn.com/buy-button/latest/buy-button-storefront.min.js",
};
