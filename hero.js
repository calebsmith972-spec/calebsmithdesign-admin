/**
 * Caleb Smith Design — Three.js SVGLoader & ExtrudeGeometry Hero Showcase
 * Pipeline:
 * 1. Async fetch of SVG path data (with optional inline string fallback)
 * 2. SVGLoader parsing into 2D Shape objects + embedded screen texture extraction
 * 3. ExtrudeGeometry 3D mesh generation + LineBasicMaterial vector strokes
 * 4. Custom MeshStandardMaterial, PMREM reflection map & scene lighting
 * 5. 60fps requestAnimationFrame floating + cursor-parallax render loop
 */

import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Optional inline SVG fallback if previewing offline without a local server
const INLINE_SVG_FALLBACK = {
    laptop: null,
    mobile: null
};

class HeroSvg3DShowcase {
    constructor(container) {
        this.container = container;
        this.heroSection = container.closest('[data-block="csd-hero"]') || document.body;
        this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.mouse = { x: 0, y: 0 };
        this.targetMouse = { x: 0, y: 0 };
        this.clock = new THREE.Clock();
        this.isVisible = true;
        this.rafId = null;

        this.laptopGroup = null;
        this.mobileGroup = null;

        this.initScene();
        this.initLightingAndReflections();
        this.loadDevices();
        this.bindEvents();
        this.startRenderLoop();
    }

    /* ----------------------------------------------------------------------
       Scene, Camera & Transparent WebGLRenderer Setup
       ---------------------------------------------------------------------- */
    initScene() {
        const width = this.container.clientWidth || 520;
        const height = this.container.clientHeight || 440;

        this.scene = new THREE.Scene();

        this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
        this.camera.position.set(0, 0.15, 8.6);

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(width, height);
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.05;

        this.container.appendChild(this.renderer.domElement);
    }

    /* ----------------------------------------------------------------------
       Step 4: Material & Lighting Integration (Ambient + Directional + PMREM)
       ---------------------------------------------------------------------- */
    initLightingAndReflections() {
        // Environment reflection map for realistic subtle sheen on extruded frames
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
        this.scene.environment = envTexture;
        this.scene.environmentIntensity = 0.42;
        pmremGenerator.dispose();

        // Warm ambient fill
        const ambientLight = new THREE.AmbientLight(0xfff6ee, 1.35);
        this.scene.add(ambientLight);

        // Key directional light (top-front-right)
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
        keyLight.position.set(4.5, 6.5, 7.5);
        this.scene.add(keyLight);

        // Warm terracotta rim light (left-back) for depth separation
        const rimLight = new THREE.DirectionalLight(0xe88654, 0.95);
        rimLight.position.set(-5.5, 2.5, -3.5);
        this.scene.add(rimLight);
    }

