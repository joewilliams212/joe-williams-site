"""Verify existing opportunity navigation without contacting external services."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGES = ("index.html", "home/index.html", "inventor/index.html",
         "author/index.html", "maker/index.html", "panelist/index.html",
         "presenter/index.html")
DEST = "https://source.joewilliams.nyc/"
SELECTOR = f'a[href="{DEST}"]'

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (390, 865, 1280):
        for name in PAGES:
            page = browser.new_page(viewport={"width": width, "height": 844})
            page.route("http**/*", lambda route: route.abort())
            page.goto((ROOT / name).as_uri(), wait_until="domcontentloaded")
            page.evaluate("document.fonts.ready")
            desktop = page.locator(".site-header .wrap > nav")
            mobile = page.locator(".mobile-menu")
            footer = page.locator('footer nav[aria-label="Footer navigation"]')
            for region in (desktop, mobile, footer):
                assert region.locator(SELECTOR).count() == 1, (width, name, "missing or duplicate")
            assert footer.locator(SELECTOR).is_visible(), (width, name, "footer")
            if width <= 864:
                assert not desktop.is_visible() and mobile.is_visible(), (width, name, "mobile state")
                summary = mobile.locator("summary")
                summary.focus()
                summary.press("Enter")
                target = mobile.locator(SELECTOR)
            else:
                assert desktop.is_visible() and not mobile.is_visible(), (width, name, "desktop state")
                target = desktop.locator(SELECTOR)
            assert target.is_visible(), (width, name, "link visibility")
            target.focus()
            assert target.evaluate("(a) => document.activeElement === a"), (width, name, "keyboard focus")
            box = target.bounding_box()
            assert box and box["x"] >= 0 and box["x"] + box["width"] <= width + 1, (width, name, "clipped link", box)
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), (width, name, "horizontal overflow")
            contact = page.locator('nav[aria-label="Contact and social links"] a')
            assert contact.count() == 4, (width, name, "contact navigation")
            assert contact.filter(has_text="Request my CV").count() == 1
            assert contact.filter(has_text="Connect with me on LinkedIn").count() == 1
            page.close()
        print(f"{width}px: 7/7 pages passed")
    browser.close()
