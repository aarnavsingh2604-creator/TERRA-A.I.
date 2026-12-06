import React, { useEffect, useRef, useState } from "react";
import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";

const locations = [
  { name: "Atacama Desert", country: "Chile", lat: -23.5, lng: -68.2, type: "Desert analog", score: 94 },
  { name: "Iceland Highlands", country: "Iceland", lat: 64.8, lng: -18.5, type: "Volcanic analog", score: 91 },
  { name: "Ladakh", country: "India", lat: 34.15, lng: 77.57, type: "High-altitude analog", score: 89 },
  { name: "Namib Desert", country: "Namibia", lat: -24.8, lng: 15.2, type: "Desert analog", score: 87 },
  { name: "Hawaii", country: "United States", lat: 19.6, lng: -155.5, type: "Volcanic analog", score: 85 }
];

export default function CesiumEarth({
  onSelectLocation,
  search = "",
  showResearchSites = true,
  selectedLocation = null
}) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const callbackRef = useRef(onSelectLocation);
  const [error, setError] = useState("");
  const [groundMode, setGroundMode] = useState(false);

  callbackRef.current = onSelectLocation;

  // Initialize Cesium only once.
  useEffect(() => {
    if (!containerRef.current) return;

    let viewer;

    try {
      viewer = new Cesium.Viewer(containerRef.current, {
        baseLayer: false,
        terrainProvider: new Cesium.EllipsoidTerrainProvider(),
        animation: false,
        timeline: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        baseLayerPicker: false,
        skyBox: false,
        scene3DOnly: true
      });

      viewerRef.current = viewer;

      // Free global terrain; no Cesium ion token required.
      Cesium.CesiumTerrainProvider.fromUrl(
        "https://terrain.reearth.land/cesium-mesh/ellipsoid",
        {
          requestVertexNormals: true,
          requestWaterMask: true
        }
      ).then((terrainProvider) => {
        if (!viewer.isDestroyed()) {
          viewer.terrainProvider = terrainProvider;
          viewer.scene.requestRender();
          console.log("TERRA AI: Free 3D terrain loaded.");
        }
      }).catch((terrainError) => {
        console.warn(
          "Free terrain unavailable. Keeping the original globe.",
          terrainError
        );
      });

      viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          credit: "Source: Esri, World Imagery",
          maximumLevel: 19
        })
      );

      viewer.scene.globe.show = true;
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#101b2b");
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#050b16");

      const controls = viewer.scene.screenSpaceCameraController;

      controls.enableRotate = true;
      controls.enableTranslate = true;
      controls.enableZoom = true;
      controls.enableTilt = true;
      controls.enableLook = true;
      controls.enableCollisionDetection = false;

      // Allow free globe rotation in both directions.
      controls.rotateEventTypes = [
        Cesium.CameraEventType.LEFT_DRAG
      ];

      controls.tiltEventTypes = [
        Cesium.CameraEventType.RIGHT_DRAG,
        Cesium.CameraEventType.MIDDLE_DRAG
      ];

      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(15, 20, 22000000),
        orientation: {
          heading: 0,
          pitch: Cesium.Math.toRadians(-90),
          roll: 0
        }
      });

      // Select research markers.
      const handler = new Cesium.ScreenSpaceEventHandler(
        viewer.scene.canvas
      );

      handler.setInputAction((movement) => {
        const picked = viewer.scene.pick(movement.position);
        const id = picked?.id?.id;

        if (typeof id === "string" && id.startsWith("terra-")) {
          const location = locations.find(
            (item) => `terra-${item.name}` === id
          );

          if (location) callbackRef.current?.(location);
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      viewer.__terraHandler = handler;
      setError("");
    } catch (err) {
      console.error("Cesium initialization failed:", err);
      setError(err.message || "Unable to initialize the 3D globe.");
    }

    return () => {
      if (viewer && !viewer.isDestroyed()) {
        viewer.__terraHandler?.destroy();
        viewer.destroy();
      }

      viewerRef.current = null;
    };
  }, []);


