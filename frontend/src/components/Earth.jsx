import React, { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const locations = [
  { name: "Atacama Desert", country: "Chile", lat: -23.5, lng: -68.2, type: "Desert analog", score: 94 },
  { name: "Iceland Highlands", country: "Iceland", lat: 64.8, lng: -18.5, type: "Volcanic analog", score: 91 },
  { name: "Ladakh", country: "India", lat: 34.15, lng: 77.57, type: "High-altitude analog", score: 89 },
  { name: "Namib Desert", country: "Namibia", lat: -24.8, lng: 15.2, type: "Desert analog", score: 87 },
  { name: "Hawaii", country: "United States", lat: 19.6, lng: -155.5, type: "Volcanic analog", score: 85 }
];

export default function Earth({
  onSelectLocation,
  search = "",
  selectedLocation = null,
  mapMode = "satellite",
  showResearchSites = true
}) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const markers = useRef([]);
  const callback = useRef(onSelectLocation);
  const mapModeRef = useRef(mapMode);
  const researchSitesRef = useRef(showResearchSites);
  mapModeRef.current = mapMode;
  researchSitesRef.current = showResearchSites;
  const [activeLocation, setActiveLocation] = useState(null);

  useEffect(() => {
    callback.current = onSelectLocation;
  }, [onSelectLocation]);

  useEffect(() => {
    if (!container.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: container.current,
      projection: { type: "globe" },
      center: [20, 20],
      zoom: 1.5,
      minZoom: 1,
      maxZoom: 19,
      style: {
        version: 8,
        sources: {
          satellite: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            ],
            tileSize: 256,
            maxzoom: 17,
            attribution: "Imagery © Esri"
          },
          roads: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
            ],
            tileSize: 256,
            maxzoom: 17,
            attribution: "Transportation © Esri"
          },
          labels: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            ],
            tileSize: 256,
            maxzoom: 17,
            attribution: "Labels © Esri"
          },
          terrain: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
            ],
            tileSize: 256,
            maxzoom: 19,
            attribution: "Topographic map © Esri"
          }
        },
        layers: [
          {
            id: "terrain-layer",
            type: "raster",
            source: "terrain",
            layout: { visibility: "none" }
          },
          {
            id: "satellite-layer",
            type: "raster",
            source: "satellite",
            layout: { visibility: "visible" },
            paint: {
              "raster-saturation": 0.1,
              "raster-contrast": 0.08,
              "raster-fade-duration": 250
            }
          },
          {
            id: "roads-layer",
            type: "raster",
            source: "roads",
            layout: { visibility: "visible" },
            paint: { "raster-opacity": 0.9 }
          },
          {
            id: "labels-layer",
            type: "raster",
            source: "labels",
            layout: { visibility: "visible" }
          }
        ]
      }
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(container.current);

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(
      new maplibregl.ScaleControl({ unit: "metric" }),
      "bottom-left"
    );

    map.on("load", () => {
            // Real elevation data for 3D mountains and valleys
      map.addSource("terrain-dem", {
        type: "raster-dem",
        tiles: [
          "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        ],
        tileSize: 256,
        encoding: "terrarium",
        maxzoom: 15,
        attribution: "Elevation data © AWS Terrain Tiles"
      });

      // Shading to make mountain relief easier to see
      map.addLayer({
        id: "terrain-hillshade",
        type: "hillshade",
        source: "terrain-dem",
        layout: { visibility: "none" },
        paint: {
          "hillshade-exaggeration": 0.7,
          "hillshade-shadow-color": "#263342",
          "hillshade-highlight-color": "#f5edda",
          "hillshade-illumination-direction": 315
        }
      });

      // Free global 3D building data from OpenFreeMap / OpenStreetMap.
      map.addSource("terra-3d-buildings", {
        type: "vector",
        url: "https://tiles.openfreemap.org/planet"
      });

      map.addLayer({
        id: "terra-3d-buildings-layer",
        type: "fill-extrusion",
        source: "terra-3d-buildings",
        "source-layer": "building",
        minzoom: 13,
        paint: {
          "fill-extrusion-color": "#aebdca",
          "fill-extrusion-height": [
            "max",
            3,
            [
              "coalesce",
              ["to-number", ["get", "render_height"]],
              ["to-number", ["get", "height"]],
              ["*", ["to-number", ["get", "building:levels"], 2], 3]
            ]
          ],
          "fill-extrusion-base": [
            "coalesce",
            ["to-number", ["get", "render_min_height"]],
            ["to-number", ["get", "min_height"]],
            0
          ],
          "fill-extrusion-opacity": 0.88,
          "fill-extrusion-vertical-gradient": true
        }
      }, "roads-layer");

      console.log("TERRA AI: Global 3D building layer enabled.");

const initialSatellite = mapModeRef.current === "satellite";

      map.setProjection({
        type: initialSatellite ? "globe" : "mercator"
      });

      map.setPitch(0);
      const satelliteVisible = mapModeRef.current === "satellite";
      map.setLayoutProperty("satellite-layer", "visibility", satelliteVisible ? "visible" : "none");
      map.setLayoutProperty("roads-layer", "visibility", satelliteVisible ? "visible" : "none");
      map.setLayoutProperty("labels-layer", "visibility", satelliteVisible ? "visible" : "none");
      map.setLayoutProperty("terrain-layer", "visibility", satelliteVisible ? "none" : "visible");
      map.setLayoutProperty("terrain-hillshade", "visibility", satelliteVisible ? "none" : "visible");

      locations.forEach(location => {
        const element = document.createElement("div");
        element.className = "terra-marker";

        const pulse = document.createElement("span");
        pulse.className = "marker-pulse";

        const label = document.createElement("span");
        label.className = "marker-label";
        label.textContent = location.name;

        element.append(pulse, label);

        element.addEventListener("click", event => {
          event.stopPropagation();

          map.flyTo({
            center: [location.lng, location.lat],
            zoom: 13,
            pitch: 40,
            speed: 1.1,
            essential: true
          });

          setActiveLocation(location);
          callback.current?.(location);
        });

        const marker = new maplibregl.Marker({
          element,
          anchor: "center"
        })
          .setLngLat([location.lng, location.lat])
          .addTo(map);

        markers.current.push(marker);
      });

      markers.current.forEach(marker => {
        marker.getElement().style.display = researchSitesRef.current ? "" : "none";
      });
    });

    return () => {
      markers.current.forEach(marker => marker.remove());
      markers.current = [];
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyMapMode = () => {
      if (!map.isStyleLoaded()) return;

      const satelliteVisible = mapMode === "satellite";

      // Limit zoom independently for Terrain and Satellite views
      map.setMaxZoom(satelliteVisible ? 19 : 10);

      map.stop();

      map.setProjection({
        type: satelliteVisible ? "globe" : "mercator"
      });

      if (satelliteVisible) {
        map.jumpTo({
          pitch: 0,
          zoom: Math.min(map.getZoom(), 2.5)
        });
      } else {
        map.jumpTo({
          pitch: 0
        });
      }

      map.triggerRepaint();

      map.setLayoutProperty("satellite-layer", "visibility", satelliteVisible ? "visible" : "none");
      map.setLayoutProperty("roads-layer", "visibility", satelliteVisible ? "visible" : "none");
      map.setLayoutProperty("labels-layer", "visibility", satelliteVisible ? "visible" : "none");
      map.setLayoutProperty("terrain-layer", "visibility", satelliteVisible ? "none" : "visible");
      map.setLayoutProperty("terrain-hillshade", "visibility", satelliteVisible ? "none" : "visible");
    };

    if (map.isStyleLoaded()) {
      applyMapMode();
    } else {
      map.once("load", applyMapMode);
    }

    return () => map.off("load", applyMapMode);
  }, [mapMode]);

  useEffect(() => {
    markers.current.forEach(marker => {
      const element = marker.getElement();
      element.style.setProperty(
        "display",
        showResearchSites ? "flex" : "none",
        "important"
      );
    });
  }, [showResearchSites]);

  // Navigate to the location selected from global search or a marker.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLocation) return;

    const latitude = Number(selectedLocation.lat);
    const longitude = Number(selectedLocation.lng);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) return;

    map.flyTo({
      center: [longitude, latitude],
      zoom: 13,
      pitch: 40,
      speed: 1.2,
      essential: true
    });

    setActiveLocation(selectedLocation);
  }, [selectedLocation]);

  return (
    <div className="earth-container">
      <div ref={container} className="earth-map" />

      <div style={{
        position: "absolute",
        top: "14px",
        left: "14px",
        zIndex: 5,
        padding: "11px 15px",
        borderRadius: "10px",
        background: "rgba(8, 18, 30, 0.9)",
        border: "1px solid rgba(130, 200, 255, 0.3)",
        color: "#d9efff",
        backdropFilter: "blur(12px)",
        fontSize: "11px",
        letterSpacing: "1px",
        pointerEvents: "none"
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "8px"
        }}>
          <span className="status-dot" />
          {mapMode === "satellite"
            ? "SATELLITE EXPLORER ACTIVE"
            : "TERRAIN EXPLORER ACTIVE"}
        </div>

        <div style={{
          marginTop: "5px",
          color: "#9aafc3",
          letterSpacing: "0.3px"
        }}>
          {mapMode === "satellite"
            ? "ESRI SATELLITE IMAGERY"
            : "ESRI WORLD TOPOGRAPHIC MAP"}
        </div>

        <div style={{
          marginTop: "5px",
          color: "#9aafc3"
        }}>
          RESEARCH SITES: {showResearchSites ? "VISIBLE" : "HIDDEN"}
        </div>
      </div>

      {activeLocation && (
        <button
          onClick={() => {
            const url =
              "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" +
              activeLocation.lat + "," + activeLocation.lng;

            window.open(url, "_blank", "noopener,noreferrer");
          }}
          style={{
            position: "absolute",
            bottom: "55px",
            left: "18px",
            zIndex: 10,
            padding: "12px 18px",
            border: "1px solid #42dfff",
            borderRadius: "9px",
            background: "#09243a",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer"
          }}
        >
          ◉ OPEN GOOGLE STREET VIEW
        </button>
      )}

      <div className="map-caption">
        <span className="status-dot" />
        {mapMode === "satellite"
          ? "SATELLITE + ROADS + PLACE LABELS · © ESRI"
          : "TOPOGRAPHIC TERRAIN MAP · © ESRI"}
      </div>
    </div>
  );
}




