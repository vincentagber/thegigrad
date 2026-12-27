/* ==========================================================================
   GIGRAD — Global Initiative on Gender Responsiveness and Development
   Institutional Interactive Engine (Navigation, Hero Carousel, Archive, Forms)
   ========================================================================== */

(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- 1. Dynamic Copyright Year ---------- */
    document.querySelectorAll('[data-year]').forEach((el) => {
        el.textContent = new Date().getFullYear();
    });

    /* ---------- 2. Sticky Header & Desktop Accessible Dropdowns ---------- */
    const siteHeader = document.getElementById('site-header');
    function updateHeaderState() {
        if (!siteHeader) return;
        if (window.scrollY > 12) {
            siteHeader.classList.add('is-scrolled');
        } else {
            siteHeader.classList.remove('is-scrolled');
        }
    }
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    updateHeaderState();

    const dropdownItems = document.querySelectorAll('.nav-item--has-dropdown');
    dropdownItems.forEach((item) => {
        const trigger = item.querySelector('.nav-link');
        item.addEventListener('mouseenter', () => {
            item.classList.add('is-open');
            if (trigger) trigger.setAttribute('aria-expanded', 'true');
        });
        item.addEventListener('mouseleave', () => {
            item.classList.remove('is-open');
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
        });
        item.addEventListener('focusin', () => {
            item.classList.add('is-open');
            if (trigger) trigger.setAttribute('aria-expanded', 'true');
        });
        item.addEventListener('focusout', (e) => {
            if (!item.contains(e.relatedTarget)) {
                item.classList.remove('is-open');
                if (trigger) trigger.setAttribute('aria-expanded', 'false');
            }
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            dropdownItems.forEach((item) => {
                item.classList.remove('is-open');
                const trigger = item.querySelector('.nav-link');
                if (trigger) trigger.setAttribute('aria-expanded', 'false');
            });
        }
    });

/* ---------- 3. Mobile Institutional Navigation Drawer ---------- */
const navToggle = document.getElementById('nav-toggle');
const mobileDrawer = document.getElementById('mobile-drawer');
const drawerClose = document.getElementById('mobile-drawer-close');
const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');

/* Focus trap helpers */
const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
function getFocusables(container) {
    return Array.from(container.querySelectorAll(focusableSelector)).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
}
function trapFocus(container) {
    const focusables = getFocusables(container);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const handler = (e) => {
        if (e.key !== 'Tab') return;
        if (e.shiftKey) {
            if (document.activeElement === first) {
                e.preventDefault();
                last.focus();
            }
        } else {
            if (document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    };
    container.addEventListener('keydown', handler);
    return handler;
}
function untrapFocus(container, handler) {
    if (handler) container.removeEventListener('keydown', handler);
}

let drawerFocusHandler = null;

function openMobileDrawer() {
    if (!mobileDrawer || !navToggle) return;
    mobileDrawer.classList.add('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    if (drawerClose) drawerClose.focus();
    drawerFocusHandler = trapFocus(mobileDrawer);
}

function closeMobileDrawer(restoreFocus = true) {
    if (!mobileDrawer || !navToggle) return;
    if (!mobileDrawer.classList.contains('is-open')) return;
    mobileDrawer.classList.remove('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    untrapFocus(mobileDrawer, drawerFocusHandler);
    drawerFocusHandler = null;
    if (restoreFocus) navToggle.focus();
}

    if (navToggle) {
        navToggle.addEventListener('click', () => {
            const expanded = navToggle.getAttribute('aria-expanded') === 'true';
            if (expanded) {
                closeMobileDrawer();
            } else {
                openMobileDrawer();
            }
        });
    }
    if (drawerClose) drawerClose.addEventListener('click', () => closeMobileDrawer());
    if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => closeMobileDrawer());

    if (mobileDrawer) {
        mobileDrawer.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => closeMobileDrawer(false));
        });

        mobileDrawer.querySelectorAll('[data-mobile-sub-toggle]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('aria-controls');
                const subList = targetId ? document.getElementById(targetId) : null;
                if (!subList) return;
                const isExpanded = btn.getAttribute('aria-expanded') === 'true';
                btn.setAttribute('aria-expanded', String(!isExpanded));
                subList.classList.toggle('is-open', !isExpanded);
            });
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileDrawer && mobileDrawer.classList.contains('is-open')) {
            closeMobileDrawer();
        }
    });

    /* ---------- 4. Four-Slide Full-Width Hero Carousel ---------- */
    const heroEl = document.querySelector('[data-hero-carousel]');
    if (heroEl) {
        const slides = Array.from(heroEl.querySelectorAll('[data-hero-slide]'));
        const indicators = Array.from(heroEl.querySelectorAll('[data-hero-indicator]'));
        const prevBtn = heroEl.querySelector('[data-hero-prev]');
        const nextBtn = heroEl.querySelector('[data-hero-next]');
        const pauseBtn = heroEl.querySelector('[data-hero-toggle]');
        const liveRegion = heroEl.querySelector('[data-hero-live]');

        const INTERVAL_MS = 6500;
        heroEl.style.setProperty('--hero-interval', `${INTERVAL_MS}ms`);

        let activeIndex = 0;
        let timerId = null;
        let userPaused = prefersReducedMotion.matches;
        let hoverOrFocusPaused = false;

        const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="7" y="5" width="3.5" height="14"/><rect x="13.5" y="5" width="3.5" height="14"/></svg>';
        const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><polygon points="7,5 19,12 7,19" fill="currentColor"/></svg>';

        function isEffectivePaused() {
            return userPaused || hoverOrFocusPaused || document.hidden || prefersReducedMotion.matches;
        }

        function updatePauseUI() {
            const paused = isEffectivePaused();
            heroEl.classList.toggle('is-paused', paused);
            if (pauseBtn) {
                pauseBtn.innerHTML = userPaused ? PLAY_ICON : PAUSE_ICON;
                pauseBtn.setAttribute(
                    'aria-label',
                    userPaused ? 'Resume automatic slide playback' : 'Pause automatic slide playback'
                );
                pauseBtn.setAttribute('aria-pressed', String(userPaused));
            }
        }

        function clearTimer() {
            if (timerId) {
                window.clearTimeout(timerId);
                timerId = null;
            }
        }

        function scheduleNext() {
            clearTimer();
            updatePauseUI();
            if (isEffectivePaused()) return;
            timerId = window.setTimeout(() => {
                goToSlide((activeIndex + 1) % slides.length, false);
            }, INTERVAL_MS);
        }

        function setSlideInteractivity(slideEl, isActive) {
            slideEl.classList.toggle('is-active', isActive);
            slideEl.setAttribute('aria-hidden', String(!isActive));
            slideEl.querySelectorAll('a, button').forEach((el) => {
                if (isActive) {
                    el.removeAttribute('tabindex');
                } else {
                    el.setAttribute('tabindex', '-1');
                }
            });
        }

        function restartIndicatorProgress(indicatorEl) {
            const fill = indicatorEl.querySelector('.hero-indicator__fill');
            if (!fill) return;
            fill.style.transition = 'none';
            fill.style.transform = 'scaleX(0)';
            void fill.offsetWidth; // Reflow so CSS progress fill restarts cleanly
            fill.style.transition = '';
            fill.style.transform = '';
        }

        function goToSlide(nextIndex, announce = true) {
            const count = slides.length;
            activeIndex = ((nextIndex % count) + count) % count;

            slides.forEach((slide, idx) => {
                setSlideInteractivity(slide, idx === activeIndex);
            });

            indicators.forEach((ind, idx) => {
                const isCurrent = idx === activeIndex;
                ind.classList.toggle('is-active', isCurrent);
                ind.setAttribute('aria-selected', String(isCurrent));
                if (isCurrent) {
                    restartIndicatorProgress(ind);
                }
            });

            if (announce && liveRegion) {
                const heading = slides[activeIndex].querySelector('.hero-slide__title');
                liveRegion.textContent = `Slide ${activeIndex + 1} of ${count}: ${heading ? heading.textContent : ''}`;
            }

            scheduleNext();
        }

        // Initialize slides
        slides.forEach((slide, idx) => setSlideInteractivity(slide, idx === 0));
        if (indicators[0]) restartIndicatorProgress(indicators[0]);
        scheduleNext();

        if (prevBtn) {
            prevBtn.addEventListener('click', () => goToSlide(activeIndex - 1, true));
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => goToSlide(activeIndex + 1, true));
        }
        indicators.forEach((ind, idx) => {
            ind.addEventListener('click', () => goToSlide(idx, true));
        });

        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => {
                userPaused = !userPaused;
                if (!userPaused && indicators[activeIndex]) {
                    restartIndicatorProgress(indicators[activeIndex]);
                }
                scheduleNext();
            });
        }

        // Pause on hover & keyboard focus within hero
        heroEl.addEventListener('mouseenter', () => {
            hoverOrFocusPaused = true;
            clearTimer();
            updatePauseUI();
        });
        heroEl.addEventListener('mouseleave', () => {
            hoverOrFocusPaused = false;
            if (!isEffectivePaused() && indicators[activeIndex]) {
                restartIndicatorProgress(indicators[activeIndex]);
            }
            scheduleNext();
        });
        heroEl.addEventListener('focusin', () => {
            hoverOrFocusPaused = true;
            clearTimer();
            updatePauseUI();
        });
        heroEl.addEventListener('focusout', (e) => {
            if (!heroEl.contains(e.relatedTarget)) {
                hoverOrFocusPaused = false;
                if (!isEffectivePaused() && indicators[activeIndex]) {
                    restartIndicatorProgress(indicators[activeIndex]);
                }
                scheduleNext();
            }
        });

        // Keyboard navigation inside hero
        heroEl.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToSlide(activeIndex - 1, true);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                goToSlide(activeIndex + 1, true);
            }
        });

        // Touch swipe support on smartphones & tablets
        let touchStartX = 0;
        let touchStartY = 0;
        heroEl.addEventListener('touchstart', (e) => {
            if (!e.touches.length) return;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        heroEl.addEventListener('touchend', (e) => {
            if (!e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) {
                    goToSlide(activeIndex + 1, true);
                } else {
                    goToSlide(activeIndex - 1, true);
                }
            }
        }, { passive: true });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearTimer();
                updatePauseUI();
            } else {
                if (!isEffectivePaused() && indicators[activeIndex]) {
                    restartIndicatorProgress(indicators[activeIndex]);
                }
                scheduleNext();
            }
        });

        prefersReducedMotion.addEventListener('change', (e) => {
            if (e.matches) userPaused = true;
            scheduleNext();
        });
    }

    /* ---------- 5. Curated Documentary Archive & Accessible Lightbox ---------- */
    const archiveGrid = document.getElementById('archive-grid');
    const lightbox = document.getElementById('lightbox');

    const archivePhotos = [
        {
            webpSm: 'images/opt/gigrad-gallery-17-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-17-lg.webp',
            jpg: 'images/gigrad-gallery-17.jpg',
            category: 'civic',
            categoryLabel: 'Civic & Electoral Education',
            title: 'Students at Voters’ Rights & Civic Education Symposium',
            caption: 'Senior secondary school students participating in GIGRAD’s Voters’ Rights and Education Symposium in partnership with LASIEC.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-18-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-18-lg.webp',
            jpg: 'images/gigrad-gallery-18.jpg',
            category: 'civic',
            categoryLabel: 'Civic & Electoral Education',
            title: 'Plenary Session — Civic Rights & Democratic Participation',
            caption: 'Plenary address educating young citizens on their constitutional rights to vote and be voted for.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-14-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-14-lg.webp',
            jpg: 'images/gigrad-gallery-14.jpg',
            category: 'gender',
            categoryLabel: 'Gender Responsiveness',
            title: 'Women’s Mobilisation for Parallel Gender Participation',
            caption: 'Community women wearing GIGRAD advocacy shirts during a grassroots gender equality mobilisation.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-19-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-19-lg.webp',
            jpg: 'images/gigrad-gallery-19.jpg',
            category: 'civic',
            categoryLabel: 'Civic & Electoral Education',
            title: 'Citizen Voter Registration & Electoral Awareness',
            caption: 'Citizens demonstrating active electoral readiness and informed democratic participation.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-15-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-15-lg.webp',
            jpg: 'images/gigrad-gallery-15.jpg',
            category: 'gender',
            categoryLabel: 'Gender Responsiveness',
            title: 'Capacity Building Training on Gender Responsiveness',
            caption: 'Certificate presentation following GIGRAD’s Capacity Building Training on Gender Responsiveness.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-13-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-13-lg.webp',
            jpg: 'images/gigrad-gallery-13.jpg',
            category: 'gender',
            categoryLabel: 'Gender Responsiveness',
            title: 'Participant Recognition — Gender Responsiveness Training',
            caption: 'Recognising active community participation in gender balance and leadership training.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-16-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-16-lg.webp',
            jpg: 'images/gigrad-gallery-16.jpg',
            category: 'gender',
            categoryLabel: 'Gender Responsiveness',
            title: 'GIGRAD Advocates & Capacity Building Cohort',
            caption: 'Group portrait of GIGRAD advocates and graduates of the Gender Responsiveness training programme.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-20-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-20-lg.webp',
            jpg: 'images/gigrad-gallery-20.jpg',
            category: 'civic',
            categoryLabel: 'Civic & Electoral Education',
            title: 'Youth Leadership & Good Governance Auditorium Forum',
            caption: 'Young women and men engaged in stakeholder knowledge exchange on democratic institutions.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-21-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-21-lg.webp',
            jpg: 'images/gigrad-gallery-21.jpg',
            category: 'community',
            categoryLabel: 'Community Engagement',
            title: 'Inclusive Youth & Women Stakeholder Dialogue',
            caption: 'Collaborative learning session bringing together young civic advocates and community peers.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-22-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-22-lg.webp',
            jpg: 'images/gigrad-gallery-22.jpg',
            category: 'civic',
            categoryLabel: 'Civic & Electoral Education',
            title: 'Public Town-Hall & Citizen Voice Forum',
            caption: 'Citizens participating actively in open dialogue on accountability and public governance.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-23-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-23-lg.webp',
            jpg: 'images/gigrad-gallery-23.jpg',
            category: 'community',
            categoryLabel: 'Community Engagement',
            title: 'Grassroots Women’s Enlightenment & Wellbeing Session',
            caption: 'Community outreach promoting social inclusion, civic awareness, and grassroots wellbeing.'
        },
        {
            webpSm: 'images/opt/gigrad-gallery-24-sm.webp',
            webpLg: 'images/opt/gigrad-gallery-24-lg.webp',
            jpg: 'images/gigrad-gallery-24.jpg',
            category: 'community',
            categoryLabel: 'Community Engagement',
            title: 'Community Skills & Empowerment Workshop',
            caption: 'Hands-on community empowerment workshop supporting inclusive economic and social participation.'
        }
    ];

    if (archiveGrid) {
        let visibleItems = [...archivePhotos];
        let currentLightboxIdx = 0;
        let lastFocusedTrigger = null;

        const lbImg = lightbox ? lightbox.querySelector('[data-lightbox-img]') : null;
        const lbCaption = lightbox ? lightbox.querySelector('[data-lightbox-caption]') : null;
        const lbCounter = lightbox ? lightbox.querySelector('[data-lightbox-counter]') : null;
        const lbClose = lightbox ? lightbox.querySelector('[data-lightbox-close]') : null;
        const lbPrev = lightbox ? lightbox.querySelector('[data-lightbox-prev]') : null;
        const lbNext = lightbox ? lightbox.querySelector('[data-lightbox-next]') : null;

        function renderArchive(filterKey = 'all') {
            archiveGrid.innerHTML = '';
            visibleItems = filterKey === 'all'
                ? [...archivePhotos]
                : archivePhotos.filter((item) => item.category === filterKey);

            visibleItems.forEach((photo, idx) => {
                const card = document.createElement('article');
                card.className = 'archive-item';
                card.setAttribute('data-reveal', '');
                card.tabIndex = 0;
                card.setAttribute('role', 'button');
                card.setAttribute('aria-label', `Inspect photograph: ${photo.title}`);
                card.innerHTML = `
                    <div class="archive-item__img-wrap">
                        <picture>
                            ${photo.webpSm && photo.webpLg ? `<source type="image/webp" srcset="${photo.webpSm} 800w, ${photo.webpLg} 1600w" sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw">` : ''}
                            <img src="${photo.jpg}" alt="${photo.title}" loading="lazy" width="800" height="600">
                        </picture>
                    </div>
                    <div class="archive-item__caption">
                        <div>
                            <span class="archive-item__cat">${photo.categoryLabel}</span>
                            <h3 class="archive-item__title">${photo.title}</h3>
                        </div>
                    </div>
                `;
                card.addEventListener('click', () => openLightbox(idx, card));
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openLightbox(idx, card);
                    }
                });
                archiveGrid.appendChild(card);
            });
        }

        function updateLightboxSlide() {
            if (!lbImg || !visibleItems.length) return;
            const item = visibleItems[currentLightboxIdx];
            lbImg.src = item.jpg;
            lbImg.alt = item.title;
            if (lbCaption) lbCaption.textContent = item.caption;
            if (lbCounter) lbCounter.textContent = `Photograph ${currentLightboxIdx + 1} of ${visibleItems.length}`;
        }

        let lightboxFocusHandler = null;

        function openLightbox(idx, triggerEl) {
            if (!lightbox) return;
            lastFocusedTrigger = triggerEl || document.activeElement;
            currentLightboxIdx = idx;
            updateLightboxSlide();
            lightbox.classList.add('is-open');
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.classList.add('modal-open');
            if (lbClose) lbClose.focus();
            lightboxFocusHandler = trapFocus(lightbox);
        }

        function closeLightbox() {
            if (!lightbox || !lightbox.classList.contains('is-open')) return;
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('modal-open');
            untrapFocus(lightbox, lightboxFocusHandler);
            lightboxFocusHandler = null;
            if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
                lastFocusedTrigger.focus();
            }
        }

        function stepLightbox(delta) {
            if (!visibleItems.length) return;
            currentLightboxIdx = (currentLightboxIdx + delta + visibleItems.length) % visibleItems.length;
            updateLightboxSlide();
        }

        renderArchive('all');

        document.querySelectorAll('[data-archive-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-archive-filter]').forEach((b) => {
                    b.classList.remove('is-active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');
                renderArchive(btn.getAttribute('data-archive-filter'));
            });
        });

        if (lbClose) lbClose.addEventListener('click', closeLightbox);
        if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
        if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));
        if (lightbox) {
            lightbox.addEventListener('click', (e) => {
                if (e.target === lightbox) closeLightbox();
            });
        }
        document.addEventListener('keydown', (e) => {
            if (!lightbox || !lightbox.classList.contains('is-open')) return;
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') stepLightbox(-1);
            if (e.key === 'ArrowRight') stepLightbox(1);
        });
    }

    /* ---------- 6. News & Insights Category Filter & Dispatch Reader ---------- */
    const dispatchFilterBtns = document.querySelectorAll('[data-dispatch-filter]');
    const dispatchCards = document.querySelectorAll('[data-dispatch-category]');

    if (dispatchFilterBtns.length && dispatchCards.length) {
        dispatchFilterBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const cat = btn.getAttribute('data-dispatch-filter');
                dispatchFilterBtns.forEach((b) => {
                    b.classList.remove('is-active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');

                dispatchCards.forEach((card) => {
                    const matches = cat === 'all' || card.getAttribute('data-dispatch-category') === cat;
                    card.style.display = matches ? '' : 'none';
                });
            });
        });
    }

    document.querySelectorAll('[data-dispatch-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.dispatch-card');
            if (!card) return;
            const expanded = card.classList.toggle('is-expanded');
            btn.setAttribute('aria-expanded', String(expanded));
            const labelEl = btn.querySelector('span');
            if (labelEl) {
                labelEl.textContent = expanded ? 'Close Full Dispatch' : 'Read Full Dispatch';
            }
        });
    });

    // Auto-expand deep-linked news article if hash matches an article ID
    function expandHashArticle() {
        if (!window.location.hash) return;
        const target = document.querySelector(window.location.hash);
        if (target && target.classList.contains('dispatch-card')) {
            target.classList.add('is-expanded');
            const toggle = target.querySelector('[data-dispatch-toggle]');
            if (toggle) {
                toggle.setAttribute('aria-expanded', 'true');
                const span = toggle.querySelector('span');
                if (span) span.textContent = 'Close Full Dispatch';
            }
        }
    }
    window.addEventListener('hashchange', expandHashArticle);
    expandHashArticle();

    /* ---------- 7. Accessible Form Validation & Realistic State Cycles ---------- */
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    document.querySelectorAll('[data-validated-form]').forEach((form) => {
        const statusBox = form.querySelector('[data-form-status]');
        const submitBtn = form.querySelector('button[type="submit"]');

        function setFieldError(input, message) {
            const fieldWrap = input.closest('.form-field');
            const errorEl = fieldWrap ? fieldWrap.querySelector('.field-error') : null;
            if (message) {
                input.classList.add('is-invalid');
                input.setAttribute('aria-invalid', 'true');
                if (errorEl) errorEl.textContent = message;
            } else {
                input.classList.remove('is-invalid');
                input.removeAttribute('aria-invalid');
                if (errorEl) errorEl.textContent = '';
            }
        }

        function validateInput(input) {
            const val = input.value.trim();
            if (input.hasAttribute('required') && !val) {
                setFieldError(input, 'This field is required.');
                return false;
            }
            if (input.type === 'email' && val && !emailPattern.test(val)) {
                setFieldError(input, 'Please enter a valid email address.');
                return false;
            }
            if (input.tagName === 'TEXTAREA' && val && val.length < 15) {
                setFieldError(input, 'Please provide a brief message (at least 15 characters).');
                return false;
            }
            setFieldError(input, '');
            return true;
        }

        form.querySelectorAll('.form-control').forEach((input) => {
            input.addEventListener('blur', () => validateInput(input));
            input.addEventListener('input', () => {
                if (input.classList.contains('is-invalid')) validateInput(input);
            });
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const controls = Array.from(form.querySelectorAll('.form-control'));
            let firstInvalid = null;
            controls.forEach((ctrl) => {
                const ok = validateInput(ctrl);
                if (!ok && !firstInvalid) firstInvalid = ctrl;
            });

            if (firstInvalid) {
                if (statusBox) {
                    statusBox.className = 'form-status form-status--error is-visible';
                    statusBox.textContent = 'Please review the highlighted fields before submitting.';
                }
                firstInvalid.focus();
                return;
            }

            const originalLabel = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Recording Inquiry...';
            }

            const senderName = (form.querySelector('[name="name"]') || {}).value || '';
            const subjectVal = (form.querySelector('[name="subject"], [name="pathway"]') || {}).value || 'Institutional Inquiry';
            const messageVal = (form.querySelector('[name="message"]') || {}).value || '';

            window.setTimeout(() => {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalLabel;
                }
                const mailtoHref = `mailto:info@thegigrad.com?subject=${encodeURIComponent('[GIGRAD Website] ' + subjectVal)}&body=${encodeURIComponent('From: ' + senderName + '\n\n' + messageVal)}`;
                if (statusBox) {
                    statusBox.className = 'form-status form-status--success is-visible';
                    statusBox.innerHTML = `<strong>Thank you${senderName ? ', ' + senderName.replace(/[<>&"]/g, '') : ''}.</strong> Your correspondence has been recorded for the GIGRAD Secretariat. For urgent institutional matters, you may also <a href="${mailtoHref}" style="text-decoration:underline;font-weight:600;">dispatch directly via email to info@thegigrad.com</a>.`;
                }
                form.reset();
            }, 650);
        });
    });

    /* Footer Institutional Updates Subscription */
    document.querySelectorAll('[data-newsletter-form]').forEach((nForm) => {
        const input = nForm.querySelector('input[type="email"]');
        const feedback = nForm.parentElement.querySelector('[data-newsletter-feedback]');
        nForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!input || !feedback) return;
            const val = input.value.trim();
            if (!emailPattern.test(val)) {
                feedback.style.color = '#F3B3B6';
                feedback.textContent = 'Please enter a valid email address.';
                input.focus();
                return;
            }
            feedback.style.color = '#6E9440';
            feedback.textContent = 'Subscribed. You will receive GIGRAD briefings and activity dispatches.';
            nForm.reset();
        });
    });

    /* ---------- 8. Restrained Editorial Scroll Reveal ---------- */
    const revealTargets = document.querySelectorAll('[data-reveal]');
    if (revealTargets.length) {
        if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
            revealTargets.forEach((el) => el.classList.add('is-revealed'));
        } else {
            const revealObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-revealed');
                        obs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

            revealTargets.forEach((el) => revealObserver.observe(el));
        }
    }

    /* ---------- Scroll Progress Indicator ---------- */
    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    document.body.appendChild(progressBar);

    function updateScrollProgress() {
        const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = height ? (winScroll / height) * 100 : 0;
        progressBar.style.width = `${scrolled}%`;
    }
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();

    /* ---------- Back to Top ---------- */
    const backToTop = document.createElement('button');
    backToTop.className = 'back-to-top';
    backToTop.setAttribute('aria-label', 'Back to top');
    backToTop.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 4L10 16M10 16L6 12M10 16L14 12"/></svg>';
    document.body.appendChild(backToTop);

    let scrollTicking = false;
    function updateBackToTopVisibility() {
        const y = window.scrollY;
        if (y > 300) {
            backToTop.classList.add('is-visible');
        } else {
            backToTop.classList.remove('is-visible');
        }
        scrollTicking = false;
    }
    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            window.requestAnimationFrame(updateBackToTopVisibility);
            scrollTicking = true;
        }
    }, { passive: true });

    backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
})();
