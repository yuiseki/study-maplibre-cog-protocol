# study-maplibre-cog-protocol

Hypothesis: **maplibre-cog-protocol removes the need for a FaaS tile server.**

Tiles are served entirely client-side via HTTP Range requests against a remote COG.
No backend, no preprocessing, no Martin, no cog-tile FaaS.

## The question

```
Can @geomatico/maplibre-cog-protocol replace the cog-tile FaaS (FastAPI + rio-tiler)?
```

Compared to `poc-cng-cog-tile` (Knative + rio-tiler), this approach:

| | cog-tile FaaS | maplibre-cog-protocol |
|---|---|---|
| Tile server | FastAPI + rio-tiler (container) | none |
| Reprojection | server-side (rasterio) | none (GoogleMapsCompatible only) |
| COG requirements | any valid COG | GoogleMapsCompatible preferred |
| Infrastructure | Knative / k3s | static hosting |
| CORS | controlled by server | depends on COG host |
| Cold start | yes (Knative) | no |

## Known limitations

- No reprojection: the COG must be in Web Mercator (EPSG:3857) or EPSG:4326
- CORS headers must be set on the COG object storage bucket
- CPU-based rendering (geotiff.js), not GPU
- Large COGs without overview pyramids will be slow at low zoom levels

## Sample data

- **Abidjan** (Maxar 2019, OpenAerialMap): EPSG:32630 — NOT GoogleMapsCompatible.
  This is the same file used in `poc-cng-cog-tile`. Expected to fail or show distortion.
- **NAIP** (USGS 2021, Alabama): EPSG:4326, has overviews. Expected to work correctly.

## Stack

- Vite + TypeScript + React
- react-map-gl (MapLibre GL JS)
- @geomatico/maplibre-cog-protocol

## Quick start

```bash
npm install
npm run dev
```

## GitHub Pages

Deployed at: https://yuiseki.github.io/study-maplibre-cog-protocol/

## References

- https://github.com/geomatico/maplibre-cog-protocol
- https://geomatico.es/en/serverless-rasters-in-maplibre-the-cog-protocol-extension/
- Related: poc-cng-cog-tile (server-side COG tiling baseline)
- Related: poc-cng-wasm-edge (Wasm control plane)
