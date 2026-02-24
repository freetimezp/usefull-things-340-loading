const container = document.getElementById("loader3d");
const percentEl = document.querySelector(".percent3d");

// ==================
// SCENE SETUP
// ==================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 4;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// ==================
// LIGHTS
// ==================
const light = new THREE.PointLight(0x00ffff, 2, 10);
light.position.set(2, 2, 2);
scene.add(light);

const ambient = new THREE.AmbientLight(0x404040);
scene.add(ambient);

// ==================
// ENERGY CORE
// ==================
const geometry = new THREE.IcosahedronGeometry(1, 1);
const material = new THREE.MeshStandardMaterial({
    color: 0x00ffff,
    emissive: 0x00ffff,
    emissiveIntensity: 1.5,
    metalness: 0.2,
    roughness: 0.3,
    wireframe: true,
});

const core = new THREE.Mesh(geometry, material);
scene.add(core);

// ==================
// PARTICLE FIELD
// ==================
const starCount = 1500;
const starGeo = new THREE.BufferGeometry();
const starVertices = [];

for (let i = 0; i < starCount; i++) {
    starVertices.push((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30);
}

starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starVertices, 3));

const starMat = new THREE.PointsMaterial({
    color: 0x00ffff,
    size: 0.03,
    transparent: true,
    opacity: 0.8,
});

const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// ==================
// MOUSE PARALLAX
// ==================
let mouseX = 0;
let mouseY = 0;

window.addEventListener("mousemove", (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

// ==================
// LOADING COUNTER
// ==================
const content = document.querySelector(".content");

// create flash element
const flash = document.createElement("div");
flash.className = "loader-flash";
document.body.appendChild(flash);

let progress = 0;

const loadingInterval = setInterval(() => {
    progress += Math.random() * 5;

    if (progress >= 100) {
        progress = 100;
        clearInterval(loadingInterval);

        // ===== CINEMATIC FINISH =====
        finishLoader();
    }

    percentEl.textContent = Math.floor(progress) + "%";
}, 60);

const logoAnchor = document.querySelector(".logo-anchor");

// =============================
// PREMIUM FINISH SEQUENCE
// =============================
function finishLoader() {
    // gentle pulse before docking
    let pulse = 0;

    const pulseAnim = setInterval(() => {
        pulse += 0.02;
        core.scale.setScalar(1 + Math.sin(pulse) * 0.15);

        if (pulse > Math.PI) {
            clearInterval(pulseAnim);
            dockToLogo();
        }
    }, 16);
}

// =============================
// SHRINK + MOVE TO LOGO
// =============================

function dockToLogo() {
    const rect = logoAnchor.getBoundingClientRect();

    // convert DOM position to normalized device coords
    const x = ((rect.left + rect.width / 2) / window.innerWidth) * 2 - 1;
    const y = -((rect.top + rect.height / 2) / window.innerHeight) * 2 + 1;

    // project to world space
    const vector = new THREE.Vector3(x, y, 0.5);
    vector.unproject(camera);

    const dir = vector.sub(camera.position).normalize();
    const distance = (0 - camera.position.z) / dir.z;
    const targetPos = camera.position.clone().add(dir.multiplyScalar(distance));

    const start = {
        x: core.position.x,
        y: core.position.y,
        z: core.position.z,
        scale: core.scale.x,
    };

    const duration = 900;
    const startTime = performance.now();

    function animateDock(now) {
        const t = Math.min((now - startTime) / duration, 1);
        const ease = 1 - Math.pow(1 - t, 3);

        // 🔥 move core to logo position
        core.position.x = start.x + (targetPos.x - start.x) * ease;
        core.position.y = start.y + (targetPos.y - start.y) * ease;

        // shrink
        const s = start.scale * (1 - ease * 0.85);
        core.scale.setScalar(s);

        // cinematic zoom
        camera.position.z = 4 - ease * 1.2;

        // fade particles
        starMat.opacity = 0.8 * (1 - ease);

        if (t < 1) {
            requestAnimationFrame(animateDock);
        } else {
            finalizeLogo();
        }
    }

    requestAnimationFrame(animateDock);
}

// =============================
// FINALIZE INTO CONTENT
// =============================
function finalizeLogo() {
    // stop render heavy stuff
    container.classList.add("hide-loader");
    percentEl.classList.add("hide-loader");

    // show logo placeholder
    logoAnchor.classList.add("show");

    // reveal content nicely
    setTimeout(() => {
        content.classList.add("show");
        document.body.style.overflow = "auto";
    }, 400);
}

// ==================
// ANIMATION LOOP
// ==================
function animate() {
    requestAnimationFrame(animate);

    core.rotation.x += 0.01;
    core.rotation.y += 0.015;

    stars.rotation.y += 0.0008;

    camera.position.x += (mouseX - camera.position.x) * 0.05;
    camera.position.y += (-mouseY - camera.position.y) * 0.05;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
}
animate();

// ==================
// RESIZE
// ==================
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
