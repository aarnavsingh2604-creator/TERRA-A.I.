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
  showResearchSites = true
}) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const callbackRef = useRef(onSelectLocation);
  const [error, setError] = useState("");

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

  // Fly to searched research locations.
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || !search.trim()) return;

    const match = locations.find((location) =>
      location.name.toLowerCase().includes(search.trim().toLowerCase())
    );

    if (match) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          match.lng,
          match.lat,
          1800000
        ),
        duration: 2
      });

      callbackRef.current?.(match);
    }
  }, [search]);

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
