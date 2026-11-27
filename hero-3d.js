/**
 * Caleb Smith Design — Desktop-Only Three.js 3D Layered Parallax Tilt Showcase
 * Automatically disabled on mobile (<= 900px) so mobile displays large static WebPs.
 */

import * as THREE from 'three';

class HeroParallaxMockupScene {
    constructor(container) {
        this.container = container;
        this.heroSection = container.closest('[data-block="csd-hero"]') || document.body;
        this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.desktopQuery = window.matchMedia('(min-width: 901px)');

        this.mouse = { x: 0, y: 0 };
        this.targetMouse = { x: 0, y: 0 };
        this.clock = new THREE.Clock();
        this.isVisible = true;
        this.isInitialized = false;
        this.rafId = null;

        if (this.desktopQuery.matches) {
            this.init();
        }

        // Initialize if user resizes from mobile up to desktop
        this.desktopQuery.addEventListener('change', (event) => {
            if (event.matches && !this.isInitialized) {
                this.init();
            } else if (!event.matches) {
                this.targetMouse.x = 0;
                this.targetMouse.y = 0;
            }
        });
    }

    init() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        this.initScene();
        this.buildLayers();
        this.bindEvents();
        this.startRenderLoop();
    }

    initScene() {
        const width = this.container.clientWidth || 540;
        const height = this.container.clientHeight || 440;

        this.scene = new THREE.Scene();

        this.camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
        this.camera.position.set(0, 0, 8.4);

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(width, height);
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        this.container.appendChild(this.renderer.domElement);

        this.stageGroup = new THREE.Group();
        this.scene.add(this.stageGroup);
    }

    createSoftOvalShadowTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;

        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.translate(256, 128);
        ctx.scale(1, 0.45);

        const gradient = ctx.createRadialGradient(0, 0, 18, 0, 0, 240);
        gradient.addColorStop(0, 'rgba(31, 25, 22, 0.28)');
        gradient.addColorStop(0.45, 'rgba(31, 25, 22, 0.12)');
        gradient.addColorStop(0.8, 'rgba(31, 25, 22, 0.03)');
        gradient.addColorStop(1, 'rgba(31, 25, 22, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, 240, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    async buildLayers() {
        const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
        const loader = new THREE.TextureLoader();

        const configureTexture = (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = maxAnisotropy;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = true;
            return tex;
        };

        // Layer 1: Subtle Shadow Plane (z = -0.3)
        const shadowTexture = this.createSoftOvalShadowTexture();
        const shadowGeo = new THREE.PlaneGeometry(4.7, 2.35);
        const shadowMat = new THREE.MeshBasicMaterial({
            map: shadowTexture,
            transparent: true,
            depthWrite: false
        });
        this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
        this.shadowMesh.position.set(0.08, -1.24, -0.3);
        this.shadowMesh.renderOrder = 1;
        this.stageGroup.add(this.shadowMesh);

        // Load Laptop & Mobile WebP Assets
        const [laptopTex, mobileTex] = await Promise.all([
            loader.loadAsync('images/laptop.webp').then(configureTexture).catch(() => null),
            loader.loadAsync('images/mobile.webp').then(configureTexture).catch(() => null)
        ]);

        // Layer 2: Laptop Plane (z = 0)
        if (laptopTex && laptopTex.image) {
            const laptopAspect = laptopTex.image.naturalHeight / laptopTex.image.naturalWidth;
            const laptopWidth = 3.85;
            const laptopHeight = laptopWidth * laptopAspect;

            const laptopGeo = new THREE.PlaneGeometry(laptopWidth, laptopHeight);
            const laptopMat = new THREE.MeshBasicMaterial({
                map: laptopTex,
                transparent: true,
                alphaTest: 0.01
            });

            this.laptopMesh = new THREE.Mesh(laptopGeo, laptopMat);
            this.laptopMesh.position.set(-0.22, 0.1, 0);
            this.laptopMesh.renderOrder = 2;
            this.stageGroup.add(this.laptopMesh);
        }

        // Layer 3: Mobile Phone Plane (z = 0.8)
        if (mobileTex && mobileTex.image) {
            const mobileAspect = mobileTex.image.naturalHeight / mobileTex.image.naturalWidth;
            const mobileWidth = 1.06;
            const mobileHeight = mobileWidth * mobileAspect;

            const mobileGeo = new THREE.PlaneGeometry(mobileWidth, mobileHeight);
            const mobileMat = new THREE.MeshBasicMaterial({
                map: mobileTex,
                transparent: true,
                alphaTest: 0.01
            });

            this.mobileMesh = new THREE.Mesh(mobileGeo, mobileMat);
            this.mobileMesh.position.set(1.26, -0.44, 0.8);
            this.mobileMesh.renderOrder = 3;
            this.stageGroup.add(this.mobileMesh);
        }
    }

    bindEvents() {
        this.resizeObserver = new ResizeObserver(() => {
            if (!this.desktopQuery.matches) return;
            const width = this.container.clientWidth;
            const height = this.container.clientHeight;
            if (!width || !height) return;

            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
        });
        this.resizeObserver.observe(this.container);

        if (!this.prefersReducedMotion) {
            this.heroSection.addEventListener('pointermove', (event) => {
                if (!this.desktopQuery.matches) return;
                if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
                    const rect = this.heroSection.getBoundingClientRect();
                    const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
                    const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
                    this.targetMouse.x = THREE.MathUtils.clamp(normX, -1, 1);
                    this.targetMouse.y = THREE.MathUtils.clamp(normY, -1, 1);
                }
            });

            this.heroSection.addEventListener('pointerleave', () => {
                this.targetMouse.x = 0;
                this.targetMouse.y = 0;
            });
        }

        this.intersectionObserver = new IntersectionObserver(
            (entries) => {
                this.isVisible = entries[0].isIntersecting;
            },
            { threshold: 0.05 }
        );
        this.intersectionObserver.observe(this.container);
    }

    startRenderLoop() {
        const animate = () => {
            this.rafId = requestAnimationFrame(animate);
            if (!this.isVisible || !this.desktopQuery.matches) return;

            const elapsed = this.clock.getElapsedTime();

            this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.075;
            this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.075;

            if (!this.prefersReducedMotion) {
                const idleYaw = Math.sin(elapsed * 0.85) * 0.035;
                const idlePitch = Math.cos(elapsed * 0.7) * 0.02;

                this.stageGroup.rotation.y = this.mouse.x * 0.22 + idleYaw;
                this.stageGroup.rotation.x = this.mouse.y * 0.14 + idlePitch;

                if (this.laptopMesh) {
                    this.laptopMesh.position.y = 0.1 + Math.sin(elapsed * 1.4) * 0.025;
                }

                if (this.mobileMesh) {
                    this.mobileMesh.position.y = -0.44 + Math.sin(elapsed * 1.65 + 1.0) * 0.04;
                }
            }

            this.renderer.render(this.scene, this.camera);
        };

        animate();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const mountEl = document.getElementById('csd-hero-3d');
    if (mountEl) {
        new HeroParallaxMockupScene(mountEl);
    }
});