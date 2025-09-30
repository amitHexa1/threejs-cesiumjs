// CameraSync.tsx
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import * as Cesium from "cesium";

export function CameraSync({
  cesiumViewer,
  threeCamera,
}: {
  cesiumViewer: React.MutableRefObject<Cesium.Viewer | undefined>;
  threeCamera: React.MutableRefObject<THREE.PerspectiveCamera>;
}) {
  useFrame(() => {
    if (!cesiumViewer.current || !threeCamera.current) return;

    const cesiumCam = cesiumViewer.current.camera;

    // Use Cesium world coordinates for stable sync
    const pos = cesiumCam.positionWC;
    const dir = cesiumCam.directionWC;
    const up = cesiumCam.upWC;
    const target = Cesium.Cartesian3.add(pos, dir, new Cesium.Cartesian3());

    threeCamera.current.position.set(pos.x, pos.y, pos.z);
    threeCamera.current.up.set(up.x, up.y, up.z);
    threeCamera.current.lookAt(target.x, target.y, target.z);
  });

  return null;
}
