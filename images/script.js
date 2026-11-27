/**
 * Caleb Smith Design - Advanced Interactive Core
 * * Features:
 * 1. Interactive Galaxy Particle System
 * 2. Three.js Orb & Topography
 * 3. GSAP Scroll Animations (Native Scroll)
 * 4. Interactive Liquid Glass Background (Lavalamp effect)
 * * Author: Caleb Smith Design
 */

// --- UTILITIES ---
const MathUtils = {
    lerp: (a, b, n) => (1 - n) * a + n * b,
    clamp: (num, min, max) => Math.min(Math.max(num, min), max),
    map: (x, a, b, c, d) => (x - a) * (d - c) / (b - a) + c,
    distance: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
};

// --- GLOBAL STATE ---
const State = {
    width: window.innerWidth,
    height: window.innerHeight,
    mouseX: 0,
    mouseY: 0,
    time: 0
};

// --- CORE APPLICATION CLASS ---
class App {
    constructor() {
        this.init();
    }

    init() {
        console.log("%c CALEB SMITH DESIGN %c INITIALIZED ", "background: #00f5d4; color: #000; font-weight: bold; padding: 4px;", "background: #000; color: #fff; padding: 4px;");
        
        this.bindEvents();
        this.updateFooterYear();
        this.handleFormSubmission();
        
        // Initialize Modules
        this.galaxy = new GalaxyBackground();
        this.orb = new OrbSystem(); 
        this.topography = new TopographySystem();
        this.aboutParticles = new LiquidBackgroundSystem(); 
        this.animations = new AnimationController();
        
        // Start Render Loop
        this.render();
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            State.width = window.innerWidth;
            State.height = window.innerHeight;
            
            // Notify modules of resize
            this.galaxy.resize();
            this.orb.resize();
            this.topography.resize();
            this.aboutParticles.resize();
        });

        window.addEventListener('mousemove', (e) => {
            State.mouseX = e.clientX;
            State.mouseY = e.clientY;
        });
    }

    updateFooterYear() {
        const yearSpan = document.getElementById('current-year');
        if (yearSpan) yearSpan.textContent = new Date().getFullYear();
    }

    handleFormSubmission() {
        const form = document.getElementById('contact-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const btn = form.querySelector('button');
            const originalText = btn.innerText;
            
            // Visual feedback
            btn.innerText = "SENDING...";

            fetch("/", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams(formData).toString()
            })
            .then(() => {
                form.innerHTML = `
                    <div class="bg-teal-accent/10 border border-teal-accent p-8 md:p-10 text-teal-accent rounded-sm reveal active">
                        <h3 class="text-xl md:text-2xl font-bold mb-2 uppercase">MESSAGE RECEIVED</h3>
                        <p class="font-medium text-sm md:text-base">The void has accepted your offering. Expect a signal soon.</p>
                    </div>
                `;
            })
            .catch(error => {
                console.error("Form error:", error);
                btn.innerText = originalText;
                alert("The void rejected the transmission. Please try again.");
            });
        });
    }

    render() {
        State.time += 0.01;
        
        // Update Modules
        this.galaxy.update();
        this.orb.update(State.time);
        this.topography.update(State.time);
        this.aboutParticles.update(State.time);
        
        requestAnimationFrame(this.render.bind(this));
    }
}

// --- MODULE: 3D ORB SYSTEM (Three.js) ---
class OrbSystem {
    constructor() {
        this.container = document.getElementById('orb-canvas-container');
        if (!this.container || typeof THREE === 'undefined') return;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
        this.camera.position.z = 2.5;

        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        this.createOrb();
    }

