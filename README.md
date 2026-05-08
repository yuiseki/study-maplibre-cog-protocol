# study-maplibre-cog-protocol

Hypothesis: **maplibre-cog-protocol removes the need for a FaaS tile server.**

Tiles are served entirely client-side via HTTP Range requests against a remote COG.
No backend, no preprocessing, no Martin, no cog-tile FaaS.

## Conclusion: **REJECTED**

`maplibre-cog-protocol` requires COGs in GoogleMapsCompatible tilematrix (EPSG:3857 or EPSG:4326).
Real-world COGs from OpenAerialMap and similar sources are typically in UTM projections (EPSG:326xx),
which the protocol cannot handle — it has no server-side reprojection capability.

The FaaS approach (`poc-cng-cog-tile`: FastAPI + rio-tiler) remains necessary for arbitrary COGs,
because rio-tiler performs on-the-fly reprojection via rasterio/GDAL.

```
maplibre-cog-protocol: client-side only, no reprojection → fails for UTM COGs
cog-tile FaaS:         server-side reprojection (rasterio) → works for any COG
```

The FaaS tile server is not a redundant layer — it is the reprojection engine.

## The question

```
Can @geomatico/maplibre-cog-protocol replace the cog-tile FaaS (FastAPI + rio-tiler)?
```

Answer: **No**, unless all COGs in the deployment are pre-converted to GoogleMapsCompatible.

Compared to `poc-cng-cog-tile` (Knative + rio-tiler), this approach:

| | cog-tile FaaS | maplibre-cog-protocol |
|---|---|---|
| Tile server | FastAPI + rio-tiler (container) | none |
| Reprojection | server-side (rasterio) | **none — UTM COGs fail** |
| COG requirements | any valid COG | GoogleMapsCompatible only |
| Infrastructure | Knative / k3s | static hosting |
| CORS | controlled by server | depends on COG host |
| Cold start | yes (Knative) | no |

## Known limitations

- **No reprojection**: COG must already be in EPSG:3857 or EPSG:4326 — this is the dealbreaker
- CORS headers must be set on the COG object storage bucket
- CPU-based rendering (geotiff.js), not GPU
- Large COGs without overview pyramids will be slow at low zoom levels

## Sample data

- **Abidjan** (Maxar 2019, OpenAerialMap): EPSG:32630 — NOT GoogleMapsCompatible. **Fails.**
- **Guinea** (OpenAerialMap, oin-hotosm-temp): EPSG:32628 — NOT GoogleMapsCompatible. **Fails.**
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
