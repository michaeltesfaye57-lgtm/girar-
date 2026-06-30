// ─── Navbar: glassmorphism on scroll + active link tracking ───
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('section[id], header[id]');

window.addEventListener('scroll', () => {
    // Glassmorphism
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 60);

    // Active nav link
    let current = '';
    sections.forEach(sec => {
        if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
    });
    navLinks.forEach(link => {
        const s = link.dataset.section;
        link.classList.toggle('active', s === current || (s === 'hero' && current === ''));
    });
}, { passive: true });

// ─── Mobile menu ───
const mobileBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');
if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
        const open = mobileMenu.classList.toggle('hidden');
        mobileMenu.classList.toggle('flex', !open);
    });
    mobileMenu.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => {
            mobileMenu.classList.add('hidden');
            mobileMenu.classList.remove('flex');
        });
    });
}

// ─── Scroll Reveal ───
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('active');
        // Counters
        entry.target.querySelectorAll('.counter').forEach(counter => {
            const target = +counter.dataset.target;
            const dur = 1800;
            const step = target / (dur / 16);
            let cur = 0;
            const tick = () => {
                cur = Math.min(cur + step, target);
                counter.textContent = Math.ceil(cur);
                if (cur < target) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
        revealObserver.unobserve(entry.target);
    });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ─── Product Carousel ───
const slider = document.getElementById('product-slider');
if (slider) {
    document.getElementById('slider-next')?.addEventListener('click', () => slider.scrollBy({ left: 320, behavior: 'smooth' }));
    document.getElementById('slider-prev')?.addEventListener('click', () => slider.scrollBy({ left: -320, behavior: 'smooth' }));
}

// ─── Wishlist heart toggle ───
function toggleHeart(btn) {
    btn.classList.toggle('liked');
    const icon = btn.querySelector('i');
    if (btn.classList.contains('liked')) {
        icon.className = 'ph-fill ph-heart text-xl';
        btn.style.color = '#ef4444';
    } else {
        icon.className = 'ph ph-heart text-xl';
        btn.style.color = '';
    }
}

// ─── Testimonials carousel ───
let currentSlide = 0;
const track = document.getElementById('testimonial-track');
const dots = document.querySelectorAll('.dot');
if (track && dots.length > 0) {
    const totalSlides = dots.length;

    window.goToSlide = function(idx) {
        currentSlide = (idx + totalSlides) % totalSlides;
        track.style.transform = `translateX(-${currentSlide * 100}%)`;
        dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
    }

    document.getElementById('test-next')?.addEventListener('click', () => goToSlide(currentSlide + 1));
    document.getElementById('test-prev')?.addEventListener('click', () => goToSlide(currentSlide - 1));

    // Auto-advance
    let autoSlide = setInterval(() => goToSlide(currentSlide + 1), 5500);
    track.addEventListener('mouseenter', () => clearInterval(autoSlide));
    track.addEventListener('mouseleave', () => { autoSlide = setInterval(() => goToSlide(currentSlide + 1), 5500); });
}

// ─── Timeline scroll progress ───
window.addEventListener('scroll', () => {
    const processSection = document.getElementById('services');
    const progressBar = document.getElementById('timeline-progress');
    if (!processSection || !progressBar) return;

    const rect = processSection.getBoundingClientRect();
    const scrolled = Math.max(0, window.innerHeight - rect.top);
    const total = rect.height + window.innerHeight;
    let pct = Math.min(Math.max((scrolled / total - 0.2) * 1.5, 0), 1) * 100;
    progressBar.style.width = pct + '%';

    document.querySelectorAll('.timeline-node').forEach((node, i) => {
        node.classList.toggle('lit', pct >= (i / 3) * 100);
    });
}, { passive: true });

// ─── Form submission with validation ───
function handleSubmit(e) {
    e.preventDefault();
    let valid = true;

    [['fw-name', 'f-name'], ['fw-phone', 'f-phone'], ['fw-message', 'f-message']].forEach(([wrapId, inputId]) => {
        const wrap = document.getElementById(wrapId);
        const input = document.getElementById(inputId);
        if (!input?.value.trim()) {
            wrap?.classList.add('field-invalid');
            valid = false;
        } else {
            wrap?.classList.remove('field-invalid');
        }
    });

    if (!valid) return;

    const btn = document.getElementById('submit-btn');
    const txt = document.getElementById('submit-text');
    btn.disabled = true;
    btn.classList.add('opacity-75', 'cursor-not-allowed');
    txt.textContent = 'Sending…';

    setTimeout(() => {
        btn.disabled = false;
        btn.classList.remove('opacity-75', 'cursor-not-allowed');
        txt.textContent = 'Submit Request';
        document.getElementById('form-msg').classList.remove('hidden');
        document.getElementById('form-msg').classList.add('flex');
        e.target.reset();
        setTimeout(() => {
            document.getElementById('form-msg').classList.add('hidden');
            document.getElementById('form-msg').classList.remove('flex');
        }, 5000);
    }, 1200);
}

// Real-time clear validation on input
['f-name', 'f-phone', 'f-message'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', function () {
        const wrapId = 'fw-' + id.replace('f-', '');
        if (this.value.trim()) document.getElementById(wrapId)?.classList.remove('field-invalid');
    });
});

