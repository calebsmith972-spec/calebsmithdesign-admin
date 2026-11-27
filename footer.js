/**
 * Caleb Smith Design — Reusable Site Footer Injector
 * Injects the shared footer into #csd-footer-placeholder across all pages.
 */
document.addEventListener('DOMContentLoaded', () => {
    const placeholder = document.getElementById('csd-footer-placeholder');
    if (!placeholder) return;

    const currentYear = new Date().getFullYear();

    placeholder.innerHTML = `
        <footer class="csd-footer-block" role="contentinfo" data-block="csd-footer">
            <div class="csd-footer-container">
                <div class="csd-footer-grid">
                    <div class="csd-footer-brand">
                        <a href="index.html" class="csd-footer-logo-link" aria-label="Caleb Smith Design Home">
                            <span class="csd-footer-logo-mark">
                                <img
                                    src="images/CS-Logo-white.png"
                                    alt="Caleb Smith Design logo"
                                    class="csd-footer-logo"
                                    width="26"
                                    height="26"
                                    loading="lazy"
                                >
                            </span>
                            <span class="csd-footer-brand-name">Caleb Smith Design</span>
                        </a>

   <p class="csd-footer-tagline">
                    Digital media and tech care for healthcare practices, counselors, caregivers, nonprofits, and more.
                </p>
            </div>


                    <nav class="csd-footer-nav" aria-label="Footer Navigation">
                        <h2 class="csd-footer-heading">Navigation</h2>
                        <ul class="csd-footer-list">
                            <li><a href="index.html" class="csd-footer-link">Home</a></li>
                            <li><a href="services.html" class="csd-footer-link">Services</a></li>
                            <li><a href="approach.html" class="csd-footer-link">Approach</a></li>
                            <li><a href="about.html" class="csd-footer-link">About</a></li>
                            <li><a href="contact.html" class="csd-footer-link">Contact</a></li>
                            <li><a href="privacy-policy.html" class="csd-footer-link">Privacy Policy</a></li>
                        </ul>
                    </nav>

                    <nav class="csd-footer-nav" aria-label="Services Links">
                        <h2 class="csd-footer-heading">How I Can Help</h2>
                        <ul class="csd-footer-list">
                            <li><a href="web-design.html" class="csd-footer-link">Web Design &amp; Rebuilds</a></li>
                            <li><a href="email-seo-analytics.html" class="csd-footer-link">Email, SEO &amp; Analytics</a></li>
                            <li><a href="protection.html" class="csd-footer-link">Privacy &amp; Protection</a></li>
                            <li><a href="print.html" class="csd-footer-link">Print &amp; Physical Design</a></li>
                        </ul>
                    </nav>
                </div>

                <div class="csd-footer-bottom">
                    <p class="csd-footer-copy">
                        &copy; ${currentYear} Caleb Smith Design. All rights reserved.
                    </p>

                    <div class="csd-footer-legal">
                        <a href="privacy-policy.html" class="csd-footer-legal-link">Privacy Policy</a>
                        <span class="csd-footer-sep" aria-hidden="true">&bull;</span>
                        <span class="csd-footer-note">Built with care &amp; client confidentiality in mind.</span>
                    </div>
                </div>
            </div>
        </footer>
    `;
});