# Phone Number Click-To-Call Extension

A lightweight Chrome extension that scans webpages for phone numbers and turns them into clickable `tel:` links so macOS FaceTime (or your default calling app) can dial them directly.

## Features
- Detects common US and international phone number formats, including optional extensions (ext/x).
- Converts detected numbers into clickable anchors without altering existing links or editable fields.
- Watches for dynamically added content and linkifies new numbers automatically.

## Local Testing
1. Open Chrome and go to `chrome://extensions/`.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Choose **Load unpacked** and select the `extension` directory in this repository.
4. Visit any webpage; phone numbers should now appear as clickable links. Click to launch FaceTime or your configured calling application.

## Publishing to the Chrome Web Store
1. Zip the contents of the `extension` directory (the manifest, content script, and icons). The `extension` folder should be the root of the archive.
2. Prepare your listing assets:
   - `extension/icons/icon_128.png` for the required store icon.
   - Optional: capture at least one 1280×800 screenshot of the extension in action.
3. Copy the text from `store-listing/short_description.txt`, `store-listing/description.txt`, and `store-listing/release_notes.md` into the corresponding fields in the Chrome Web Store Developer Dashboard.
4. Upload `PRIVACY.md` content (or link to it) for the Privacy section.
5. Complete the remaining form fields in the dashboard (category, region availability, contact email) and submit for review.

## Development Notes
- The logic lives in `extension/content.js`; adjust the `PHONE_REGEX` if you need to broaden or narrow the detection rules.
- Chrome caches content scripts per tab. After making changes, reload the extension and refresh open tabs to see updates.

## Known Limitations
- Very short numerical strings (fewer than seven digits) are ignored to avoid false positives.
- Pages that use custom font rendering or canvas-based text will not be processed.
