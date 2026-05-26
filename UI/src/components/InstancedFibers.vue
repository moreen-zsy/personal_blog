<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';

const COUNT = 14000;
const canvasRef = ref<HTMLCanvasElement | null>(null);
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let mesh: THREE.InstancedMesh | null = null;
let material: THREE.ShaderMaterial | null = null;
let animId = 0;
const mouse = { x: 0, y: 0 };
const timeRef = { current: 0 };
const dummy = new THREE.Object3D();

const fiberVertexShader = `
attribute vec3 rnd;
uniform float uTime;
uniform float uOpacity;
varying vec3 vColor;
varying float vRnd;

void main() {
  vRnd = rnd.z;
  float seed = rnd.x + rnd.y;
  vec3 p = position;
  float move = cos(uTime + rnd.y) * rnd.y * 0.5;
  p.x += move;
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  vec3 color1 = vec3(1.0, 0.0, 0.33);
  vec3 color2 = vec3(0.0, 0.94, 1.0);
  float t = smoothstep(-0.2, 0.8, cos(uTime * 0.001 + seed));
  vColor = mix(color1, color2, t);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const fiberFragmentShader = `
uniform float uOpacity;
varying vec3 vColor;
varying float vRnd;

void main() {
  vec3 color = mix(vec3(0.1), vColor, vRnd);
  gl_FragColor = vec4(color, vRnd * uOpacity);
}
`;

function init() {
  const canvas = canvasRef.value;
  if (!canvas) return;

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    60,
    canvas.clientWidth / canvas.clientHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 5);

  const geometry = new THREE.CylinderGeometry(0.01, 0.01, 10, 8, 1);

  const rndArray = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT * 3; i += 3) {
    rndArray[i + 0] = (Math.random() - 0.5) * 2;
    rndArray[i + 1] = (Math.random() - 0.5) * 2;
    rndArray[i + 2] = Math.random();
  }
  geometry.setAttribute('rnd', new THREE.InstancedBufferAttribute(rndArray, 3));

  material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: fiberVertexShader,
    fragmentShader: fiberFragmentShader,
    depthWrite: false,
    transparent: true,
  });

  mesh = new THREE.InstancedMesh(geometry, material, COUNT);
  mesh.frustumCulled = false;
  scene.add(mesh);

  animate();
}

function animate() {
  animId = requestAnimationFrame(animate);
  if (!mesh || !material || !renderer || !scene || !camera) return;

  timeRef.current += 0.01;
  const t = timeRef.current;

  for (let i = 0; i < COUNT; i++) {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(t * i * 0.001, t * i * 0.0001, 0);
    dummy.translateZ(-i * 0.1);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  material.uniforms.uTime.value = mouse.x * t;
  if (material.uniforms.uOpacity.value < 0.8) {
    material.uniforms.uOpacity.value += 0.02;
  }
  mesh.rotation.set(-mouse.y * 0.1, mouse.x * 0.1, 0);

  renderer.render(scene, camera);
}

function onPointerMove(e: PointerEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;
  mouse.x = e.offsetX / canvas.clientWidth - 0.5;
  mouse.y = e.offsetY / canvas.clientHeight - 0.5;
}

function onResize() {
  const canvas = canvasRef.value;
  if (!canvas || !renderer || !camera) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

onMounted(() => {
  init();
  const canvas = canvasRef.value;
  if (canvas) {
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('resize', onResize);
  }
});

onUnmounted(() => {
  cancelAnimationFrame(animId);
  const canvas = canvasRef.value;
  if (canvas) {
    canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
  }
  renderer?.dispose();
  material?.dispose();
});
</script>

<template>
  <canvas
    ref="canvasRef"
    class="w-full h-full block"
    style="touch-action: none;"
  />
</template>
