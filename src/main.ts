import * as Cesium from "cesium";
import * as THREE from "three";
import { createColoredCube } from "./cube";
import * as dat from "dat.gui";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/Addons.js";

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

const tilesetOptions = {
  skipLevelOfDetail: true,
  baseScreenSpaceError: 1024,
  skipScreenSpaceErrorFactor: 16,
  skipLevels: 1,
  immediatelyLoadDesiredLevelOfDetail: false,
  loadSiblings: false,
  cullWithChildrenBounds: true,
};

// CesiumJS
const cesiumViewer = new Cesium.Viewer("cesium", {
  terrainProvider: await Cesium.createWorldTerrainAsync(),
  skyBox: false,
  baseLayerPicker: false,
  geocoder: false,
  sceneModePicker: false,
  animation: false,
  timeline: false,
  navigationHelpButton: false,
});
cesiumViewer.scene.debugShowFramesPerSecond = true;

// cesiumViewer.scene.globe.show = false;
// cesiumViewer.scene.skyAtmosphere.show = false;
// cesiumViewer.scene.globe.depthTestAgainstTerrain = false;
const osmBuildings = await Cesium.createOsmBuildingsAsync();
// cesiumViewer.scene.primitives.add(osmBuildings);

const tileset1 = await Cesium.Cesium3DTileset.fromUrl(
  "/building/obj tranfromed/tileset.json",
  tilesetOptions
);
cesiumViewer.scene.primitives.add(tileset1);

// Three.js
const threeContainer = document.getElementById("three");
const threeScene = new THREE.Scene();
const threeCamera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  1,
  50000000
);
const threeRenderer = new THREE.WebGLRenderer({ alpha: true });
threeRenderer.setSize(window.innerWidth, window.innerHeight);
threeContainer?.appendChild(threeRenderer.domElement);

// // Create a cube in Three.js and add it to the scene
// const cube = createColoredCube();
// cube.position.set(position.x, position.y, position.z);
// threeScene.add(cube);

const gltfLoader = new GLTFLoader();
let glbModel: THREE.Object3D; // optional: keep reference if you need to manipulate it later

// const modelParams = {
//   posX: position.x,
//   posY: position.y,
//   posZ: position.z,
//   rotX: 94,
//   rotY: 70,
//   rotZ: 288,
//   scale: 5.7,
// };

// const gltfLoader = new GLTFLoader();
const hdrUrl =
  "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/furstenstein_1k.hdr";
const hdrLoader = new RGBELoader();

// let glbModel: THREE.Object3D;
const modelParams = {
  posX: position.x,
  posY: position.y,
  posZ: position.z,
  rotX: 94,
  rotY: 70,
  rotZ: 288,
  scale: 5.7,
};

// Load HDR first
hdrLoader.load(hdrUrl, (texture) => {
  // Process the HDR texture with PMREM
  const pmremGenerator = new THREE.PMREMGenerator(threeRenderer);
  pmremGenerator.compileEquirectangularShader();

  const envMap = pmremGenerator.fromEquirectangular(texture).texture;

  // Clean up
  pmremGenerator.dispose();
  texture.dispose();

  // Now load the GLB model
  gltfLoader.load(
    "/SakarV1.0.glb",
    (gltf) => {
      glbModel = gltf.scene;
      glbModel.position.set(
        modelParams.posX,
        modelParams.posY,
        modelParams.posZ
      );
      glbModel.rotation.set(
        THREE.MathUtils.degToRad(modelParams.rotX),
        THREE.MathUtils.degToRad(modelParams.rotY),
        THREE.MathUtils.degToRad(modelParams.rotZ)
      );
      glbModel.scale.set(
        modelParams.scale,
        modelParams.scale,
        modelParams.scale
      );

      threeScene.add(glbModel);

      const uniqueMaterials = new Set<THREE.Material>();

      // Traverse and convert all materials to MeshStandardMaterial
      glbModel.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];

          const newMaterials: THREE.Material[] = [];

          materials.forEach((mat) => {
            uniqueMaterials.add(mat);

            // Convert material to MeshStandardMaterial
            const standardMat = new THREE.MeshStandardMaterial({
              color: (mat as any).color
                ? (mat as any).color.clone()
                : new THREE.Color(0xffffff),
              map: (mat as any).map || null,
              metalness: (mat as any).metalness ?? 0.5,
              roughness: (mat as any).roughness ?? 0.5,
              // envMap: envMap,
              envMapIntensity: 1.0,
            });

            newMaterials.push(standardMat);
          });

          // Assign the new materials to the mesh
          mesh.material =
            newMaterials.length === 1 ? newMaterials[0] : newMaterials;
        }
      });

      console.log(uniqueMaterials);
    },
    undefined,
    (error) => {
      console.error("Error loading model:", error);
    }
  );
});

// gltfLoader.load(
//   "/SakarV1.0.glb",
//   (gltf) => {
//     glbModel = gltf.scene;
//     glbModel.position.set(modelParams.posX, modelParams.posY, modelParams.posZ);
//     glbModel.rotation.set(
//       THREE.MathUtils.degToRad(modelParams.rotX),
//       THREE.MathUtils.degToRad(modelParams.rotY),
//       THREE.MathUtils.degToRad(modelParams.rotZ)
//     );
//     glbModel.scale.set(modelParams.scale, modelParams.scale, modelParams.scale);
//     threeScene.add(glbModel);

