import * as THREE from 'three';

const info = document.getElementById('info');
const aiInfo = document.getElementById('aiInfo');
const video = document.getElementById('video');
const boutonStart = document.getElementById('start');

// 1. Scène 3D transparente superposée à la vidéo
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(0, 1.5, 0);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 1.5));
const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(10, 20, 10);
scene.add(light);

// 2. Repères cardinaux
const reperes = [
  { nom: 'NORD', pos: [0, 1.5, -10], couleur: 0xff3333 },
  { nom: 'EST', pos: [10, 1.5, 0], couleur: 0x22cc66 },
  { nom: 'SUD', pos: [0, 1.5, 10], couleur: 0x3388ff },
  { nom: 'OUEST', pos: [-10, 1.5, 0], couleur: 0xffdd33 }
];

function creerEtiquette(texte) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,.72)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
  sprite.scale.set(4, 1, 1);
  sprite.userData.canvas = canvas;
  return sprite;
}

function majEtiquette(sprite, texte) {
  const canvas = sprite.userData.canvas;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(0,0,0,.72)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, canvas.width / 2, canvas.height / 2);
  sprite.material.map.needsUpdate = true;
}

for (const r of reperes) {
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: r.couleur })
  );
  cube.position.set(...r.pos);
  scene.add(cube);
  const label = creerEtiquette(r.nom);
  label.position.set(r.pos[0], r.pos[1] + 0.8, r.pos[2]);
  scene.add(label);
}

