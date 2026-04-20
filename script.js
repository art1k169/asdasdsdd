let map, marker;
let selectedCoords = null;

// Инициализация карты Leaflet
function initMap() {
    map = L.map('map').setView([51.87, 33.48], 13); // Центр по умолчанию

    const baseLayers = {
        "OpenStreetMap": L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'),
        "Google Satellite": L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'),
        "Yandex": L.tileLayer('https://sat0{s}.maps.yandex.net/tiles?l=sat&x={x}&y={y}&z={z}&lang=ru_RU', {
            subdomains: '1234'
        })
    };

    baseLayers["OpenStreetMap"].addTo(map);
    L.control.layers(baseLayers).addTo(map);

    map.on('click', function(e) {
        if (marker) map.removeLayer(marker);
        marker = L.marker(e.latlng).addTo(map);
        selectedCoords = e.latlng;
    });
}

document.getElementById('start-btn').addEventListener('click', () => {
    if (!selectedCoords) return alert("Сначала выберите точку на карте!");
    document.getElementById('ui-overlay').style.display = 'none';
    document.getElementById('instructions').style.display = 'block';
    start3D(selectedCoords.lat, selectedCoords.lng);
});

// 3D Движок (Three.js)
function start3D(lat, lon) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.getElementById('game-container').appendChild(renderer.domElement);

    // Освещение
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 20, 10);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x404040));

    // Земля
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(1000, 1000),
        new THREE.MeshLambertMaterial({ color: 0x353535 })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Запрос данных зданий через Overpass API (OpenStreetMap)
    const range = 0.005; 
    const query = `[out:json];(way["building"](${lat-range},${lon-range},${lat+range},${lon+range}););out body;>;out skel qt;`;
    const url = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(query);

    fetch(url).then(res => res.json()).then(data => {
        parseOSMData(data, scene, lat, lon);
    });

    camera.position.set(0, 1.7, 0); // Рост человека

    // Простой контроллер движения
    let move = { f: 0, b: 0, l: 0, r: 0 };
    window.onkeydown = (e) => {
        if(e.code === 'KeyW') move.f = 1;
        if(e.code === 'KeyS') move.b = 1;
        if(e.code === 'KeyA') move.l = 1;
        if(e.code === 'KeyD') move.r = 1;
    };
    window.onkeyup = (e) => {
        if(e.code === 'KeyW') move.f = 0;
        if(e.code === 'KeyS') move.b = 0;
        if(e.code === 'KeyA') move.l = 0;
        if(e.code === 'KeyD') move.r = 0;
    };

    function animate() {
        requestAnimationFrame(animate);
        if(move.f) camera.translateZ(-0.2);
        if(move.b) camera.translateZ(0.2);
        if(move.l) camera.translateX(-0.2);
        if(move.r) camera.translateX(0.2);
        renderer.render(scene, camera);
    }
    animate();
}

function parseOSMData(data, scene, lat, lon) {
    // Здесь происходит магия перевода координат в метры и отрисовка кубов
    // Для GitHub версии: используем базовые меши для зданий
    data.elements.forEach(el => {
        if (el.type === "way" && el.nodes) {
            const height = (el.tags && el.tags['building:levels']) ? el.tags['building:levels'] * 3 : 10;
            const geometry = new THREE.BoxGeometry(5, height, 5);
            const material = new THREE.MeshLambertMaterial({ color: 0x808080 });
            const bld = new THREE.Mesh(geometry, material);
            
            // Очень грубая проекция для примера
            bld.position.set((Math.random()-0.5)*100, height/2, (Math.random()-0.5)*100);
            scene.add(bld);
        }
    });
}

initMap();
