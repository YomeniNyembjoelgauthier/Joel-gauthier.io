import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. Scène, caméra, rendu et éclairage
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07111f);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 3.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 1.6;
controls.maxDistance = 7;

scene.add(new THREE.AmbientLight(0xffffff, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(5, 3, 5);
scene.add(sun);

const loader = new THREE.TextureLoader();

// 2. Terre 3D (texture terrestre)
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 64),
  new THREE.MeshStandardMaterial({
    map: loader.load('https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg'),
    roughness: 1
  })
);
scene.add(earth);

// Atmosphère légère
const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(1.015, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.08, side: THREE.BackSide })
);
scene.add(atmosphere);

// 3. Conversion latitude / longitude vers une position sur la sphère
function latLon(lat, lon, radius = 1.025) {
  const phi = THREE.MathUtils.degToRad(lat);
  const theta = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.cos(theta),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(theta)
  );
}

// 4. Pays et drapeaux
const paysListe = [
  { nom: 'France', lat: 46.2276, lon: 2.2137, code: 'fr' },
  { nom: 'Cameroun', lat: 7.3697, lon: 12.3547, code: 'cm' },
  { nom: 'Sénégal', lat: 14.4974, lon: -14.4524, code: 'sn' },
  { nom: 'Côte d’Ivoire', lat: 7.5400, lon: -5.5471, code: 'ci' },
  { nom: 'Maroc', lat: 31.7917, lon: -7.0926, code: 'ma' },
  { nom: 'États-Unis', lat: 37.0902, lon: -95.7129, code: 'us' },
  { nom: 'Allemagne', lat: 51.1657, lon: 10.4515, code: 'de' },
  { nom: 'Japon', lat: 36.2048, lon: 138.2529, code: 'jp' },
  { nom: 'Brésil', lat: -14.2350, lon: -51.9253, code: 'br' }
];

for (const pays of paysListe) {
  const flagTexture = loader.load(`https://flagcdn.com/w160/${pays.code}.png`);
  const flag = new THREE.Sprite(new THREE.SpriteMaterial({ map: flagTexture, transparent: true }));
  flag.scale.set(0.13, 0.085, 1);
  flag.position.copy(latLon(pays.lat, pays.lon, 1.045));
  scene.add(flag);
}

// 5. Marqueur de position actuelle : GPS si autorisé, sinon Valbonne par défaut
const marker = new THREE.Mesh(
  new THREE.SphereGeometry(0.025, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0xff3030 })
);
marker.position.copy(latLon(43.6414, 7.0080, 1.055));
scene.add(marker);

const info = document.getElementById('info');
info.textContent = 'Position initiale : Valbonne. Autorise la géolocalisation pour afficher ta position réelle.';

if ('geolocation' in navigator) {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      marker.position.copy(latLon(latitude, longitude, 1.055));
      info.textContent = `Ta position : ${latitude.toFixed(5)}, ${longitude.toFixed(5)} (précision ±${Math.round(accuracy)} m).`;
    },
    () => {
      info.textContent = 'Géolocalisation refusée ou indisponible : le marqueur reste placé à Valbonne.';
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

// 6. Animation et redimensionnement
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
