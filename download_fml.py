#!/usr/bin/env python3
"""
Download FML (Floorplanner) files from Funda.nl listing pages.
Usage: python download_fml.py <funda_url>
"""

import argparse
import re
import sys
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
TIMEOUT = 30


def parse_args():
    parser = argparse.ArgumentParser(
        description="Download FML floorplan file from a Funda.nl listing URL."
    )
    parser.add_argument(
        "funda_url",
        help="Full Funda listing URL (e.g. https://www.funda.nl/koop/amsterdam/huis-123456/)",
    )
    return parser.parse_args()


def fetch_html(url: str) -> str:
    req = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=TIMEOUT) as resp:
        return resp.read().decode("utf-8", errors="replace")


def extract_fml_url(html: str, base_url: str) -> str | None:
    # Match data-plattegrond-src on the floorplan container (same as browser extensions)
    pattern = r'data-plattegrond-src\s*=\s*["\']([^"\']+)["\']'
    match = re.search(pattern, html)
    if not match:
        return None
    fml_url = match.group(1).strip()
    if not fml_url or ".fml" not in fml_url.lower():
        return None
    return urljoin(base_url, fml_url)


def derive_filename(funda_url: str) -> str:
    parsed = urlparse(funda_url)
    path = parsed.path.rstrip("/")
    slug = path.split("/")[-1] if path else "floorplan"
    if not slug:
        slug = "floorplan"
    return f"{slug}.fml"


def download_fml(fml_url: str) -> bytes:
    req = Request(fml_url, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=TIMEOUT) as resp:
        return resp.read()


def main():
    args = parse_args()
    funda_url = args.funda_url.strip()

    if not funda_url.startswith(("http://", "https://")):
        print("Error: URL must start with http:// or https://", file=sys.stderr)
        sys.exit(1)

    if "funda.nl" not in funda_url.lower():
        print("Error: URL must be a Funda.nl listing page", file=sys.stderr)
        sys.exit(1)

    try:
        html = fetch_html(funda_url)
    except HTTPError as e:
        print(f"Error: HTTP {e.code} when fetching listing page", file=sys.stderr)
        sys.exit(1)
    except URLError as e:
        print(f"Error: Could not reach URL: {e.reason}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)

    fml_url = extract_fml_url(html, funda_url)
    if not fml_url:
        print("Error: No floorplan (FML) found on this listing page", file=sys.stderr)
        sys.exit(1)

    try:
        content = download_fml(fml_url)
    except HTTPError as e:
        print(f"Error: HTTP {e.code} when downloading FML file", file=sys.stderr)
        sys.exit(1)
    except URLError as e:
        print(f"Error: Could not download FML: {e.reason}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)

    filename = derive_filename(funda_url)
    with open(filename, "wb") as f:
        f.write(content)

    print(f"Saved: {filename}")


if __name__ == "__main__":
    main()