// TERRA OSM BUILDING LOADER
// Loads nearby OpenStreetMap building footprints without a Cesium ion token.
useEffect(() => {
  const viewer = viewerRef.current;

  if (!viewer || viewer.isDestroyed() || !selectedLocation) return;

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

  const controller = new AbortController();
  const addedEntities = [];
  let active = true;

  const loadBuildings = async () => {
    try {
      // Keep each request local to approximately a 1.5 km area.
      const radius = 0.012;
      const south = Math.max(-90, latitude - radius);
      const north = Math.min(90, latitude + radius);
      const west = Math.max(-180, longitude - radius);
      const east = Math.min(180, longitude + radius);

      const query = `
        [out:json][timeout:25];
        way["building"](${south},${west},${north},${east});
        out body geom;
      `;

      const response = await fetch(
        "https://ovp.dresel.systems/api-as/interpreter",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
          },
          body: new URLSearchParams({ data: query }),
          signal: controller.signal
        }
      );

      if (!response.ok) {
        throw new Error("Building data service returned HTTP " + response.status);
      }

      const data = await response.json();

      if (!active || viewer.isDestroyed()) return;

      const buildings = (data.elements || [])
        .filter(element =>
          element.type === "way" &&
          element.tags?.building &&
          Array.isArray(element.geometry) &&
          element.geometry.length >= 4 &&
          element.geometry.length <= 250
        )
        .slice(0, 1000);

      for (const building of buildings) {
        if (!active || viewer.isDestroyed()) return;

        const coordinates = building.geometry
          .map(point => [Number(point.lon), Number(point.lat)])
          .filter(point =>
            Number.isFinite(point[0]) &&
            Number.isFinite(point[1])
          );

        if (coordinates.length < 4) continue;

        const positions = coordinates.flat();

        const tags = building.tags || {};

        const parseHeight = value => {
          if (value === undefined || value === null) return NaN;

          const text = String(value).trim();
          const number = Number.parseFloat(text);

          if (!Number.isFinite(number)) return NaN;

          return /\bft\b|feet|foot/i.test(text)
            ? number * 0.3048
            : number;
        };

        const levels = Number.parseFloat(tags["building:levels"]);
        const taggedHeight = parseHeight(tags.height);
        const taggedBase = parseHeight(tags.min_height);

        const height = Math.min(
          200,
          Math.max(
            3,
            Number.isFinite(taggedHeight)
              ? taggedHeight
              : Number.isFinite(levels)
                ? levels * 3.2
                : 6
          )
        );

        const baseHeight = Math.max(
          0,
          Math.min(
            height - 1,
            Number.isFinite(taggedBase) ? taggedBase : 0
          )
        );

        const entity = viewer.entities.add({
          id: `terra-osm-building-${building.id}`,
          polygon: {
            hierarchy: Cesium.Cartesian3.fromDegreesArray(positions),

            // Both base and top are referenced to the terrain surface.
            height: baseHeight,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,

            extrudedHeight: height,
            extrudedHeightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,

            material: Cesium.Color.fromCssColorString("#91a9ba")
              .withAlpha(0.92),

            outline: true,
            outlineColor: Cesium.Color.fromCssColorString("#263b4d"),
            outlineWidth: 1
          }
        });

        addedEntities.push(entity);
      }

      if (active && !viewer.isDestroyed()) {
        viewer.scene.requestRender();

        console.log(
          `TERRA AI: Loaded ${addedEntities.length} nearby 3D buildings.`
        );
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.warn("TERRA AI building loading unavailable:", err);
      }
    }
  };

  loadBuildings();

  return () => {
    active = false;
    controller.abort();

    if (!viewer.isDestroyed()) {
      addedEntities.forEach(entity => viewer.entities.remove(entity));
      viewer.scene.requestRender();
    }
  };
}, [selectedLocation]);
  // First-person Ground Explorer.
  useEffect(() => {
    if (!groundMode) return;

    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    let active = true;
    let frameId;
    let previousTime = 0;

    const keys = new Set();
    const canvas = viewer.scene.canvas;
    const camera = viewer.camera;
    const controller = viewer.scene.screenSpaceCameraController;

    controller.enableInputs = false;

    const startPosition = async () => {
      const targetLocation =
        selectedLocation ||
        locations.find((location) =>
          location.name.toLowerCase().includes(search.trim().toLowerCase())
        );

      if (
        !targetLocation ||
        !Number.isFinite(Number(targetLocation.lat)) ||
        !Number.isFinite(Number(targetLocation.lng))
      ) {
        setError("Search for and select a location before entering Ground Explorer.");
        setGroundMode(false);
        return;
      }

      const longitude = Number(targetLocation.lng);
      const latitude = Number(targetLocation.lat);
      let elevation = 0;

      try {
        const positions = [{
          longitude: Cesium.Math.toRadians(longitude),
          latitude: Cesium.Math.toRadians(latitude),
          height: 0
        }];

        const sampled = await Cesium.sampleTerrainMostDetailed(
          viewer.terrainProvider,
          positions
        );

        if (sampled[0] && Number.isFinite(sampled[0].height)) {
          elevation = sampled[0].height;
        }
      } catch (err) {
        console.warn("Terrain sampling unavailable:", err);
      }

      if (!active || viewer.isDestroyed()) return;

      camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          longitude,
          latitude,
          elevation + 1.7
        ),
        orientation: {
          heading: 0,
          pitch: Cesium.Math.toRadians(-5),
          roll: 0
        }
      });

      viewer.scene.requestRender();
    };

    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();

      if (["w", "a", "s", "d"].includes(key)) {
        event.preventDefault();
        keys.add(key);
      }
    };

    const onKeyUp = (event) => {
      keys.delete(event.key.toLowerCase());
    };

    const onBlur = () => keys.clear();

    const onMouseMove = (event) => {
      if (document.pointerLockElement !== canvas) return;

      camera.lookRight(-event.movementX * 0.002);
      camera.lookUp(-event.movementY * 0.002);
      viewer.scene.requestRender();
    };

    const animate = (time) => {
      if (!active || viewer.isDestroyed()) return;

      const delta = previousTime
        ? Math.min((time - previousTime) / 1000, 0.05)
        : 0;

      previousTime = time;

      const speed = 12 * delta;

      if (keys.has("w")) camera.moveForward(speed);
      if (keys.has("s")) camera.moveBackward(speed);
      if (keys.has("a")) camera.moveLeft(speed);
      if (keys.has("d")) camera.moveRight(speed);

      if (keys.size > 0) {
        const cartographic = camera.positionCartographic;
        const groundHeight = viewer.scene.globe.getHeight(cartographic);

        if (Number.isFinite(groundHeight)) {
          const heading = camera.heading;
          const pitch = camera.pitch;
          const roll = camera.roll;

          camera.setView({
            destination: Cesium.Cartesian3.fromRadians(
              cartographic.longitude,
              cartographic.latitude,
              groundHeight + 1.7
            ),
            orientation: { heading, pitch, roll }
          });
        }

        viewer.scene.requestRender();
      }

      frameId = requestAnimationFrame(animate);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("mousemove", onMouseMove);

    startPosition();
    frameId = requestAnimationFrame(animate);

    return () => {
      active = false;
      cancelAnimationFrame(frameId);

      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("mousemove", onMouseMove);

      if (document.pointerLockElement === canvas) {
        document.exitPointerLock();
      }

      if (!viewer.isDestroyed()) {
        controller.enableInputs = true;
        viewer.scene.requestRender();
      }
    };
  }, [groundMode, selectedLocation, search]);
  // Add or remove research markers.
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    locations.forEach((location) => {
      viewer.entities.removeById(`terra-${location.name}`);
    });

    if (showResearchSites) {
      locations.forEach((location) => {
        viewer.entities.add({
          id: `terra-${location.name}`,
          position: Cesium.Cartesian3.fromDegrees(
            location.lng,
            location.lat
          ),
          point: {
            pixelSize: 11,
            color: Cesium.Color.fromCssColorString("#46e5c0"),
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2,
            disableDepthTestDistance: Number.POSITIVE_INFINITY
          },
          label: {
            text: location.name,
            font: "13px sans-serif",
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, -18),
            distanceDisplayCondition:
              new Cesium.DistanceDisplayCondition(0, 12000000)
          }
        });
      });
    }
  }, [showResearchSites]);

  // Navigate Cesium to any location selected from global search.
  useEffect(() => {
    const viewer = viewerRef.current;

    if (
      !viewer ||
      viewer.isDestroyed() ||
      !selectedLocation ||
      groundMode
    ) return;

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

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        longitude,
        latitude,
        1800000
      ),
      duration: 2
    });
  }, [selectedLocation, groundMode]);

  return (
    <div
      ref={containerRef}
      className="cesium-earth-container"
      style={{
        width: "100%",
        height: "100%",
        minHeight: "500px",
        position: "relative",
        overflow: "hidden",
        background: "#050b16"
      }}
    >
      {groundMode ? (
        <div style={{
          position: "absolute",
          zIndex: 20,
          top: 16,
          right: 16,
          display: "flex",
          flexDirection: "column",
          gap: 10
        }}>
          <button
            onClick={() => containerRef.current?.querySelector("canvas")?.requestPointerLock?.()}
            style={{
              padding: "12px 18px",
              background: "#0d9488",
              color: "white",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontWeight: 700
            }}
          >
            Click to Look Around
          </button>

          <div style={{
            color: "white",
            background: "rgba(5,11,22,0.85)",
            padding: 12,
            borderRadius: 8,
            fontSize: 13
          }}>
            W A S D â€” Walk<br />
            Mouse â€” Look around<br />
            ESC â€” Release mouse
          </div>

          <button
            onClick={() => setGroundMode(false)}
            style={{
              padding: "12px 18px",
              background: "#263449",
              color: "white",
              border: "1px solid #64748b",
              borderRadius: 8,
              cursor: "pointer"
            }}
          >
            Exit Ground Mode
          </button>
        </div>
      ) : (
        <button
          onClick={() => { if (!selectedLocation) { setError("Search for and select a location first."); return; } setError(""); setGroundMode(true); }}
          style={{
            position: "absolute",
            zIndex: 20,
            right: 16,
            bottom: 20,
            padding: "14px 20px",
            background: "#0d9488",
            color: "white",
            border: "none",
            borderRadius: 10,
            cursor: "pointer",
            fontWeight: 700,
            boxShadow: "0 4px 15px rgba(0,0,0,0.35)"
          }}
        >
          Explore on Ground
        </button>
      )}
      {error && (
        <div style={{
          position: "absolute",
          zIndex: 10,
          top: 15,
          left: 15,
          padding: 12,
          background: "#351b25",
          color: "white",
          borderRadius: 8
        }}>
          Cesium error: {error}
        </div>
      )}
    </div>
  );
}


