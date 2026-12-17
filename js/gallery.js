
// ============================================================
// PORTFOLIO IMAGE GALLERY
// ============================================================
//
// I use this script across the homepage and all project pages
// so that I only have to maintain one image viewer.
//
// The viewer allows visitors to:
// - Click on a gallery image to enlarge it
// - Zoom in on CAD models and engineering drawings
// - Move between images without leaving the viewer
// - Read the original image captions
// - Navigate using their keyboard
// - Close the viewer and return to the original image
//
// The appearance of the viewer is controlled in css/style.css.
// This file handles its functionality and user interactions.
//
// ============================================================


// Keep everything inside this function so the variables do not
// interfere with other JavaScript that I might add later.
(() => {

    // --------------------------------------------------------
    // 1. FIND THE IMAGES THAT SHOULD BE CLICKABLE
    // --------------------------------------------------------

    // Only select images that belong to an actual gallery.
    //
    // .proj .figs:
    // Images on individual engineering project pages.
    //
    // #lab .figs:
    // Laboratory photographs on the homepage.
    //
    // #design-gallery .figs:
    // CAD models and engineering drawings on the homepage.
    //
    // I intentionally leave the headshot and homepage project
    // thumbnails alone. Project thumbnails already link to
    // their corresponding project pages.

    const images = [
        ...document.querySelectorAll(
            '.proj .figs img, ' +
            '#lab .figs img, ' +
            '#design-gallery .figs img'
        )
    ];

    // There is no reason to create an image viewer if the
    // current page does not contain any gallery images.
    if (!images.length) return;


    // --------------------------------------------------------
    // 2. CREATE THE IMAGE VIEWER
    // --------------------------------------------------------

    // A native HTML dialog works well here because the browser
    // already handles modal behavior, keyboard focus and Escape.
    //
    // Creating the dialog through JavaScript also means I do
    // not need to copy the viewer's HTML into every project.

    const dialog = document.createElement('dialog');

    // This class connects the dialog to its styles in style.css.
    dialog.className = 'image-viewer';

    // Give the dialog an accessible name for screen readers.
    dialog.setAttribute(
        'aria-label',
        'Enlarged project image'
    );


    // --------------------------------------------------------
    // VIEWER CONTENT AND TOOLBAR
    // --------------------------------------------------------

    // The toolbar contains six controls:
    //
    // prev  = previous image
    // next  = next image
    // out   = decrease zoom
    // in    = increase zoom
    // reset = fit the image back inside the viewer
    // close = close the entire viewer
    //
    // Each button has a data-act attribute that identifies
    // which action it should perform.
    //
    // Keeping the controls together makes it easier to add
    // or rearrange buttons later.

    dialog.innerHTML = `
        <div class="viewer-toolbar">

            <button
                data-act="prev"
                aria-label="Previous image">
                ←
            </button>

            <button
                data-act="next"
                aria-label="Next image">
                →
            </button>

            <button
                data-act="out"
                aria-label="Zoom out">
                −
            </button>

            <button
                data-act="in"
                aria-label="Zoom in">
                +
            </button>

            <button data-act="reset">
                Fit
            </button>

            <button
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
    `;

    // The viewer-stage is the area where the enlarged image
    // appears. Its CSS allows scrolling when an image is
    // larger than the available viewing area.
    //
    // The caption uses aria-live so screen readers can announce
    // updated captions when visitors switch between images.

    document.body.append(dialog);


    // --------------------------------------------------------
    // 3. STORE REFERENCES TO THE VIEWER ELEMENTS
    // --------------------------------------------------------

    // Save these elements once instead of repeatedly searching
    // through the document every time a button is pressed.

    const stage = dialog.querySelector('.viewer-stage');

    const viewerImage = stage.querySelector('img');

    const caption = dialog.querySelector('.viewer-caption');


    // --------------------------------------------------------
    // 4. KEEP TRACK OF THE CURRENT VIEWER STATE
    // --------------------------------------------------------

    // The active group contains images from the same section.
    // For example, opening a lab photo should not also cycle
    // through the engineering drawings on the homepage.
    let group = [];

    // The index identifies the image currently being displayed.
    // JavaScript starts counting at zero, so index 0 is the
    // first image in the active gallery.
    let index = 0;

    // A scale of 1 means the image fits inside the viewer.
    // Larger values represent increasing levels of zoom.
    let scale = 1;

    // Remember which thumbnail opened the viewer so keyboard
    // focus can return to it when the viewer closes.
    let trigger;


    // --------------------------------------------------------
    // 5. FIT AN IMAGE INSIDE THE VIEWER
    // --------------------------------------------------------

    function fit() {

        // Reset any zoom applied to the previous image.
        scale = 1;

        // Recalculate the displayed image dimensions.
        resize();
    }


    // --------------------------------------------------------
    // 6. CALCULATE THE DISPLAYED IMAGE SIZE
    // --------------------------------------------------------

    function resize() {

        // Leave a little space around the image so it does not
        // sit directly against the edges of the viewer.
        const availableWidth = stage.clientWidth - 24;
        const availableHeight = stage.clientHeight - 24;

        // Use the original image dimensions to calculate its
        // aspect ratio. This prevents photographs and drawings
        // from becoming stretched or distorted.
        //
        // The fallback of 1 avoids dividing by zero if the
        // image has not finished loading yet.
        const aspectRatio =
            viewerImage.naturalWidth /
            (viewerImage.naturalHeight || 1);

        // Calculate the width that would allow the image to fit
        // within the available vertical space.
        const widthBasedOnHeight =
            availableHeight * aspectRatio;

        // Choose the smaller width so the image initially fits
        // both horizontally and vertically.
        const fittedWidth = Math.min(
            availableWidth,
            widthBasedOnHeight
        );

        // Apply the current zoom level.
        //
        // Math.max prevents the calculated width from becoming
        // zero or negative during loading or window resizing.
        const displayedWidth = Math.max(
            1,
            fittedWidth * scale
        );

        viewerImage.style.width = displayedWidth + 'px';
    }


    // --------------------------------------------------------
    // 7. DISPLAY THE SELECTED IMAGE
    // --------------------------------------------------------

    function show() {

        // Get the image at the current position in the gallery.
        const item = group[index];

        // Reuse the original image file rather than creating
        // a separate enlarged copy of every photograph.
        viewerImage.src = item.src;

        // Preserve the original alternative text for accessibility.
        viewerImage.alt = item.alt;

        // Look for the caption belonging to this particular
        // image. Each gallery image is contained in a figure.
        const figure = item.closest('figure');

        const originalCaption = figure
            ?.querySelector('figcaption')
            ?.textContent.trim();

        // If the image does not have a figcaption, use its
        // alternative text instead.
        const captionText = originalCaption || item.alt;

        // Add an image counter, such as "2 / 4", so visitors
        // know where they are within the current gallery.
        //
        // Add 1 because the internal index starts at zero.
        caption.textContent =
            captionText +
            ' · ' +
            (index + 1) +
            ' / ' +
            group.length;

        // Each new image should start at its fitted size.
        // This avoids carrying zoom over from another image.
        fit();
    }


    // --------------------------------------------------------
    // 8. HANDLE IMAGE LOADING AND WINDOW RESIZING
    // --------------------------------------------------------

    // The original image dimensions may not be available until
    // the file has loaded. Fit the image again once it is ready.
    viewerImage.addEventListener('load', fit);

    // Recalculate the image size when the browser window changes.
    // This is particularly useful on smaller screens or when
    // a phone is rotated between portrait and landscape.
    window.addEventListener('resize', () => {

        // Only resize the image when the viewer is actually open.
        if (dialog.open) {
            resize();
        }
    });


    // --------------------------------------------------------
    // 9. HANDLE TOOLBAR ACTIONS
    // --------------------------------------------------------

    // All toolbar buttons use this same function.
    // Keeping the actions in one place also allows the keyboard
    // shortcuts to reuse the exact same functionality.

    function action(selectedAction) {

        // CLOSE THE VIEWER
        // The dialog's close event handles the remaining cleanup.
        if (selectedAction === 'close') {
            dialog.close();
        }


        // MOVE TO THE PREVIOUS OR NEXT IMAGE
        if (
            selectedAction === 'prev' ||
            selectedAction === 'next'
        ) {

            // Moving backward subtracts one from the index.
            // Moving forward adds one.
            const direction =
                selectedAction === 'prev' ? -1 : 1;

            // The modulo operator (%) allows the gallery to
            // wrap around instead of stopping at either end.
            //
            // Previous from the first image opens the last image.
            // Next from the last image opens the first image.
            index = (
                index +
                direction +
                group.length
            ) % group.length;

            show();
        }


        // ZOOM IN OR OUT
        if (
            selectedAction === 'in' ||
            selectedAction === 'out'
        ) {

            // Each zoom-in click increases the scale by 40%.
            // Zooming out reverses that same multiplication.
            //
            // This is useful for inspecting small dimensions,
            // annotations and details in engineering drawings.
            const zoomFactor =
                selectedAction === 'in'
                    ? 1.4
                    : 1 / 1.4;

            // Limit zoom to between 1x and 5x the fitted size.
            // Change 5 here if I ever want a higher zoom limit.
            scale = Math.min(
                5,
                Math.max(1, scale * zoomFactor)
            );

            resize();
        }


        // RESET THE IMAGE TO ITS ORIGINAL FITTED SIZE
        if (selectedAction === 'reset') {
            fit();
        }
    }


    // --------------------------------------------------------
    // 10. MAKE EACH GALLERY IMAGE CLICKABLE
    // --------------------------------------------------------

    // Wrap every gallery image in a real HTML button.
    //
    // Using buttons instead of click events directly on images
    // allows visitors to open the viewer using Tab and Enter,
    // even if they are not using a mouse.

    images.forEach(item => {

        const button = document.createElement('button');

        // This class adds the zoom cursor and the small plus
        // symbol defined in the shared stylesheet.
        button.className = 'image-zoom';

        // Prevent the button from accidentally submitting a
        // form if the gallery is placed inside one later.
        button.type = 'button';

        // Describe what the button does to screen readers.
        button.setAttribute(
            'aria-label',
            'Enlarge ' + item.alt
        );

        // Insert the button where the original image was.
        item.before(button);

        // Move the existing image inside the button.
        // The image source, alt text and figure remain intact.
        button.append(item);


        // ----------------------------------------------------
        // OPEN THE VIEWER WHEN A THUMBNAIL IS SELECTED
        // ----------------------------------------------------

        button.addEventListener('click', () => {

            // Save the selected button so focus can be restored
            // after the visitor closes the enlarged image.
            trigger = button;

            // Identify which gallery contains this image.
            //
            // All images on one project page belong to the
            // same group, including separate drawing sections.
            //
            // On the homepage, the lab gallery and design
            // gallery remain separate groups.
            const gallerySelector =
                'main.proj, #lab, #design-gallery';

            const currentGallery =
                item.closest(gallerySelector);

            // Include only images that belong to the same
            // project or homepage gallery.
            group = images.filter(image => {

                return image.closest(gallerySelector) ===
                    currentGallery;
            });

            // Start with the exact image the visitor selected.
            index = group.indexOf(item);

            // Open the dialog as a modal above the webpage.
            dialog.showModal();

            // Prevent the background page from scrolling while
            // the visitor is looking at an enlarged image.
            //
            // The viewer-open class is defined in style.css.
            document.body.classList.add('viewer-open');

            // Display the selected image and its caption.
            show();

            // Move keyboard focus to the close button so the
            // visitor can immediately exit if needed.
            dialog
                .querySelector('[data-act="close"]')
                .focus();
        });
    });


    // --------------------------------------------------------
    // 11. LISTEN FOR TOOLBAR CLICKS
    // --------------------------------------------------------

    // Instead of adding a separate event listener to every
    // toolbar button, listen for clicks on the entire dialog.
    //
    // This approach is called event delegation.

    dialog.addEventListener('click', event => {

        // Check whether the clicked element belongs to one
        // of the buttons with a data-act attribute.
        const button = event.target.closest('[data-act]');

        if (button) {

            // Read the button's assigned action and pass it
            // to the shared action function.
            action(button.dataset.act);

        } else if (event.target === dialog) {

            // Allow visitors to close the viewer by clicking
            // the dialog's outer area.
            dialog.close();
        }
    });


    // --------------------------------------------------------
    // 12. KEYBOARD SHORTCUTS
    // --------------------------------------------------------

    // These shortcuts provide another way to navigate the
    // gallery without having to click the toolbar buttons.
    //
    // Left arrow  = previous image
    // Right arrow = next image
    // Plus        = zoom in
    // Minus       = zoom out
    // Zero        = fit image
    // Escape      = close viewer (native dialog behavior)

    dialog.addEventListener('keydown', event => {

        const keyboardActions = {
            ArrowLeft: 'prev',
            ArrowRight: 'next',
            '+': 'in',
            '-': 'out',
            '0': 'reset'
        };

        const selectedAction = keyboardActions[event.key];

        // Ignore keys that are not assigned to a viewer action.
        if (selectedAction) {

            // Prevent the browser's default behavior for these
            // keys, such as scrolling with the arrow keys.
            event.preventDefault();

            action(selectedAction);
        }
    });


    // --------------------------------------------------------
    // 13. CLEAN UP WHEN THE VIEWER CLOSES
    // --------------------------------------------------------

    // This event runs regardless of how the dialog was closed:
    // the close button, Escape or a click on the outer area.

    dialog.addEventListener('close', () => {

        // Restore normal scrolling on the underlying webpage.
        document.body.classList.remove('viewer-open');

        // Return keyboard focus to the image that originally
        // opened the viewer.
        //
        // Optional chaining prevents an error if no trigger
        // has been assigned.
        trigger?.focus();
    });

})();

