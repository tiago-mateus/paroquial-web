export function connectToChurchTiles() {
  if (import.meta.env.MODE === "test" || typeof document === "undefined") return;

  const origin = "https://tiles.openfreemap.org";
  if (!document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
    const connection = document.createElement("link");
    connection.rel = "preconnect";
    connection.href = origin;
    connection.crossOrigin = "anonymous";
    document.head.append(connection);
  }
}