//     const uniqueMaterials = new Set<THREE.Material>();

//     // Traverse the GLTF scene
//     glbModel.traverse((child) => {
//       if ((child as THREE.Mesh).isMesh) {
//         const mesh = child as THREE.Mesh;
//         if (Array.isArray(mesh.material)) {
//           mesh.material.forEach((mat) => uniqueMaterials.add(mat));
//         } else {
//           uniqueMaterials.add(mesh.material);
//         }
//       }
//     });

//     console.log(uniqueMaterials);

//     // // GUI
//     // const gui = new dat.GUI();
//     // const positionFolder = gui.addFolder("Position");
//     // positionFolder
//     //   .add(modelParams, "posX", -1000, 1000)
//     //   .onChange((val: number) => (glbModel.position.x = val));
//     // positionFolder
//     //   .add(modelParams, "posY", -1000, 1000)
//     //   .onChange((val: number) => (glbModel.position.y = val));
//     // positionFolder
//     //   .add(modelParams, "posZ", -1000, 1000)
//     //   .onChange((val: number) => (glbModel.position.z = val));
//     // positionFolder.open();

//     // const rotationFolder = gui.addFolder("Rotation");
//     // rotationFolder
//     //   .add(modelParams, "rotX", 0, 360)
//     //   .onChange(
//     //     (val: number) => (glbModel.rotation.x = THREE.MathUtils.degToRad(val))
//     //   );
//     // rotationFolder
//     //   .add(modelParams, "rotY", 0, 360)
//     //   .onChange(
//     //     (val: number) => (glbModel.rotation.y = THREE.MathUtils.degToRad(val))
//     //   );
//     // rotationFolder
//     //   .add(modelParams, "rotZ", 0, 360)
//     //   .onChange(
//     //     (val: number) => (glbModel.rotation.z = THREE.MathUtils.degToRad(val))
//     //   );
//     // rotationFolder.open();

//     // gui
//     //   .add(modelParams, "scale", 1, 10)
//     //   .onChange((val: number) => glbModel.scale.set(val, val, val));
//   },
//   undefined,
//   (error) => console.error(error)
// );

// const ambientLight = new THREE.AmbientLight(0xffffff, 50);
// threeScene.add(ambientLight);

// const hrdUrl =
//   "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/furstenstein_1k.hdr";

// const hdrLoad = new RGBELoader();
// hdrLoad.load(hrdUrl, (texture) => {
//   threeScene.environment = texture;
//   threeScene.environmentIntensity = 5;
//   // threeScene.background = texture;
// });

// const pmremGenerator = new THREE.PMREMGenerator(threeRenderer);
// pmremGenerator.compileEquirectangularShader();

// const hdrUrl =
//   "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/furstenstein_1k.hdr";
// new RGBELoader().load(hrdUrl, (texture) => {
//   const envMap = pmremGenerator.fromEquirectangular(texture).texture;
//   threeScene.environment = envMap;
//   threeScene.environmentIntensity = 5;
//   // threeScene.background = envMap; // optional
//   texture.dispose();
//   pmremGenerator.dispose();
// });

// // Direct the Cesium camera to look at the cube
// cesiumViewer.camera.lookAt(
//   position,
//   new Cesium.Cartesian3(200.0, 500.0, 300.0)
// );
// cesiumViewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);

cesiumViewer.zoomTo(tileset1);

function updateThreeJS() {
  // Update Three.js camera field of view to match Cesium camera's vertical FOV
  threeCamera.fov = Cesium.Math.toDegrees(cesiumViewer.camera.frustum.fovy);
  threeCamera.updateProjectionMatrix();

  // Sync Three.js camera with Cesium camera
  const cesiumCamera = cesiumViewer.camera;
  const cvm = cesiumCamera.viewMatrix;
  const civm = cesiumCamera.inverseViewMatrix;

  // Fix the extraction of camera position and direction from matrices
  const cameraPosition = Cesium.Cartesian3.fromElements(
    civm[12],
    civm[13],
    civm[14]
  );
  const cameraDirection = new Cesium.Cartesian3(-cvm[2], -cvm[6], -cvm[10]);
  const cameraUp = new Cesium.Cartesian3(cvm[1], cvm[5], cvm[9]);

  const cameraPositionVec3 = new THREE.Vector3(
    cameraPosition.x,
    cameraPosition.y,
    cameraPosition.z
  );
  const cameraDirectionVec3 = new THREE.Vector3(
    cameraDirection.x,
    cameraDirection.y,
    cameraDirection.z
  );
  const cameraUpVec3 = new THREE.Vector3(cameraUp.x, cameraUp.y, cameraUp.z);

  // Update Three.js camera position and orientation
  threeCamera.position.copy(cameraPositionVec3);
  threeCamera.up.copy(cameraUpVec3);
  threeCamera.lookAt(cameraPositionVec3.clone().add(cameraDirectionVec3));

  // Apply rotation to the cube
  // cube.rotation.x += 0.01;
  // Render the scene with the updated camera
  threeRenderer.render(threeScene, threeCamera);
}

// Handle window resizing
window.addEventListener("resize", () => {
  const width = window.innerWidth;
  const height = window.innerHeight;

  threeRenderer.setSize(width, height);
  threeCamera.aspect = width / height;
  threeCamera.updateProjectionMatrix();
});

function renderLoop() {
  requestAnimationFrame(renderLoop);
  cesiumViewer.render();
  updateThreeJS();
}

renderLoop();
