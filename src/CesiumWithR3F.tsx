import React, { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, useGLTF, OrbitControls } from "@react-three/drei";
import * as Cesium from "cesium";
import * as THREE from "three";

// Set your Cesium Ion token
Cesium.Ion.defaultAccessToken =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI5NTQ3Yzg3NS1mNzlkLTQ3M2YtOTcwYy1hNjIxMGIzYzgyMTgiLCJpZCI6MjYxOTMwLCJpYXQiOjE3MzM5OTE5ODB9.4rfuvGbInCi563BG5SSxJlKcFXrrj2TZjoA1n57HCig";

const location = {
  lat: 23.6063566157,
  lon: 72.3890292287,
  height: 39.8597648106,
};
const position = Cesium.Cartesian3.fromDegrees(
  location.lon,
  location.lat,
  location.height
);

const tilesetOptions: Cesium.Cesium3DTileset.ConstructorOptions = {
  skipLevelOfDetail: true,
  baseScreenSpaceError: 1024,
  skipScreenSpaceErrorFactor: 16,
  skipLevels: 1,
  immediatelyLoadDesiredLevelOfDetail: false,
  loadSiblings: false,
  cullWithChildrenBounds: true,
};

// ---------------------
// GLB Model
// ---------------------
function GLBModel({ modelParams }: { modelParams: any }) {
  const { scene } = useGLTF("/SakarV1.0.glb");

  scene.position.set(modelParams.posX, modelParams.posY, modelParams.posZ);
  scene.rotation.set(
    THREE.MathUtils.degToRad(modelParams.rotX),
    THREE.MathUtils.degToRad(modelParams.rotY),
    THREE.MathUtils.degToRad(modelParams.rotZ)
  );
  scene.scale.set(modelParams.scale, modelParams.scale, modelParams.scale);

  return <primitive object={scene} />;
}

// ---------------------
// CameraSync (Three → Cesium)
// ---------------------
const CameraSync = ({ cesiumViewer, threeCamera }: any) => {
  useFrame(() => {
    if (!cesiumViewer.current || !threeCamera.current) return;
    const cam = cesiumViewer.current.camera;

    const pos = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const up = new THREE.Vector3();

    threeCamera.current.getWorldPosition(pos);
    threeCamera.current.getWorldDirection(dir);
    up.copy(threeCamera.current.up).applyQuaternion(
      threeCamera.current.quaternion
    );

    const cesiumPos = new Cesium.Cartesian3(pos.x, pos.y, pos.z);
    const cesiumDir = new Cesium.Cartesian3(dir.x, dir.y, dir.z);
    const cesiumUp = new Cesium.Cartesian3(up.x, up.y, up.z);

    cam.position = cesiumPos;
    cam.direction = cesiumDir;
    cam.up = cesiumUp;
    cam.right = Cesium.Cartesian3.cross(
      cesiumDir,
      cesiumUp,
      new Cesium.Cartesian3()
    );
    cam.frustum.near = 1.0; // optional
    cam.frustum.far = 1e7; // optional
  });

  return null;
};

// ---------------------
// Main Component
// ---------------------
export default function CesiumWithR3F() {
  const cesiumContainerRef = useRef<HTMLDivElement>(null);
  const threeCamera = useRef(new THREE.PerspectiveCamera());
  const cesiumViewer = useRef<Cesium.Viewer | undefined>(undefined);

  const modelParams = {
    posX: position.x,
    posY: position.y,
    posZ: position.z,
    rotX: 94,
    rotY: 70,
    rotZ: 288,
    scale: 5.7,
  };

  useEffect(() => {
    if (!cesiumContainerRef.current) return;

    (async () => {
      let terrainProvider;
      try {
        terrainProvider = await Cesium.createWorldTerrainAsync();
      } catch (e) {
        console.warn("Failed to load world terrain, using ellipsoid terrain.");
        terrainProvider = new Cesium.EllipsoidTerrainProvider();
      }

      const viewer = new Cesium.Viewer(cesiumContainerRef.current!, {
        terrainProvider,
        skyBox: false,
        baseLayerPicker: false,
        geocoder: false,
        sceneModePicker: false,
        animation: false,
        timeline: false,
        navigationHelpButton: false,
      });

      viewer.scene.debugShowFramesPerSecond = true;
      cesiumViewer.current = viewer;

      const tileset = await Cesium.Cesium3DTileset.fromUrl(
        "/building/obj tranfromed/tileset.json",
        tilesetOptions
      );
      viewer.scene.primitives.add(tileset);
      viewer.zoomTo(tileset);

      return () => viewer.destroy();
    })();
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <div ref={cesiumContainerRef} style={{ width: "100%", height: "100%" }} />
      <Canvas
        camera={threeCamera.current}
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        <ambientLight intensity={0.4} />
        <Environment preset="sunset" />
        <GLBModel modelParams={modelParams} />
        <OrbitControls makeDefault />
        <CameraSync cesiumViewer={cesiumViewer} threeCamera={threeCamera} />
      </Canvas>
    </div>
  );
}
