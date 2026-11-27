/**
 * Caleb Smith Design — Reusable Short About Block
 * 1. Desktop-only smooth 3D perspective tilt & multi-layer parallax
 * 2. Desktop hover photo-to-video crossfade
 */
document.addEventListener('DOMContentLoaded', () => {
    const visualStage = document.querySelector('.csd-about-visual');
    const mediaWrap = document.querySelector('[data-about-media]');
    if (!visualStage || !mediaWrap) return;

    const video = mediaWrap.querySelector('.csd-about-video');
    const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let resetTimer = null;

    // ----------------------------------------------------------------------
    // 1. Hover Video Crossfade (Desktop Only)
    // ----------------------------------------------------------------------
    const playPreviewVideo = () => {
        if (!video || !isDesktopPointer.matches) return;
        if (resetTimer) {
            clearTimeout(resetTimer);
            resetTimer = null;
        }
        const playPromise = video.play();
        if (playPromise !== undefined) {
            playPromise
                .then(() => {
                    mediaWrap.classList.add('is-playing');
                })
                .catch(() => {
                    // Fallback gracefully to static WebP if autoplay is restricted
                });
        }
    };

    const stopPreviewVideo = () => {
        if (!video) return;
        mediaWrap.classList.remove('is-playing');
        resetTimer = setTimeout(() => {
            video.pause();
            video.currentTime = 0;
        }, 400);
    };

    visualStage.addEventListener('mouseenter', playPreviewVideo);
    visualStage.addEventListener('mouseleave', stopPreviewVideo);

    // ----------------------------------------------------------------------
    // 2. Smooth 3D Parallax & Perspective Tilt (Desktop Only)
    // ----------------------------------------------------------------------
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;
    let isHovering = false;
    let rafId = null;

    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

    const animate3D = () => {
        const ease = isHovering ? 0.12 : 0.08;
        currentX += (targetX - currentX) * ease;
        currentY += (targetY - currentY) * ease;

        const rotateX = (-currentY * 8.5).toFixed(2);
        const rotateY = (currentX * 10.5).toFixed(2);
        const orbX = (-currentX * 22).toFixed(2);
        const orbY = (-currentY * 22).toFixed(2);
        const plateX = (-currentX * 10).toFixed(2);
        const plateY = (-currentY * 10).toFixed(2);
        const glareX = (((currentX + 1) * 0.5) * 100).toFixed(1);
        const glareY = (((currentY + 1) * 0.5) * 100).toFixed(1);

        visualStage.style.setProperty('--rx', `${rotateX}deg`);
        visualStage.style.setProperty('--ry', `${rotateY}deg`);
        visualStage.style.setProperty('--orb-x', `${orbX}px`);
        visualStage.style.setProperty('--orb-y', `${orbY}px`);
        visualStage.style.setProperty('--plate-x', `${plateX}px`);
        visualStage.style.setProperty('--plate-y', `${plateY}px`);
        visualStage.style.setProperty('--glare-x', `${glareX}%`);
        visualStage.style.setProperty('--glare-y', `${glareY}%`);
        visualStage.style.setProperty('--glare-opacity', isHovering ? '1' : '0');

        const isSettled =
            !isHovering &&
            Math.abs(currentX) < 0.002 &&
            Math.abs(currentY) < 0.002;

        if (!isSettled) {
            rafId = requestAnimationFrame(animate3D);
        } else {
            visualStage.style.setProperty('--rx', '0deg');
            visualStage.style.setProperty('--ry', '0deg');
            visualStage.style.setProperty('--orb-x', '0px');
            visualStage.style.setProperty('--orb-y', '0px');
            visualStage.style.setProperty('--plate-x', '0px');
            visualStage.style.setProperty('--plate-y', '0px');
            rafId = null;
        }
    };

    visualStage.addEventListener('pointermove', (e) => {
        if (!isDesktopPointer.matches || prefersReducedMotion.matches) return;

        const rect = visualStage.getBoundingClientRect();
        const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);

        targetX = nx;
        targetY = ny;
        isHovering = true;

        if (!rafId) {
            rafId = requestAnimationFrame(animate3D);
        }
    });

    visualStage.addEventListener('pointerleave', () => {
        targetX = 0;
        targetY = 0;
        isHovering = false;

        if (!rafId) {
            rafId = requestAnimationFrame(animate3D);
        }
    });
});