// 3. Outils de calcul GPS
function distanceMetres(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function versLocal(maLat, maLon, lat, lon) {
  const est = (lon - maLon) * 111320 * Math.cos(maLat * Math.PI / 180);
  const nord = (lat - maLat) * 110540;
  return new THREE.Vector3(est, 0, -nord);
}

function formaterDistance(d) {
  return d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1)} km`;
}

// 4. Lieux géolocalisés
const lieux = [
  { nom: 'Place Masséna', lat: 43.6975, lon: 7.2707, couleur: 0xff9900 },
  { nom: 'Colline du Château', lat: 43.6953, lon: 7.2806, couleur: 0xaa66ff },
  { nom: 'Aéroport de Nice', lat: 43.6584, lon: 7.2159, couleur: 0x22dddd },
  { nom: 'Allianz Riviera', lat: 43.7053, lon: 7.1926, couleur: 0x99ee33 }
];
const DISTANCE_AFFICHAGE = 30;

for (const lieu of lieux) {
  lieu.objet = new THREE.Mesh(
    new THREE.ConeGeometry(1, 2.5, 16),
    new THREE.MeshStandardMaterial({ color: lieu.couleur })
  );
  lieu.objet.rotation.x = Math.PI;
  lieu.objet.visible = false;
  scene.add(lieu.objet);

  lieu.etiquette = creerEtiquette(lieu.nom);
  lieu.etiquette.visible = false;
  scene.add(lieu.etiquette);
}

let maPosition = null;
let objetTest = null;

function creerObjetTest(lat, lon) {
  objetTest = {
    lat: lat + 10 / 110540,
    lon: lon + 10 / (111320 * Math.cos(lat * Math.PI / 180)),
    mesh: new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.6, 0.2, 100, 16),
      new THREE.MeshStandardMaterial({ color: 0xff69b4 })
    ),
    etiquette: creerEtiquette('Objet test')
  };
  scene.add(objetTest.mesh, objetTest.etiquette);
}

function majObjetTest() {
  if (!objetTest || !maPosition) return;
  const p = versLocal(maPosition.lat, maPosition.lon, objetTest.lat, objetTest.lon);
  objetTest.mesh.position.set(p.x, 1.5, p.z);
  objetTest.etiquette.position.set(p.x, 2.8, p.z);
  const d = distanceMetres(maPosition.lat, maPosition.lon, objetTest.lat, objetTest.lon);
  majEtiquette(objetTest.etiquette, `Objet test · ${formaterDistance(d)}`);
}

function surPosition(pos) {
  const lat = pos.coords.latitude;
  const lon = pos.coords.longitude;
  maPosition = { lat, lon, precision: pos.coords.accuracy };

  for (const lieu of lieux) {
    const d = distanceMetres(lat, lon, lieu.lat, lieu.lon);
    const direction = versLocal(lat, lon, lieu.lat, lieu.lon).normalize();
    const p = direction.multiplyScalar(Math.min(d, DISTANCE_AFFICHAGE));
    lieu.objet.position.set(p.x, 3, p.z);
    lieu.etiquette.position.set(p.x, 5, p.z);
    majEtiquette(lieu.etiquette, `${lieu.nom} · ${formaterDistance(d)}`);
    lieu.objet.visible = true;
    lieu.etiquette.visible = true;
  }

  if (!objetTest) creerObjetTest(lat, lon);
  majObjetTest();
}

// 5. Orientation du téléphone
let capCible = 0;
let capLisse = 0;
let inclinaison = 0;
const LISSAGE = 0.1;

function surOrientation(event) {
  const angleEcran = (screen.orientation && screen.orientation.angle) || 0;
  if (event.webkitCompassHeading !== undefined) {
    capCible = event.webkitCompassHeading + angleEcran;
  } else if (event.alpha !== null) {
    capCible = 360 - (event.alpha - angleEcran);
  }
  if (event.beta !== null && angleEcran === 0) {
    inclinaison = THREE.MathUtils.clamp(event.beta - 90, -80, 80);
  }
}

// 6. Reconnaissance IA avec ml5.js / MobileNet
let classifier = null;
let iaEnCours = false;
let dernierePrediction = '';

function lancerReconnaissanceIA() {
  if (typeof ml5 === 'undefined') {
    aiInfo.textContent = 'IA indisponible : vérifie la connexion Internet et le chargement de ml5.js.';
    return;
  }

  aiInfo.textContent = 'IA : chargement du modèle MobileNet...';
  try {
    classifier = ml5.imageClassifier('MobileNet', video, () => {
      aiInfo.textContent = 'IA prête : analyse de ce que voit la caméra...';
      analyserImage();
    });
  } catch (error) {
    aiInfo.textContent = `Erreur de chargement IA : ${error.message}`;
  }
}

function analyserImage() {
  if (!classifier || iaEnCours || video.readyState < 2) return;
  iaEnCours = true;

  classifier.classify((error, results) => {
    iaEnCours = false;
    if (error) {
      aiInfo.textContent = `Erreur IA : ${error.message || error}`;
      return;
    }
    if (results && results.length) {
      const top = results.slice(0, 3);
      dernierePrediction = top.map(r =>
        `${r.label} (${(r.confidence * 100).toFixed(1)} %)`
      ).join(' · ');
      aiInfo.textContent = `Reconnaissance IA : ${dernierePrediction}`;
    }
    // Une nouvelle analyse est lancée après la précédente.
    if (classifier) window.setTimeout(analyserImage, 1200);
  });
}

// 7. Démarrage caméra, GPS, boussole et IA
boutonStart.addEventListener('click', async () => {
  boutonStart.disabled = true;
  boutonStart.textContent = 'Démarrage...';

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false
    });
    video.srcObject = stream;
    await video.play();
  } catch (error) {
    info.textContent = `Caméra inaccessible : ${error.message}. Utilise HTTPS ou localhost et autorise la caméra.`;
    boutonStart.disabled = false;
    boutonStart.textContent = 'Réessayer';
    return;
  }

  boutonStart.style.display = 'none';
  info.textContent = 'Caméra active. Autorisation GPS et orientation en cours...';

  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission === 'granted') {
        window.addEventListener('deviceorientation', surOrientation, true);
      } else {
        info.textContent = 'Caméra active, mais permission de la boussole refusée.';
      }
    } catch {
      info.textContent = 'Permission de la boussole non accordée.';
    }
  } else if ('ondeviceorientationabsolute' in window) {
    window.addEventListener('deviceorientationabsolute', surOrientation, true);
  } else {
    window.addEventListener('deviceorientation', surOrientation, true);
  }

  if ('geolocation' in navigator) {
    navigator.geolocation.watchPosition(
      surPosition,
      err => { info.textContent = `Erreur GPS : ${err.message}`; },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
    );
  } else {
    info.textContent = 'La géolocalisation n’est pas prise en charge par ce navigateur.';
  }

  lancerReconnaissanceIA();
});

// 8. Boucle d'animation
renderer.setAnimationLoop(() => {
  let delta = capCible - capLisse;
  if (Math.abs(delta) > 180) delta -= Math.sign(delta) * 360;
  capLisse = (capLisse + delta * LISSAGE + 360) % 360;

  camera.rotation.y = THREE.MathUtils.degToRad(-capLisse);
  camera.rotation.x = THREE.MathUtils.degToRad(inclinaison);

  for (const lieu of lieux) lieu.objet.rotation.y += 0.01;
  if (objetTest) objetTest.mesh.rotation.y += 0.02;

  if (maPosition) {
    info.textContent =
      `Position : ${maPosition.lat.toFixed(5)}, ${maPosition.lon.toFixed(5)} (±${Math.round(maPosition.precision)} m)\n` +
      `Cap : ${capLisse.toFixed(0)}°`;
  }

  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
