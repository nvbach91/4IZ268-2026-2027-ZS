(() => {
    const showProtectionNotice = (() => {
        const toast = document.createElement('div');
        toast.className = 'protection-toast';
        toast.setAttribute('role', 'status');
        toast.textContent = '© Michal Cukr Photography — Image download is disabled.';
        document.body.appendChild(toast);

        let hideTimer = null;
        return () => {
            toast.classList.add('is-visible');
            if (hideTimer) {
                clearTimeout(hideTimer);
            }
            hideTimer = setTimeout(() => {
                toast.classList.remove('is-visible');
            }, 2400);
        };
    })();

    const allImages = document.querySelectorAll('img');
    allImages.forEach((img) => {
        img.setAttribute('draggable', 'false');
    });

    document.addEventListener('contextmenu', (event) => {
        const target = event.target;
        if (
            target.tagName === 'IMG' ||
            target.closest('.photo-frame') ||
            target.closest('.ba-wrapper') ||
            target.closest('.lightbox-white-frame')
        ) {
            event.preventDefault();
            showProtectionNotice();
        }
    });

    document.addEventListener('dragstart', (event) => {
        if (event.target.tagName === 'IMG') {
            event.preventDefault();
        }
    });

    const comparisonWrapper = document.querySelector('.ba-wrapper');
    if (comparisonWrapper) {
        const beforeLayer = comparisonWrapper.querySelector('.ba-before');
        if (beforeLayer) {
            comparisonWrapper.classList.add('ba-interactive');

            const divider = document.createElement('div');
            divider.className = 'ba-divider';

            const handle = document.createElement('div');
            handle.className = 'ba-handle';
            handle.textContent = '⇄';
            divider.appendChild(handle);

            const rangeInput = document.createElement('input');
            rangeInput.type = 'range';
            rangeInput.className = 'ba-range';
            rangeInput.min = '0';
            rangeInput.max = '100';
            rangeInput.value = '50';
            rangeInput.setAttribute('aria-label', 'Slide to compare unedited RAW and final edited cinematic photo');

            comparisonWrapper.appendChild(divider);
            comparisonWrapper.appendChild(rangeInput);

            const updateComparison = (percent) => {
                const clamped = Math.max(0, Math.min(100, percent));
                const rightClip = 100 - clamped;
                beforeLayer.style.clipPath = `inset(0 ${rightClip}% 0 0)`;
                divider.style.left = `${clamped}%`;
            };

            rangeInput.addEventListener('input', (event) => {
                updateComparison(Number(event.target.value));
            });

            comparisonWrapper.addEventListener('mousemove', (event) => {
                if (event.buttons === 1) {
                    const rect = comparisonWrapper.getBoundingClientRect();
                    const pos = ((event.clientX - rect.left) / rect.width) * 100;
                    rangeInput.value = String(Math.round(pos));
                    updateComparison(pos);
                }
            });
        }
    }

    const photoCards = Array.from(document.querySelectorAll('.photo-card'));
    if (photoCards.length > 0) {
        const overlay = document.createElement('div');
        overlay.className = 'lightbox-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'Enlarged photograph viewer');

        const dialog = document.createElement('div');
        dialog.className = 'lightbox-dialog';

        const whiteFrame = document.createElement('div');
        whiteFrame.className = 'lightbox-white-frame';

        const lightboxImg = document.createElement('img');
        lightboxImg.setAttribute('draggable', 'false');
        lightboxImg.alt = '';
        whiteFrame.appendChild(lightboxImg);

        const captionBar = document.createElement('div');
        captionBar.className = 'lightbox-caption-bar';

        const titleEl = document.createElement('div');
        titleEl.className = 'lightbox-title';

        const controls = document.createElement('div');
        controls.className = 'lightbox-controls';

        const counterEl = document.createElement('span');
        counterEl.className = 'lightbox-counter';

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'lightbox-btn';
        prevBtn.textContent = '← Prev';

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'lightbox-btn';
        nextBtn.textContent = 'Next →';

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'lightbox-btn';
        closeBtn.textContent = 'Close ×';

        controls.appendChild(counterEl);
        controls.appendChild(prevBtn);
        controls.appendChild(nextBtn);
        controls.appendChild(closeBtn);

        captionBar.appendChild(titleEl);
        captionBar.appendChild(controls);

        dialog.appendChild(whiteFrame);
        dialog.appendChild(captionBar);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        let currentIndex = 0;

        const renderLightboxItem = (index) => {
            currentIndex = (index + photoCards.length) % photoCards.length;
            const card = photoCards[currentIndex];
            const img = card.querySelector('img');
            const titleNode = card.querySelector('.photo-title');

            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt;
            titleEl.textContent = titleNode ? titleNode.textContent : img.alt;
            counterEl.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(photoCards.length).padStart(2, '0')}`;
        };

        const openLightbox = (index) => {
            renderLightboxItem(index);
            overlay.classList.add('is-open');
            closeBtn.focus();
        };

        const closeLightbox = () => {
            overlay.classList.remove('is-open');
        };

        photoCards.forEach((card, index) => {
            const frame = card.querySelector('.photo-frame');
            if (frame) {
                frame.addEventListener('click', () => {
                    openLightbox(index);
                });
            }
        });

        prevBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            renderLightboxItem(currentIndex - 1);
        });

        nextBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            renderLightboxItem(currentIndex + 1);
        });

        closeBtn.addEventListener('click', closeLightbox);

        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) {
                closeLightbox();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (!overlay.classList.contains('is-open')) {
                return;
            }
            if (event.key === 'Escape') {
                closeLightbox();
            } else if (event.key === 'ArrowLeft') {
                renderLightboxItem(currentIndex - 1);
            } else if (event.key === 'ArrowRight') {
                renderLightboxItem(currentIndex + 1);
            }
        });
    }
})();