    createOrb() {
        const geometry = new THREE.IcosahedronGeometry(1.3, 4); // Slightly Bigger
        const count = geometry.attributes.position.count;
        
        this.material = new THREE.PointsMaterial({
            color: 0x00f5d4,
            size: 0.03,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        this.orb = new THREE.Points(geometry, this.material);
        this.scene.add(this.orb);
        
        this.originalPositions = geometry.attributes.position.array.slice();
    }

    resize() {
        if (!this.camera || !this.renderer) return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.renderer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    update(time) {
        if (!this.orb) return;

        this.orb.rotation.y += 0.002;
        this.orb.rotation.z += 0.001;

        const positions = this.orb.geometry.attributes.position.array;
        
        for (let i = 0; i < positions.length; i += 3) {
            const x = this.originalPositions[i];
            const y = this.originalPositions[i + 1];
            const z = this.originalPositions[i + 2];

            const noise = Math.sin(time * 2 + x * 2 + y * 3) * 0.05;
            const scale = 1 + noise;

            positions[i] = x * scale;
            positions[i+1] = y * scale;
            positions[i+2] = z * scale;
        }
        
        this.orb.geometry.attributes.position.needsUpdate = true;

        const targetX = (State.mouseX / State.width - 0.5) * 0.5;
        const targetY = (State.mouseY / State.height - 0.5) * 0.5;
        
        this.orb.rotation.x += (targetY - this.orb.rotation.x) * 0.05;
        this.orb.rotation.y += (targetX - this.orb.rotation.y) * 0.05;

        this.renderer.render(this.scene, this.camera);
    }
}

// --- MODULE: GALAXY BACKGROUND (With Shooting Stars) ---
class GalaxyBackground {
    constructor() {
        this.canvas = document.getElementById('galaxy-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.stars = [];
        this.shootingStars = [];
        this.shootingStarInterval = 0;
        this.config = { count: 250, colors: ['#ffffff', '#00f5d4', '#6464ff'] };
        this.resize();
    }

    resize() {
        this.width = this.canvas.width = window.innerWidth;
        this.height = this.canvas.height = window.innerHeight;
        this.createStars();
    }

    createStars() {
        this.stars = [];
        for (let i = 0; i < this.config.count; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                z: Math.random() * 2 + 0.5,
                size: Math.random() * 1.5,
                vx: (Math.random() - 0.5) * 0.2,
                vy: (Math.random() - 0.5) * 0.2,
                color: this.config.colors[Math.floor(Math.random() * this.config.colors.length)],
                opacity: Math.random(),
                twinkleSpeed: Math.random() * 0.02 + 0.005,
                twinkleDir: 1
            });
        }
    }

    spawnShootingStar() {
        const startX = Math.random() * this.width;
        const startY = Math.random() * this.height * 0.5; // Top half
        this.shootingStars.push({
            x: startX,
            y: startY,
            len: Math.random() * 80 + 20,
            speed: Math.random() * 10 + 10,
            angle: Math.PI / 4 + (Math.random() * 0.2 - 0.1), // roughly 45 degrees
            opacity: 1
        });
    }

    update() {
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        // Regular Stars
        const interactRadius = 150;
        this.stars.forEach(star => {
            star.y -= star.z * 0.2;
            star.x += star.vx;
            
            const dx = State.mouseX - star.x;
            const dy = State.mouseY - star.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < interactRadius) {
                const force = (interactRadius - dist) / interactRadius;
                const angle = Math.atan2(dy, dx);
                star.x -= Math.cos(angle) * force * 2;
                star.y -= Math.sin(angle) * force * 2;
            }

            star.opacity += star.twinkleSpeed * star.twinkleDir;
            if (star.opacity > 1 || star.opacity < 0.2) star.twinkleDir *= -1;

            if (star.y < 0) star.y = this.height;
            if (star.x < 0) star.x = this.width;
            if (star.x > this.width) star.x = 0;

            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fillStyle = star.color;
            this.ctx.globalAlpha = star.opacity * 0.8;
            this.ctx.fill();
        });

        // Shooting Stars
        this.shootingStarInterval++;
        if (this.shootingStarInterval > 150 && Math.random() > 0.95) { 
             this.spawnShootingStar();
             this.shootingStarInterval = 0;
        }

        this.ctx.globalAlpha = 1;
        for (let i = this.shootingStars.length - 1; i >= 0; i--) {
            const s = this.shootingStars[i];
            
            const endX = s.x - Math.cos(s.angle) * s.len;
            const endY = s.y - Math.sin(s.angle) * s.len;

            const gradient = this.ctx.createLinearGradient(s.x, s.y, endX, endY);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${s.opacity})`);
            gradient.addColorStop(1, `rgba(0, 245, 212, 0)`);

            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(s.x, s.y);
            this.ctx.lineTo(endX, endY);
            this.ctx.stroke();

            s.x += Math.cos(s.angle) * s.speed;
            s.y += Math.sin(s.angle) * s.speed;
            s.opacity -= 0.02;

            if (s.opacity <= 0 || s.x > this.width || s.y > this.height) {
                this.shootingStars.splice(i, 1);
            }
        }
    }
}

// --- MODULE: TOPOGRAPHY SYSTEM ---
class TopographySystem {
    constructor() {
        this.container = document.getElementById('topography-container');
        if (!this.container || typeof THREE === 'undefined') return;
        
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0xffffff, 10, 100);
        
        this.camera = new THREE.PerspectiveCamera(75, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
        this.camera.position.set(0, 15, 30);
        this.camera.rotation.x = -0.5;
        
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);
        
        this.createGeometry();
    }

    createGeometry() {
        this.geometry = new THREE.PlaneGeometry(100, 100, 50, 50);
        this.originalPositions = this.geometry.attributes.position.array.slice();
        
        this.material = new THREE.MeshBasicMaterial({
            color: 0x888888,
            wireframe: true,
            transparent: true,
            opacity: 0.3 
        });
        
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.rotation.x = -Math.PI / 2;
        this.scene.add(this.mesh);
    }

    resize() {
        if (!this.camera || !this.renderer) return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.renderer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    update(time) {
        if (!this.mesh) return;
        const t = time * 0.3;
        const positions = this.geometry.attributes.position.array;
        
        for (let i = 0; i < positions.length; i += 3) {
            const x = this.originalPositions[i];
            const y = this.originalPositions[i + 1];
            const z = Math.sin(x * 0.1 + t) * 4 + Math.cos(y * 0.1 + t) * 4 + Math.sin((x + y) * 0.05 + t) * 2;
            positions[i + 2] = z;
        }
        
        this.geometry.attributes.position.needsUpdate = true;
        this.mesh.rotation.z += 0.0002;
        this.renderer.render(this.scene, this.camera);
    }
}

// --- MODULE: LIQUID BACKGROUND SYSTEM (Lavalamp/Glass) ---
class LiquidBackgroundSystem {
    constructor() {
        this.container = document.getElementById('about-particles-container');
        if (!this.container) return;
        
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.container.innerHTML = '';
        this.container.appendChild(this.canvas);
        
        this.blobs = [];
        this.resize();
        this.createBlobs();
    }

    resize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    createBlobs() {
        this.blobs = [];
        // Create 3 massive blobs
        const colors = [
            { hex: '#00f5d4', rgb: '0, 245, 212' }, // Teal
            { hex: '#6464ff', rgb: '100, 100, 255' }, // Blue
            { hex: '#ffffff', rgb: '255, 255, 255' }  // White hint
        ];

        for(let i = 0; i < 3; i++) {
            this.blobs.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                radius: Math.min(this.width, this.height) * 0.6, // Massive
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                color: colors[i % colors.length],
                angle: Math.random() * Math.PI * 2
            });
        }
    }

    update(time) {
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        // Update positions
        this.blobs.forEach(blob => {
            // Natural wave movement
            blob.x += Math.sin(time * 0.5 + blob.angle) * 0.5 + blob.vx;
            blob.y += Math.cos(time * 0.5 + blob.angle) * 0.5 + blob.vy;

            // Soft boundaries (bounce gently)
            if (blob.x < -blob.radius/2 || blob.x > this.width + blob.radius/2) blob.vx *= -1;
            if (blob.y < -blob.radius/2 || blob.y > this.height + blob.radius/2) blob.vy *= -1;

            // Mouse interaction (push away)
            const rect = this.canvas.getBoundingClientRect();
            const mx = State.mouseX - rect.left;
            const my = State.mouseY - rect.top;
            
            const dx = mx - blob.x;
            const dy = my - blob.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // Large interaction radius for giant blobs
            if (dist < blob.radius) {
                const force = (blob.radius - dist) / blob.radius;
                blob.vx -= (dx / dist) * force * 0.05;
                blob.vy -= (dy / dist) * force * 0.05;
            }
            
            // Damping
            blob.vx *= 0.99;
            blob.vy *= 0.99;

            this.drawBlob(blob);
        });
    }

    drawBlob(blob) {
        // Create large radial gradient
        const g = this.ctx.createRadialGradient(
            blob.x, blob.y, 0,
            blob.x, blob.y, blob.radius
        );

        // Glassy/Liquid effect stops
        // Center: More opaque
        g.addColorStop(0, `rgba(${blob.color.rgb}, 0.15)`);
        // Mid: Fades out
        g.addColorStop(0.5, `rgba(${blob.color.rgb}, 0.05)`);
        // Edge: Transparent
        g.addColorStop(1, `rgba(${blob.color.rgb}, 0)`);

        this.ctx.fillStyle = g;
        this.ctx.beginPath();
        this.ctx.arc(blob.x, blob.y, blob.radius, 0, Math.PI * 2);
        this.ctx.fill();
    }
}

// --- MODULE: ANIMATION CONTROLLER (GSAP) ---
class AnimationController {
    constructor() {
        if(typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
        
        gsap.registerPlugin(ScrollTrigger);
        this.initReveal();
        this.initDexter();
    }

    initReveal() {
        const reveals = document.querySelectorAll('.reveal');
        reveals.forEach(el => {
            // Animate FROM hidden state
            // "play none none none" ensures it plays once and stays visible
            gsap.fromTo(el, 
                { y: 50, opacity: 0, visibility: "hidden" },
                {
                    y: 0,
                    opacity: 1,
                    visibility: "visible",
                    duration: 1.2,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: el,
                        start: "top 85%",
                        toggleActions: "play none none none",
                    }
                }
            );
        });
        
        ScrollTrigger.refresh();
    }

    initDexter() {
        const dexter = document.getElementById('dexter-image-desktop');
        if (!dexter) return;

        dexter.addEventListener('mouseenter', () => {
            gsap.to(dexter, {
                scale: 1.1,
                rotation: 3,
                duration: 1.5,
                ease: "elastic.out(1, 0.3)"
            });
        });

        dexter.addEventListener('mouseleave', () => {
            gsap.to(dexter, {
                scale: 1,
                rotation: 0,
                duration: 0.5,
                ease: "power2.out"
            });
        });
    }
}

// Instantiate the App safely on load
window.addEventListener('load', () => {
    new App();
});