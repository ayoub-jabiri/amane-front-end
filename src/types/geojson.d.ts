// Bundled as JSON via the `*.geojson` rules in next.config.ts and vitest.config.mts.
declare module "*.geojson" {
  const geometry: import("geojson").Geometry;
  export default geometry;
}
