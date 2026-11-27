/**
 * Caleb Smith Design — Approach Page Sticky Stacking Cards (GSAP + ScrollTrigger)
 * Desktop-only smooth card stacking with subtle 3D recession.
 */
document.addEventListener('DOMContentLoaded', () => {
    const stack = document.querySelector('[data-steps-stack]');
    if (!stack || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    const cards = gsap.utils.toArray('.csd-step-card', stack);
    if (!cards.length) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 821px) and (prefers-reduced-motion: no-preference)', () => {
        stack.classList.add('is-gsap-ready');

        cards.forEach((card, index) => {
            card.style.setProperty('--step-index', index);

            // Gentle upward entrance as each card enters the viewport
            gsap.fromTo(
                card,
                { y: 32, opacity: 0.85 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.65,
                    ease: 'power2.out',
                    scrollTrigger: {
                        trigger: card,
                        start: 'top 92%',
                        end: 'top 65%',
                        scrub: 0.4
                    }
                }
            );

            // As the next card glides up, tuck the current card back in 3D space
            const nextCard = cards[index + 1];
            if (nextCard) {
                const depthSteps = cards.length - 1 - index;
                const targetScale = 1 - depthSteps * 0.022;

                gsap.to(card, {
                    scale: targetScale,
                    rotationX: -1.8,
                    '--stack-dim': 0.09,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: nextCard,
                        start: 'top 82%',
                        end: () => `top ${108 + (index + 1) * 18}px`,
                        scrub: 0.35,
                        invalidateOnRefresh: true
                    }
                });
            }
        });

        // Cleanup automatically when resizing below 821px
        return () => {
            stack.classList.remove('is-gsap-ready');
            cards.forEach((card) => {
                card.style.removeProperty('--step-index');
                card.style.removeProperty('--stack-dim');
            });
        };
    });
});