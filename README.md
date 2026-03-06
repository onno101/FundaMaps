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

The privacy policy can be found on https://onno101.github.io/FundaMaps/
