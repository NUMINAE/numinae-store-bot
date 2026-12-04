"""Walk through the Mini App demo (docs/) in a phone-sized browser.

Covers browsing, the product page, the cart, the demo checkout, My Library and
the owner view, in dark and light. Fails on any JavaScript error or a missing
step, and saves a screenshot of each screen.

    pip install playwright && python -m playwright install chromium
    python scripts/check_miniapp.py docs miniapp-shots
"""

import os
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

DOCS = Path(sys.argv[1]).resolve()
SHOTS = Path(sys.argv[2]).resolve()
SHOTS.mkdir(exist_ok=True, parents=True)
FIXED = sys.argv[3] if len(sys.argv) > 3 else "2026-12-04T13:20:00"
TYPES = {
    "html": "text/html",
    "css": "text/css",
    "js": "application/javascript",
    "svg": "image/svg+xml",
    "woff2": "font/woff2",
}
JS = {"content-type": "application/javascript"}


def serve(route):
    rest = route.request.url.split("example.test/", 1)[1]
    path = rest.split("?")[0].split("#")[0] or "index.html"
    f = DOCS / path
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": TYPES[f.suffix[1:]]})


errors = []


def page_for(b, scheme, query=""):
    ctx = b.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        color_scheme=scheme,
        has_touch=True,
    )
    # The Telegram script is replaced by an empty one: outside Telegram the app runs on its own.
    ctx.route("https://telegram.org/**", lambda r: r.fulfill(status=200, body="", headers=JS))
    ctx.route("https://example.test/**", serve)
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: m.type == "error" and errors.append(m.text))
    p.clock.install(time=FIXED)
    p.goto("https://example.test/" + query)
    return p


def shot(p, name):
    p.wait_for_timeout(350)
    p.screenshot(path=str(SHOTS / f"{name}.png"))


def tab(p, name):
    p.locator(f'.nav [data-tab="{name}"]').click()


def walk(b, scheme):
    p = page_for(b, scheme)
    expect(p.get_by_text("All products")).to_be_visible()
    expect(p.locator(".card")).to_have_count(7)
    shot(p, f"{scheme}-01-shop")

    p.get_by_role("button", name="Developer & Design").click()
    expect(p.locator(".card")).to_have_count(3)
    p.get_by_role("button", name="Orbit Icons Pro", exact=True).click()
    expect(p.get_by_role("heading", name="Orbit Icons Pro")).to_be_visible()
    p.get_by_role("radio", name="Commercial").click()
    p.get_by_role("button", name="One more").click()
    expect(p.locator("[data-addcart]")).to_have_text("Add to cart · ★ 400")
    shot(p, f"{scheme}-02-product")
    p.locator("[data-addcart]").click()

    expect(p.get_by_role("heading", name="Cart")).to_be_visible()
    tab(p, "shop")
    p.get_by_role("button", name="All", exact=True).click()
    p.get_by_role("button", name="Add Neon Portrait Prompt Pack to cart").click()
    # A link item only goes in once, so the second tap adds nothing.
    p.get_by_role("button", name="Add Neon Portrait Prompt Pack to cart").click()
    expect(p.locator(".nav .bd")).to_have_text("3")
    tab(p, "cart")
    expect(p.locator("[data-checkout]")).to_have_text("Checkout · ★ 475")
    shot(p, f"{scheme}-03-cart")

    p.locator("[data-checkout]").click()
    expect(p.get_by_text("Demo — no real Stars are charged")).to_be_visible()
    shot(p, f"{scheme}-04-checkout")
    p.get_by_role("button", name="Pay ★ 475 (demo)").click()
    expect(p.get_by_role("heading", name="Paid · Order #28")).to_be_visible()
    shot(p, f"{scheme}-05-paid")
    p.get_by_role("button", name="Open My Library").click()

    expect(p.locator(".items .li")).to_have_count(3)  # two keys and one link
    expect(p.locator(".items .key")).to_have_count(2)
    shot(p, f"{scheme}-06-library")
    p.locator(".items .li").first.click()
    expect(p.locator(".sheet")).to_be_visible()
    p.locator("[data-close]").first.click()

    tab(p, "owner")
    expect(p.get_by_text("Owner view · sample data")).to_be_visible()
    expect(p.locator(".ord").first).to_contain_text("#28")
    shot(p, f"{scheme}-07-owner")
    p.locator(".ord").first.click()
    p.get_by_role("button", name="Refund (demo)").click()
    expect(p.locator(".ord").first).to_contain_text("Refunded")
    tab(p, "library")
    expect(p.get_by_text("Nothing here yet")).to_be_visible()
    tab(p, "owner")
    p.get_by_role("button", name="Reset the demo").click()
    expect(p.locator(".ord").first).not_to_contain_text("#28")
    p.context.close()

    # Opened from the bot with ?startapp=owner, it starts on the owner view.
    p = page_for(b, scheme, "?startapp=owner")
    expect(p.get_by_text("Owner view · sample data")).to_be_visible()
    p.context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
    for scheme in ("dark", "light"):
        walk(browser, scheme)
    browser.close()

if errors:
    print("JavaScript errors:\n" + "\n".join(errors))
    sys.exit(1)
print(f"Mini App walk-through passed in dark and light. Screenshots in {SHOTS}")
