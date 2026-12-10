
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. Scène + caméra + rendu + lumière
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.z = 3;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

new OrbitControls(camera, renderer.domElement);
scene.add(new THREE.AmbientLight(0xffffff, 3));

// 2. La Terre avec sa texture
const loader = new THREE.TextureLoader();

const terre = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 64),
    new THREE.MeshStandardMaterial({
        map: loader.load('https://threejs.org/examples/textures/planets/earth_lights_2048.png')
    })
);

scene.add(terre);

// 3. Conversion latitude / longitude
function latLon(lat, lon) {
    lat = lat * Math.PI / 180;
    lon = lon * Math.PI / 180;

    return new THREE.Vector3(
        Math.cos(lat) * Math.cos(lon),
        Math.sin(lat),
        -Math.cos(lat) * Math.sin(lon)
    );
}

// 4. Marqueur rouge en France (Valbonne)
const france = [43.6414, 7.0080];

const point = new THREE.Mesh(
    new THREE.SphereGeometry(0.025),
    new THREE.MeshBasicMaterial({ color: 'red' })
);

point.position.copy(
    latLon(france[0], france[1]).multiplyScalar(1.02)
);

scene.add(point);

// 5. Pays et drapeaux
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

paysListe.forEach(pays => {

    const drapeau = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: loader.load('https://flagcdn.com/w160/' + pays.code + '.png')
        })
    );

    drapeau.scale.set(0.12, 0.08, 1);

    drapeau.position.copy(
        latLon(pays.lat, pays.lon).multiplyScalar(1.05)
    );

    scene.add(drapeau);
});

// 6. Animation
renderer.setAnimationLoop(() => {
    renderer.render(scene, camera);
});

// 7. Adaptation à la taille de l'écran
window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});
