/* Lumea: a real Three.js scene (not the hand-rolled SDF shader kit/scene.js
   uses for the hero "chair") showing a fully-modeled villa — built in
   Blender from a licensed architectural asset, re-lit to match Lumea's
   warm terracotta palette, exported as Draco-compressed glTF. Same
   drag-to-rotate (OrbitControls, rotate-only) and idle auto-spin pattern
   used across the SEYOFI site family. Visibility-gated and paused under
   prefers-reduced-motion / tab-hidden. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

(function () {
  'use strict';
  var host = document.getElementById('three-casa');
  if (!host) return;
  var box = host.closest('.scene') || host.parentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cols = (host.dataset.colors || '#7A3F28,#F3E6D8,#C98A3F,#2B1A08').split(',');
  var CLAY = cols[0], SKY = cols[1], ACCENT = cols[2], GROUND = cols[3];

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  } catch (e) { renderer = null; }
  if (!renderer || !renderer.getContext()) { box.classList.add('no-gl'); return; }

  renderer.setClearColor(SKY, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(14, 9, 13);

  scene.add(new THREE.HemisphereLight(SKY, GROUND, 1.0));
  var key = new THREE.DirectionalLight(0xffd9ad, 2.2);
  key.position.set(-10, 16, 10);
  scene.add(key);
  var rim = new THREE.DirectionalLight(ACCENT, 0.5);
  rim.position.set(8, 6, -8);
  scene.add(rim);

  var house = new THREE.Group();
  scene.add(house);

  var draco = new DRACOLoader();
  draco.setDecoderPath('https://unpkg.com/three@0.169.0/examples/jsm/libs/draco/');
  var loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.load('kit/models/casa.glb', function (gltf) {
    var model = gltf.scene;
    var box3 = new THREE.Box3().setFromObject(model);
    var center = box3.getCenter(new THREE.Vector3());
    model.position.sub(center);
    house.add(model);
    if (!visible) renderer.render(scene, camera);
  });

  var target = new THREE.Vector3(0, 2.4, 0);
  camera.lookAt(target);

  function size() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  var controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = Math.PI * 0.25;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.autoRotate = !reduced;
  controls.autoRotateSpeed = 0.9;
  var idleTimer;
  controls.addEventListener('start', function () {
    controls.autoRotate = false;
    clearTimeout(idleTimer);
  });
  controls.addEventListener('end', function () {
    if (reduced) return;
    idleTimer = setTimeout(function () { controls.autoRotate = true; }, 2200);
  });

  var visible = false, raf = 0;
  function frame() {
    raf = 0;
    if (!visible || document.hidden) return;
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  size();
  controls.update();
  renderer.render(scene, camera);
  box.classList.add('has-gl');

  new ResizeObserver(function () { size(); if (!visible) renderer.render(scene, camera); }).observe(host);
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible) wake();
  }, { rootMargin: '100px' }).observe(box);
  document.addEventListener('visibilitychange', wake);
  renderer.domElement.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    cancelAnimationFrame(raf);
    box.classList.remove('has-gl');
    box.classList.add('no-gl');
  });
})();
