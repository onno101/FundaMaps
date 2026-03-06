# Funda FML Downloader

Download Floorplanner (`.fml`) files from Funda.nl listing pages for import into [Floorplanner](https://floorplanner.com).

## Chrome Extension (recommended)

The Chrome extension works while you browse Funda—no CAPTCHA issues.

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle top-right)
3. Click **Load unpacked**
4. Select the `extension` folder in this project

When you open a Funda listing that has a floorplan, a badge appears on the extension icon. Click the icon to download the `.fml` file.

## Python script

```bash
python download_fml.py https://www.funda.nl/koop/amsterdam/huis-123456/
```

**Note:** Funda may show a CAPTCHA for automated requests. The Chrome extension avoids this by running in your browser.

## Privacy policy (GitHub Pages)

The privacy policy is in `docs/index.html`. To publish it:

1. Create a GitHub repo and push this project.
2. Go to **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**.
4. Select the `main` branch and `/docs` folder, then **Save**.

The policy will be at `https://<username>.github.io/<repo-name>/`. Use this URL in the Chrome Web Store privacy policy field.

## Publishing to Chrome Web Store

1. Run `python create_icons.py` in the `extension` folder to regenerate icons (requires Pillow).
2. Create the ZIP: from the `extension` folder run `zip -r ../funda-fml-downloader.zip manifest.json background.js content.js inject.js icons/`
3. Upload `funda-fml-downloader.zip` at [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
