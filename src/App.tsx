import { useEffect, useRef, useState } from 'react'
import Map, { type MapRef, Source, Layer } from 'react-map-gl/maplibre'
import maplibregl from 'maplibre-gl'
import { cogProtocol } from '@geomatico/maplibre-cog-protocol'
import 'maplibre-gl/dist/maplibre-gl.css'

// Register cog: protocol once at module level (idempotent)
maplibregl.addProtocol('cog', cogProtocol)

// COG sources to compare
const COG_SOURCES = [
  {
    id: 'abidjan',
    label: 'Abidjan (OpenAerialMap, Maxar 2019, EPSG:32630)',
    url: 'cog://https://oin-hotosm-temp.s3.amazonaws.com/5ea338e5c70abb0005869e8e/0/5ea338e5c70abb0005869e8f.tif',
    center: [-4.002, 5.353] as [number, number],
    zoom: 13,
  },
  {
    id: 'naip',
    label: 'NAIP Sample (USGS, EPSG:4326, GoogleMapsCompatible)',
    url: 'cog://https://naipeuwest.blob.core.windows.net/naip/v002/al/2021/al_060cm_2021/30085/m_3008501_ne_16_060_20210804.tif',
    center: [-85.5, 30.15] as [number, number],
    zoom: 13,
  },
  {
    id: 'oin-hotosm-2',
    label: 'OpenAerialMap Guinea (oin-hotosm-temp, EPSG:32628)',
    url: 'cog://https://oin-hotosm-temp.s3.us-east-1.amazonaws.com/690585b76415e43597ffd7ea/0/690585b76415e43597ffd7eb.tif',
    center: [-13.212166, 8.448803] as [number, number],
    zoom: 13,
  },
] as const

type CogSourceId = (typeof COG_SOURCES)[number]['id']

export default function App() {
  const mapRef = useRef<MapRef>(null)
  const [activeId, setActiveId] = useState<CogSourceId>('abidjan')
  const [tileSize, setTileSize] = useState<256 | 512>(256)
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string>('')

  const active = COG_SOURCES.find((s) => s.id === activeId)!

  // Fly to the active COG center when selection changes
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!map) return
    setLoadStatus('loading')
    setErrorMsg('')
    map.flyTo({ center: active.center, zoom: active.zoom, duration: 800 })
  }, [active])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Toolbar */}
      <div
        style={{
          background: '#1a1a2e',
          color: '#e0e0e0',
          padding: '10px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          fontSize: '13px',
          flexShrink: 0,
        }}
      >
        <strong style={{ color: '#90caf9' }}>study-maplibre-cog-protocol</strong>

        <span style={{ color: '#888' }}>|</span>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          COG source:
          <select
            value={activeId}
            onChange={(e) => setActiveId(e.target.value as CogSourceId)}
            style={{ background: '#2a2a3e', color: '#e0e0e0', border: '1px solid #555', borderRadius: '4px', padding: '2px 6px' }}
          >
            {COG_SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          tileSize:
          <select
            value={tileSize}
            onChange={(e) => setTileSize(Number(e.target.value) as 256 | 512)}
            style={{ background: '#2a2a3e', color: '#e0e0e0', border: '1px solid #555', borderRadius: '4px', padding: '2px 6px' }}
          >
            <option value={256}>256</option>
            <option value={512}>512</option>
          </select>
        </label>

        <span style={{ color: '#888' }}>|</span>

        <StatusBadge status={loadStatus} error={errorMsg} />

        <span style={{ color: '#555', fontSize: '11px', marginLeft: 'auto', maxWidth: '60ch', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {active.url}
        </span>
      </div>

      {/* Map */}
      <div style={{ flex: 1 }}>
        <Map
          ref={mapRef}
          initialViewState={{
            longitude: active.center[0],
            latitude: active.center[1],
            zoom: active.zoom,
          }}
          style={{ width: '100%', height: '100%' }}
          mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
          onLoad={() => setLoadStatus('ok')}
          onError={(e) => {
            setLoadStatus('error')
            setErrorMsg(String(e.error?.message ?? e))
          }}
        >
          <Source
            key={`${activeId}-${tileSize}`}
            id="cog-source"
            type="raster"
            tiles={[`${active.url}`]}
            tileSize={tileSize}
          />
          <Layer
            id="cog-layer"
            type="raster"
            source="cog-source"
            paint={{ 'raster-opacity': 1 }}
          />
        </Map>
      </div>

      {/* Footer */}
      <div
        style={{
          background: '#111',
          color: '#666',
          padding: '4px 16px',
          fontSize: '11px',
          flexShrink: 0,
        }}
      >
        Hypothesis: <em>maplibre-cog-protocol removes the need for a FaaS tile server</em> — tiles served entirely client-side via HTTP Range requests, no server required.
        &nbsp;|&nbsp;
        <a href="https://github.com/geomatico/maplibre-cog-protocol" target="_blank" rel="noreferrer" style={{ color: '#90caf9' }}>
          @geomatico/maplibre-cog-protocol
        </a>
      </div>
    </div>
  )
}

function StatusBadge({ status, error }: { status: string; error: string }) {
  const colors: Record<string, string> = {
    idle: '#888',
    loading: '#ffa726',
    ok: '#66bb6a',
    error: '#ef5350',
  }
  return (
    <span style={{ color: colors[status] ?? '#888', fontWeight: 600 }}>
      {status === 'error' ? `error: ${error}` : status}
    </span>
  )
}
