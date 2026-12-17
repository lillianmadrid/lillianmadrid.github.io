
// ============================================================
// LILLIAN MADRID — ENGINEERING PORTFOLIO
// Shared image gallery and zoom viewer
//
// This script handles the enlarged images on:
//   1. Individual engineering project pages
//   2. The homepage Design Gallery
//   3. The homepage In the Lab section
//
// Keeping everything in one JavaScript file makes it easier
// to update the viewer without editing every project page.
// ============================================================

(() => {

    // --------------------------------------------------------
    // 1. FIND THE GALLERY IMAGES
    // --------------------------------------------------------

    // Only select images that belong to the actual galleries.
    // The homepage project cards and headshot are intentionally
    // excluded because they serve a different purpose.

    const images = [
        ...document.querySelectorAll(
            '.proj .figs img, #lab .figs img, #design-gallery .figs img'
        )
    ];

    // If a page does not contain a gallery, there is no reason
    // to create an image viewer or attach extra event listeners.

    if (!images.length) return;


    // --------------------------------------------------------
    // 2. ZOOM SETTINGS
    // --------------------------------------------------------

    // 100% represents the image fitted inside the viewer.
    // It does not necessarily represent its original pixel size.
    //
    // I chose 500% as the maximum so visitors can inspect small
    // details in CAD drawings, graphs and engineering figures.

    const MIN_ZOOM = 100;
    const MAX_ZOOM = 500;
    const ZOOM_STEP = 25;


    // --------------------------------------------------------
    // 3. CREATE THE IMAGE VIEWER
    // --------------------------------------------------------

    // Instead of adding the same viewer HTML to every page,
    // create it once whenever this script loads.
    //
    // A native dialog also provides built-in support for
    // keyboard focus and closing the viewer with Escape.

    const dialog = document.createElement('dialog');

    dialog.className = 'image-viewer';

    dialog.setAttribute(
        'aria-label',
        'Enlarged gallery image'
    );

    // The toolbar contains both image navigation and zoom
    // controls. The slider and number input will stay in sync
    // regardless of which control the visitor uses.

    dialog.innerHTML = `
        <div class="viewer-toolbar">

            <button
                type="button"
                data-act="prev"
                aria-label="Previous image">
                ←
            </button>

            <button
                type="button"
                data-act="next"
                aria-label="Next image">
                →
            </button>

            <button
                type="button"
                data-act="out"
                aria-label="Zoom out">
                −
            </button>

            <div class="viewer-zoom-controls">

                <input
                    class="zoom-slider"
                    type="range"
                    min="${MIN_ZOOM}"
                    max="${MAX_ZOOM}"
                    step="5"
                    value="100"
                    aria-label="Image zoom percentage"
                >

                <div class="zoom-percentage">

                    <input
                        class="zoom-number"
                        type="number"
                        min="${MIN_ZOOM}"
                        max="${MAX_ZOOM}"
                        step="5"
                        value="100"
                        aria-label="Enter zoom percentage"
                    >

                    <span>%</span>

                </div>

            </div>

            <button
                type="button"
                data-act="in"
                aria-label="Zoom in">
                +
            </button>

            <button
                type="button"
                data-act="reset"
                aria-label="Fit image to viewer">
                Fit
            </button>

            <button
                type="button"
                data-act="close"
                aria-label="Close image">
                ✕
            </button>

        </div>

        <div class="viewer-stage">
            <img alt="">
        </div>

        <p
            class="viewer-caption"
            aria-live="polite">
        </p>

        <p class="viewer-help">
            Drag the slider or enter a zoom percentage.
            Scroll over the image to zoom.
            Press Esc to close.
        </p>
    `;

    // Add the finished viewer to the page.
    // It remains hidden until showModal() is called.

    document.body.append(dialog);


    // --------------------------------------------------------
    // 4. STORE REFERENCES TO THE VIEWER ELEMENTS
    // --------------------------------------------------------

    // Store these elements once so we do not have to search
    // through the HTML every time the zoom level changes.

    const stage = dialog.querySelector('.viewer-stage');
    const viewerImage = stage.querySelector('img');

    const caption = dialog.querySelector('.viewer-caption');

    const zoomSlider = dialog.querySelector('.zoom-slider');
    const zoomNumber = dialog.querySelector('.zoom-number');

    const previousButton = dialog.querySelector(
        '[data-act="prev"]'
    );

    const nextButton = dialog.querySelector(
        '[data-act="next"]'
    );

    const closeButton = dialog.querySelector(
        '[data-act="close"]'
    );


    // --------------------------------------------------------
    // 5. KEEP TRACK OF THE CURRENT IMAGE
    // --------------------------------------------------------

    // The group contains images from the current project
    // or homepage gallery, rather than the entire website.

    let group = [];

    // JavaScript arrays start at zero, so index 0 is the
    // first image in the current gallery.

    let index = 0;

    // Every newly opened image starts at the fitted size.

    let zoom = MIN_ZOOM;

    // Remember which thumbnail opened the viewer so keyboard
    // focus can return to that exact image when it closes.

    let trigger = null;


    // --------------------------------------------------------
    // 6. CALCULATE THE FITTED IMAGE SIZE
    // --------------------------------------------------------

    function resizeImage() {

        // Wait until the image has loaded before trying to
        // calculate its dimensions.

        if (!viewerImage.naturalWidth ||
            !viewerImage.naturalHeight) {
            return;
        }

        // Leave a small amount of breathing room between
        // the image and the edges of the viewing area.

        const availableWidth = Math.max(
            1,
            stage.clientWidth - 24
        );

        const availableHeight = Math.max(
            1,
            stage.clientHeight - 24
        );

        // Preserve the original width-to-height ratio.
        // This prevents engineering drawings from becoming
        // stretched or distorted when enlarged.

        const aspectRatio =
            viewerImage.naturalWidth /
            viewerImage.naturalHeight;

        // Choose the smaller of the two possible widths
        // so the complete image fits at 100% zoom.

        const fittedWidth = Math.min(
            availableWidth,
            availableHeight * aspectRatio
        );

        // Convert the percentage into a scale multiplier.
        // For example, 200% is twice the fitted width.

        const displayedWidth =
            fittedWidth * (zoom / 100);

        viewerImage.style.width =
            `${displayedWidth}px`;

        viewerImage.style.height = 'auto';
    }


    // --------------------------------------------------------
    // 7. UPDATE THE ZOOM LEVEL
    // --------------------------------------------------------

    function setZoom(value) {

        // Convert the input into a number because HTML input
        // elements normally return their values as strings.

        const requestedZoom = Number(value);

        // Ignore invalid values instead of breaking the viewer.

        if (!Number.isFinite(requestedZoom)) return;

        // Prevent the visitor from zooming below 100%
        // or above the maximum supported percentage.

        zoom = Math.round(
            Math.min(
                MAX_ZOOM,
                Math.max(MIN_ZOOM, requestedZoom)
            )
        );

        // Remember the approximate center of the current view.
        // This helps the image stay in a similar position
        // when the visitor changes its magnification.

        const centerX =
            (stage.scrollLeft + stage.clientWidth / 2) /
            Math.max(stage.scrollWidth, 1);

        const centerY =
            (stage.scrollTop + stage.clientHeight / 2) /
            Math.max(stage.scrollHeight, 1);

        // Update both controls so they always display
        // the same percentage.

        zoomSlider.value = zoom;
        zoomNumber.value = zoom;

        resizeImage();

        // Restore the approximate viewing position after
        // the image has changed size.

        stage.scrollLeft =
            centerX * stage.scrollWidth -
            stage.clientWidth / 2;

        stage.scrollTop =
            centerY * stage.scrollHeight -
            stage.clientHeight / 2;
    }


    // --------------------------------------------------------
    // 8. RESET THE IMAGE TO ITS FITTED SIZE
    // --------------------------------------------------------

    function fitImage() {

        setZoom(MIN_ZOOM);

        // Reset scrolling so the visitor sees the full image
        // instead of remaining in a previously enlarged area.

        stage.scrollLeft = 0;
        stage.scrollTop = 0;
    }


    // --------------------------------------------------------
    // 9. DISPLAY THE SELECTED IMAGE
    // --------------------------------------------------------

    function showImage() {

        const item = group[index];

        if (!item) return;

        // Reuse the original image file and its alternative
        // text instead of creating duplicate image assets.

        viewerImage.src = item.currentSrc || item.src;
        viewerImage.alt = item.alt;

        // Use the original figure caption whenever possible.
        // If there is no caption, use the image's alt text.

        const originalCaption = item
            .closest('figure')
            ?.querySelector('figcaption')
            ?.textContent.trim();

        const imageDescription =
            originalCaption || item.alt || 'Gallery image';

        // Include the image number so visitors know where
        // they are within the current gallery.

        caption.textContent =
            `${imageDescription} · ${index + 1} / ${group.length}`;

        // Navigation is unnecessary for single-image galleries.

        previousButton.disabled = group.length <= 1;
        nextButton.disabled = group.length <= 1;

        // Each new image should start at its fitted size,
        // even if the previous image was highly magnified.

        fitImage();
    }


    // Recalculate the fitted size once the image finishes
    // loading and its original dimensions become available.

    viewerImage.addEventListener('load', fitImage);

    // Keep the image responsive if the browser window changes
    // size or a visitor rotates their phone.

    window.addEventListener('resize', () => {

        if (dialog.open) {
            resizeImage();
        }

    });


    // --------------------------------------------------------
    // 10. CONNECT THE SLIDER AND NUMBER INPUT
    // --------------------------------------------------------

    // The input event fires continuously while the slider
    // moves, giving the visitor a live zoom preview.

    zoomSlider.addEventListener('input', () => {

        setZoom(zoomSlider.value);

    });

    // Wait until the visitor finishes typing a percentage
    // before applying it. This makes entering numbers like
    // 250 easier without immediately resetting partial input.

    zoomNumber.addEventListener('change', () => {

        if (zoomNumber.value.trim() === '') {
            zoomNumber.value = zoom;
            return;
        }

        setZoom(zoomNumber.value);

    });

    // Allow Enter to confirm a manually entered percentage.

    zoomNumber.addEventListener('keydown', event => {

        if (event.key === 'Enter') {

            event.preventDefault();

            if (zoomNumber.value.trim() !== '') {
                setZoom(zoomNumber.value);
            }

            zoomNumber.blur();
        }

    });


    // --------------------------------------------------------
    // 11. MOUSE-WHEEL ZOOM
    // --------------------------------------------------------

    // Scrolling upward over the image increases magnification.
    // Scrolling downward decreases it.
    //
    // Shift + scroll retains normal browser scrolling, which
    // is useful when moving around a highly enlarged drawing.

    stage.addEventListener('wheel', event => {

        if (!dialog.open || event.shiftKey) return;

        // Prevent the default scrolling behavior because
        // this particular wheel movement controls zoom.

        event.preventDefault();

        const direction = event.deltaY < 0 ? 1 : -1;

        setZoom(zoom + direction * 10);

    }, { passive: false });


    // --------------------------------------------------------
    // 12. HANDLE TOOLBAR BUTTONS
    // --------------------------------------------------------

    // Keep all toolbar actions in one function.
    // The keyboard shortcuts can reuse this same function
    // rather than repeating the zoom and navigation logic.

    function handleAction(action) {

        switch (action) {

            case 'close':

                dialog.close();
                break;

            case 'prev':

                if (group.length > 1) {

                    // Adding the group length prevents
                    // negative array indices.

                    index =
                        (index - 1 + group.length) %
                        group.length;

                    showImage();
                }

                break;

            case 'next':

                if (group.length > 1) {

                    // Return to the first image after
                    // reaching the end of the gallery.

                    index =
                        (index + 1) % group.length;

                    showImage();
                }

                break;

            case 'in':

                setZoom(zoom + ZOOM_STEP);
                break;

            case 'out':

                setZoom(zoom - ZOOM_STEP);
                break;

            case 'reset':

                fitImage();
                break;
        }
    }


    // --------------------------------------------------------
    // 13. MAKE THE ORIGINAL GALLERY IMAGES CLICKABLE
    // --------------------------------------------------------

    images.forEach(item => {

        // Wrap each thumbnail in a real button rather than
        // attaching a click event directly to the image.
        //
        // This allows visitors using a keyboard to reach
        // the image and open it with Enter or Space.

        const button = document.createElement('button');

        button.className = 'image-zoom';
        button.type = 'button';

        button.setAttribute(
            'aria-label',
            `Enlarge ${item.alt || 'gallery image'}`
        );

        // Move the existing image inside the new button.
        // The original figure caption remains untouched.

        item.before(button);
        button.append(item);

        button.addEventListener('click', () => {

            trigger = button;

            // Identify which gallery the selected image
            // belongs to.

            const currentGallery = item.closest(
                'main.proj, #lab, #design-gallery'
            );

            // Only include images from that gallery.
            // This prevents the lab gallery from mixing
            // with the CAD gallery on the homepage.

            group = images.filter(image => {

                return image.closest(
                    'main.proj, #lab, #design-gallery'
                ) === currentGallery;

            });

            index = group.indexOf(item);

            // Open the viewer before calculating image sizes
            // so its available dimensions can be measured.

            dialog.showModal();

            // Stop the page behind the viewer from scrolling.

            document.body.classList.add('viewer-open');

            showImage();

            // Give keyboard users an obvious starting point.

            closeButton.focus();
        });

    });


    // --------------------------------------------------------
    // 14. LISTEN FOR TOOLBAR CLICKS
    // --------------------------------------------------------

    dialog.addEventListener('click', event => {

        const button = event.target.closest('[data-act]');

        if (button) {

            handleAction(button.dataset.act);

        } else if (event.target === dialog) {

            // Clicking the backdrop closes the viewer.

            dialog.close();
        }

    });


    // --------------------------------------------------------
    // 15. KEYBOARD SHORTCUTS
    // --------------------------------------------------------

    dialog.addEventListener('keydown', event => {

        // Do not intercept the arrow keys while someone
        // is editing the percentage or using the slider.

        if (event.target instanceof HTMLInputElement) {
            return;
        }

        const shortcuts = {

            ArrowLeft: 'prev',
            ArrowRight: 'next',
            '+': 'in',
            '=': 'in',
            '-': 'out',
            '0': 'reset'

        };

        const action = shortcuts[event.key];

        if (action) {

            event.preventDefault();
            handleAction(action);

        }

        // Escape is already handled by the native dialog,
        // so there is no need to implement it again.

    });


    // --------------------------------------------------------
    // 16. CLEAN UP WHEN THE VIEWER CLOSES
    // --------------------------------------------------------

    dialog.addEventListener('close', () => {

        // Restore normal scrolling on the original page.

        document.body.classList.remove('viewer-open');

        // Return keyboard focus to the thumbnail that
        // originally opened the viewer.

        trigger?.focus();

    });

})();