// ─── Hero 3D Background ───
function initHero3D() {
    if (typeof THREE === 'undefined') return;
    const container = document.getElementById('hero-canvas');
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const goldLight = new THREE.PointLight(0xc8a24f, 3);
    goldLight.position.set(4, 4, 4);
    scene.add(goldLight);
    const blueLight = new THREE.PointLight(0x1e3a8a, 2);
    blueLight.position.set(-4, -4, 2);
    scene.add(blueLight);

    const shapes = [];
    const geos = [
        new THREE.IcosahedronGeometry(1, 0),
        new THREE.TorusGeometry(0.8, 0.2, 16, 80),
        new THREE.OctahedronGeometry(0.8, 0)
    ];
    const wireMat = new THREE.MeshPhysicalMaterial({ color: 0xc8a24f, metalness: 0.8, roughness: 0.15, transparent: true, opacity: 0.6, wireframe: true });
    const solidMat = new THREE.MeshPhysicalMaterial({ color: 0x1E293B, metalness: 0.95, roughness: 0.05, clearcoat: 1.0 });

    for (let i = 0; i < 18; i++) {
        const geo = geos[Math.floor(Math.random() * geos.length)];
        const mat = Math.random() > 0.45 ? wireMat : solidMat;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10 - 5);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s = Math.random() * 0.55 + 0.15;
        mesh.scale.setScalar(s);
        mesh.userData = {
            rx: (Math.random() - 0.5) * 0.008,
            ry: (Math.random() - 0.5) * 0.009,
            startY: mesh.position.y,
            phase: Math.random() * Math.PI * 2
        };
        scene.add(mesh);
        shapes.push(mesh);
    }

    let mouseX = 0, mouseY = 0;
    document.addEventListener('mousemove', e => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 0.002;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 0.002;
    }, { passive: true });

    const clock = new THREE.Clock();
    function animate() {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        camera.position.x += (mouseX * 3 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 3 - camera.position.y) * 0.04;
        camera.lookAt(scene.position);
        shapes.forEach(s => {
            s.rotation.x += s.userData.rx;
            s.rotation.y += s.userData.ry;
            s.position.y = s.userData.startY + Math.sin(t * 0.45 + s.userData.phase) * 0.55;
        });
        renderer.render(scene, camera);
    }
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
    animate();
}

