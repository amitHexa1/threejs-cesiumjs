import * as Cesium from "cesium";
import * as THREE from "three";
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
const threeRenderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
});
threeRenderer.setSize(window.innerWidth, window.innerHeight);
threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
threeRenderer.toneMappingExposure = 1.5;
threeRenderer.outputColorSpace = THREE.SRGBColorSpace;
threeContainer?.appendChild(threeRenderer.domElement);

const gltfLoader = new GLTFLoader();
let glbModel: THREE.Object3D;

const hdrUrl =
    "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/zwartkops_straight_morning_1k.hdr";
const hdrLoader = new RGBELoader();

const modelParams = {
    posX: position.x,
    posY: position.y,
    posZ: position.z,
    rotX: 94,
    rotY: 70,
    rotZ: 288,
    scale: 5.7,
};

hdrLoader.load(
    hdrUrl,
    (texture) => {
        const pmremGenerator = new THREE.PMREMGenerator(threeRenderer);
        pmremGenerator.compileEquirectangularShader();

        const envMap = pmremGenerator.fromEquirectangular(texture).texture;

        pmremGenerator.dispose();
        texture.dispose();
        // Load the model after HDR is ready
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

                // Apply environment map to all materials
                glbModel.traverse((child) => {
                    if ((child as THREE.Mesh).isMesh) {
                        const mesh = child as THREE.Mesh;
                        const material = mesh.material as THREE.Material;

                        // Handle both single materials and material arrays
                        const materials = Array.isArray(material)
                            ? material
                            : [material];

                        materials.forEach((mat: THREE.Material) => {
                            if (
                                mat instanceof THREE.MeshStandardMaterial ||
                                mat instanceof THREE.MeshPhysicalMaterial
                            ) {
                                // Ensure the material uses the environment map
                                mat.envMap = envMap;
                                mat.envMapIntensity = 0.5;
                                mat.needsUpdate = true;
                            }
                        });

                        // Ensure mesh casts and receives shadows
                        mesh.castShadow = true;
                        mesh.receiveShadow = true;
                    }
                });

                threeScene.add(glbModel);
            },
            undefined,
            (error) => {
                console.error("Error loading model:", error);
            }
        );
    },
    undefined,
    (error) => {
        console.error("Error loading HDR:", error);

        // Fallback: load model without HDR
        gltfLoader.load("/SakarV1.0.glb", (gltf) => {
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
        });
    }
);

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
