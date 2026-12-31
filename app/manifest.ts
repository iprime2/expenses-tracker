import type { MetadataRoute } from "next";

/** Lets the app be added to a phone's home screen and open without the browser's bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Expense Tracker",
    short_name: "Expenses",
    start_url: "/",
    display: "standalone",
    background_color: "#0f1f1a",
    theme_color: "#0f1f1a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
