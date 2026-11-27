/**
 * Caleb Smith Design — Reusable Approach Block Scroll-Growing Mountain
 * Smoothly grows the single background mountain range upward as the user scrolls
 * past the section, keeping the base anchored flush to the bottom edge.
 */
document.addEventListener('DOMContentLoaded', () => {
    const approachSection = document.querySelector('[data-block="csd-approach"]');
    if (!approachSection) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (prefersReducedMotion.matches) return;

    const mountainLayer = approachSection.querySelector('[data-mountain-layer]');
    if (!mountainLayer) return;

    let currentProgress = 0;
    let targetProgress = 0;
    let isInView = true;
    let rafId = null;

    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

    const computeScrollTarget = () => {
        const rect = approachSection.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

        const totalTravel = viewportHeight + rect.height * 0.65;
        const traveled = viewportHeight - rect.top;
        targetProgress = clamp(traveled / totalTravel, 0, 1);
    };

    const renderMountain = () => {
        currentProgress += (targetProgress - currentProgress) * 0.12;

        // Smoothly rises from 0.55x height up to 1.25x height on scroll
        const scaleY = 0.55 + currentProgress * 0.70;
        mountainLayer.style.transform = `scaleY(${scaleY.toFixed(4)})`;

        if (isInView || Math.abs(targetProgress - currentProgress) > 0.001) {
            rafId = requestAnimationFrame(renderMountain);
        } else {
            rafId = null;
        }
    };

    const onScrollOrResize = () => {
        computeScrollTarget();
        if (!rafId) {
            rafId = requestAnimationFrame(renderMountain);
        }
    };

    const observer = new IntersectionObserver(
        (entries) => {
            isInView = entries[0].isIntersecting;
            if (isInView) {
                onScrollOrResize();
            }
        },
        { rootMargin: '120px 0px 120px 0px' }
    );

    observer.observe(approachSection);
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    computeScrollTarget();
    currentProgress = targetProgress;
    renderMountain();
});