// ─── Globe 3D ───
function initGlobe3D() {
    if (typeof THREE === 'undefined') return;
    const container = document.getElementById('globe-canvas');
    if (!container) return;

    const scene = new THREE.Scene();
    const isMobile = window.innerWidth < 768;
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.z = isMobile ? 8 : 6;
    if (!isMobile) camera.position.x = 2;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Globe sphere
    const sphereGeo = new THREE.SphereGeometry(2, 64, 64);
    const sphereMat = new THREE.MeshPhongMaterial({ color: 0x1E293B, transparent: true, opacity: 0.7, shininess: 20 });
    globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

    // Wireframe overlay
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x334155, wireframe: true, transparent: true, opacity: 0.25 });
    globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(2.01, 32, 32), wireMat));

    // Dot particles
    const dotGeo = new THREE.BufferGeometry();
    const dotPositions = [];
    for (let i = 0; i < 8000; i++) {
        const phi = Math.acos(-1 + (2 * i) / 8000);
        const theta = Math.sqrt(8000 * Math.PI) * phi;
        dotPositions.push(2 * Math.sin(phi) * Math.cos(theta), 2 * Math.cos(phi), 2 * Math.sin(phi) * Math.sin(theta));
    }
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const ctx = c.getContext('2d');
    const grd = ctx.createRadialGradient(8,8,0,8,8,8);
    grd.addColorStop(0,'rgba(255,255,255,1)'); grd.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle = grd; ctx.fillRect(0,0,16,16);
    globeGroup.add(new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: 0x475569, size: 0.05, map: new THREE.CanvasTexture(c), transparent: true, alphaTest: 0.1 })));

    // Markers & arcs
    function latLonToVec(lat, lon, r) {
        const phi = (90 - lat) * (Math.PI / 180), theta = (lon + 180) * (Math.PI / 180);
        return new THREE.Vector3(-(r * Math.sin(phi) * Math.cos(theta)), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
    }

    const locs = [
        { lat: 9.03, lon: 38.74, color: 0x0F9D58, size: 0.15, name: 'Addis Ababa' },
        { lat: 25.20, lon: 55.27, color: 0xC8A24F, size: 0.1, name: 'Dubai' },
        { lat: 41.00, lon: 28.97, color: 0xC8A24F, size: 0.1, name: 'Istanbul' },
        { lat: 52.52, lon: 13.40, color: 0xC8A24F, size: 0.1, name: 'Berlin' }
    ];
    const markerGeo = new THREE.SphereGeometry(1, 16, 16);
    locs.forEach(loc => {
        const mat = new THREE.MeshBasicMaterial({ color: loc.color });
        const m = new THREE.Mesh(markerGeo, mat);
        const pos = latLonToVec(loc.lat, loc.lon, 2.05);
        m.position.copy(pos); m.scale.setScalar(loc.size);
        const ring = new THREE.Mesh(new THREE.RingGeometry(loc.size * 1.5, loc.size * 2, 32), new THREE.MeshBasicMaterial({ color: loc.color, side: THREE.DoubleSide, transparent: true, opacity: 0.5 }));
        ring.position.copy(pos); ring.lookAt(new THREE.Vector3(0, 0, 0));
        globeGroup.add(m, ring);
        if (loc.name !== 'Addis Ababa') {
            const dest = latLonToVec(9.03, 38.74, 2.05);
            const mid = pos.clone().add(dest).multiplyScalar(0.5).normalize().multiplyScalar(2.6);
            const curve = new THREE.QuadraticBezierCurve3(pos, mid, dest);
            const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
            const line = new THREE.Line(lineGeo, new THREE.LineDashedMaterial({ color: 0xC8A24F, linewidth: 1, dashSize: 0.1, gapSize: 0.05, transparent: true, opacity: 0.65 }));
            line.computeLineDistances();
            globeGroup.add(line);
        }
    });

    globeGroup.rotation.x = 0.5; globeGroup.rotation.y = 0.5;

    let isDragging = false, prev = { x: 0, y: 0 };
    let target = { x: globeGroup.rotation.x, y: globeGroup.rotation.y };

    container.addEventListener('mousedown', e => { isDragging = true; prev = { x: e.offsetX, y: e.offsetY }; });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', e => {
        if (isDragging) {
            target.y += (e.offsetX - prev.x) * 0.01;
            target.x += (e.offsetY - prev.y) * 0.01;
        }
        prev = { x: e.offsetX, y: e.offsetY };
    });
    container.addEventListener('touchstart', e => { isDragging = true; prev = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
    window.addEventListener('touchend', () => { isDragging = false; });
    container.addEventListener('touchmove', e => {
        if (isDragging) {
            target.y += (e.touches[0].clientX - prev.x) * 0.01;
            target.x += (e.touches[0].clientY - prev.y) * 0.01;
            prev = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
    }, { passive: true });

    function animate() {
        requestAnimationFrame(animate);
        if (!isDragging) target.y += 0.0008;
        target.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, target.x));
        globeGroup.rotation.y += (target.y - globeGroup.rotation.y) * 0.05;
        globeGroup.rotation.x += (target.x - globeGroup.rotation.x) * 0.05;
        renderer.render(scene, camera);
    }
    window.addEventListener('resize', () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
    animate();
}

window.addEventListener('load', () => {
    initHero3D();
    initGlobe3D();
});