    /* ----------------------------------------------------------------------
       Step 1: Asynchronous SVG Data Retrieval
       ---------------------------------------------------------------------- */
    async retrieveSvgString(url, fallbackKey) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status} loading ${url}`);
            return await response.text();
        } catch (error) {
            if (INLINE_SVG_FALLBACK[fallbackKey]) {
                return INLINE_SVG_FALLBACK[fallbackKey];
            }
            console.warn(`[Hero3D] Could not fetch ${url}:`, error);
            return null;
        }
    }

    /* ----------------------------------------------------------------------
       Steps 2 & 3: SVGLoader Path Parsing + ExtrudeGeometry & Line Strokes
       ---------------------------------------------------------------------- */
    buildExtrudedDeviceFromSvg(svgText, options = {}) {
        const {
            targetWidth = 3.8,
            extrudeDepth = 10,
            bevelSize = 1.2,
            bevelThickness = 1.4,
            defaultFrameColor = 0x1f1916
        } = options;

        const loader = new SVGLoader();
        const svgData = loader.parse(svgText);
        const rawGroup = new THREE.Group();

        // Parse XML DOM to detect viewBox and any embedded <image> screen artwork
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(svgText, 'image/svg+xml');
        const svgEl = xmlDoc.querySelector('svg');
        const viewBoxAttr = svgEl ? svgEl.getAttribute('viewBox') : null;
        const vbParts = viewBoxAttr ? viewBoxAttr.trim().split(/[\s,]+/).map(Number) : [0, 0, 400, 300];
        const svgRefSize = Math.max(vbParts[2] || 400, vbParts[3] || 300);

        // Scale extrusion depth proportionally to the SVG's internal coordinate system
        const scaledDepth = (extrudeDepth / 400) * svgRefSize;
        const scaledBevel = (bevelSize / 400) * svgRefSize;
        const scaledBevelThick = (bevelThickness / 400) * svgRefSize;

        let maxZOffset = scaledDepth + scaledBevelThick;

        // Convert parsed SVG paths into 3D ExtrudeGeometry & LineBasicMaterial strokes
        svgData.paths.forEach((path, index) => {
            const style = path.userData?.style || {};
            const fillColor = style.fill;
            const fillOpacity = style.fillOpacity !== undefined ? parseFloat(style.fillOpacity) : 1;

            // 1. Extrude filled shapes into 3D meshes
            if (fillColor && fillColor !== 'none' && fillOpacity > 0) {
                const shapes = SVGLoader.createShapes(path);

                if (shapes.length > 0) {
                    const parsedColor = new THREE.Color().setStyle(fillColor);
                    const isDarkFrame = parsedColor.r < 0.25 && parsedColor.g < 0.25 && parsedColor.b < 0.25;

                    const material = new THREE.MeshStandardMaterial({
                        color: isDarkFrame ? defaultFrameColor : parsedColor,
                        roughness: isDarkFrame ? 0.34 : 0.55,
                        metalness: isDarkFrame ? 0.45 : 0.12,
                        transparent: fillOpacity < 1,
                        opacity: fillOpacity,
                        side: THREE.DoubleSide
                    });

                    const layerDepth = isDarkFrame ? scaledDepth : scaledDepth * 0.45;
                    const geometry = new THREE.ExtrudeGeometry(shapes, {
                        depth: layerDepth,
                        bevelEnabled: isDarkFrame,
                        bevelSegments: 3,
                        steps: 1,
                        bevelSize: isDarkFrame ? scaledBevel : 0,
                        bevelThickness: isDarkFrame ? scaledBevelThick : 0,
                        curveSegments: 16
                    });

                    const mesh = new THREE.Mesh(geometry, material);
                    mesh.position.z = index * (scaledDepth * 0.015);
                    maxZOffset = Math.max(maxZOffset, mesh.position.z + layerDepth + scaledBevelThick);
                    rawGroup.add(mesh);
                }
            }

            // 2. Convert stroke paths into 3D vector lines via LineBasicMaterial
            const strokeColor = style.stroke;
            const strokeOpacity = style.strokeOpacity !== undefined ? parseFloat(style.strokeOpacity) : 1;

            if (strokeColor && strokeColor !== 'none' && strokeOpacity > 0) {
                const lineMaterial = new THREE.LineBasicMaterial({
                    color: new THREE.Color().setStyle(strokeColor),
                    transparent: strokeOpacity < 1,
                    opacity: strokeOpacity
                });

                path.subPaths.forEach((subPath) => {
                    const points = subPath.getPoints(24);
                    if (points.length > 1) {
                        const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
                        const line = new THREE.Line(lineGeometry, lineMaterial);
                        line.position.z = maxZOffset + scaledDepth * 0.02;
                        rawGroup.add(line);
                    }
                });
            }
        });

        // 3. Map any embedded <image> tags inside the SVG onto crisp 3D screen planes
        const textureLoader = new THREE.TextureLoader();
        const embeddedImages = xmlDoc.querySelectorAll('image');

        embeddedImages.forEach((imgEl, idx) => {
            const href = imgEl.getAttribute('href') || imgEl.getAttribute('xlink:href');
            if (!href) return;

            const x = parseFloat(imgEl.getAttribute('x') || '0');
            const y = parseFloat(imgEl.getAttribute('y') || '0');
            const w = parseFloat(imgEl.getAttribute('width') || String(vbParts[2]));
            const h = parseFloat(imgEl.getAttribute('height') || String(vbParts[3]));

            const texture = textureLoader.load(href);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

            const screenGeo = new THREE.PlaneGeometry(w, h);
            const screenMat = new THREE.MeshStandardMaterial({
                map: texture,
                roughness: 0.28,
                metalness: 0.05,
                side: THREE.DoubleSide
            });

            const screenMesh = new THREE.Mesh(screenGeo, screenMat);
            // Flip Y locally so the texture remains right-side up inside the Y-flipped SVG group
            screenMesh.scale.y = -1;
            screenMesh.position.set(
                x + w / 2,
                y + h / 2,
                maxZOffset + scaledDepth * 0.04 + idx * 0.05
            );
            rawGroup.add(screenMesh);
        });

        // Flip SVG Y-down coordinate system to Three.js Y-up
        rawGroup.scale.y = -1;

        // Normalize pivot to exact geometric center and scale to targetWidth
        const wrapper = new THREE.Group();
        wrapper.add(rawGroup);

        const box = new THREE.Box3().setFromObject(rawGroup);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        rawGroup.position.sub(center);

        if (size.x > 0) {
            const uniformScale = targetWidth / size.x;
            wrapper.scale.setScalar(uniformScale);
        }

        return wrapper;
    }

    /* ----------------------------------------------------------------------
       Load & Stage Laptop + Mobile Meshes Together
       ---------------------------------------------------------------------- */
    async loadDevices() {
        const [laptopSvg, mobileSvg] = await Promise.all([
            this.retrieveSvgString('images/laptop.svg', 'laptop'),
            this.retrieveSvgString('images/mobile.svg', 'mobile')
        ]);

        this.stageGroup = new THREE.Group();
        this.scene.add(this.stageGroup);

        if (laptopSvg) {
            this.laptopGroup = this.buildExtrudedDeviceFromSvg(laptopSvg, {
                targetWidth: 3.75,
                extrudeDepth: 11,
                bevelSize: 1.4,
                bevelThickness: 1.5,
                defaultFrameColor: 0x1f1916
            });
            this.laptopGroup.position.set(-0.32, 0.14, -0.15);
            this.laptopGroup.rotation.set(0.04, -0.16, 0.01);
            this.stageGroup.add(this.laptopGroup);
        }

        if (mobileSvg) {
            this.mobileGroup = this.buildExtrudedDeviceFromSvg(mobileSvg, {
                targetWidth: 1.32,
                extrudeDepth: 14,
                bevelSize: 1.8,
                bevelThickness: 1.8,
                defaultFrameColor: 0x261f1b
            });
            this.mobileGroup.position.set(1.42, -0.32, 0.58);
            this.mobileGroup.rotation.set(-0.03, -0.24, -0.04);
            this.stageGroup.add(this.mobileGroup);
        }
    }

    /* ----------------------------------------------------------------------
       Responsive Resize, Cursor Tracking & Offscreen Pause
       ---------------------------------------------------------------------- */
    bindEvents() {
        // ResizeObserver keeps WebGL sharp as layout adapts
        this.resizeObserver = new ResizeObserver(() => {
            const width = this.container.clientWidth;
            const height = this.container.clientHeight;
            if (!width || !height) return;

            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
        });
        this.resizeObserver.observe(this.container);

        // Subtle interactive mouse tilt across the hero section
        if (!this.prefersReducedMotion) {
            this.heroSection.addEventListener('pointermove', (event) => {
                const rect = this.heroSection.getBoundingClientRect();
                const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
                const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
                this.targetMouse.x = normX;
                this.targetMouse.y = normY;
            });

            this.heroSection.addEventListener('pointerleave', () => {
                this.targetMouse.x = 0;
                this.targetMouse.y = 0;
            });
        }

        // Pause animation loop when hero scrolls out of viewport
        this.intersectionObserver = new IntersectionObserver(
            (entries) => {
                this.isVisible = entries[0].isIntersecting;
            },
            { threshold: 0.05 }
        );
        this.intersectionObserver.observe(this.container);
    }

    /* ----------------------------------------------------------------------
       Step 5: Render Loop & Animation Execution (Up to 60 FPS)
       ---------------------------------------------------------------------- */
    startRenderLoop() {
        const animate = () => {
            this.rafId = requestAnimationFrame(animate);
            if (!this.isVisible) return;

            const elapsed = this.clock.getElapsedTime();

            // Smooth damping toward cursor position
            this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.06;
            this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.06;

            if (this.stageGroup && !this.prefersReducedMotion) {
                this.stageGroup.rotation.y = this.mouse.x * 0.14;
                this.stageGroup.rotation.x = this.mouse.y * 0.08;
            }

            if (this.laptopGroup && !this.prefersReducedMotion) {
                this.laptopGroup.position.y = 0.14 + Math.sin(elapsed * 1.35) * 0.065;
                this.laptopGroup.rotation.y = -0.16 + Math.sin(elapsed * 0.8) * 0.035;
            }

            if (this.mobileGroup && !this.prefersReducedMotion) {
                this.mobileGroup.position.y = -0.32 + Math.sin(elapsed * 1.65 + 1.2) * 0.085;
                this.mobileGroup.rotation.y = -0.24 + Math.cos(elapsed * 0.95) * 0.045;
            }

            this.renderer.render(this.scene, this.camera);
        };

        animate();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const mountEl = document.getElementById('csd-hero-3d');
    if (mountEl) {
        new HeroSvg3DShowcase(mountEl);
    }
});