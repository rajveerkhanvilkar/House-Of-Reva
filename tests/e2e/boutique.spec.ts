import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 780 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

test.describe("HOUSE OF REVA — Cinematic Intro, Scroll Lock & Security", () => {
  test("locks wheel, touch, & keyboard scrolling during intro and unlocks strictly upon completion", async ({
    page,
  }, testInfo) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // 1. Intro appears immediately and locks scroll
    const intro = page.getByTestId("cinematic-intro");
    await expect(intro).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBe("true");

    // Verify authentic logo loaded properly with 1:1 aspect ratio
    const logoLoaded = await page.evaluate(() => {
      const img = document.querySelector('img[src="/brand/logo.png"]') as HTMLImageElement | null;
      return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalWidth === img.naturalHeight);
    });
    expect(logoLoaded).toBe(true);

    // 2. Immediately verify wheel, touchmove, and keyboard scroll stay locked while intro runs
    await page.mouse.wheel(0, 800);
    await page.keyboard.press("PageDown");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");

    await page.evaluate(() => {
      const el = document.querySelector('[data-testid="cinematic-intro"]') || document.body;
      const touchStart = new TouchEvent("touchstart", { cancelable: true, bubbles: true });
      const touchMove = new TouchEvent("touchmove", { cancelable: true, bubbles: true });
      el.dispatchEvent(touchStart);
      el.dispatchEvent(touchMove);
    });

    const lockedScrollY = await page.evaluate(() => window.scrollY);
    expect(lockedScrollY).toBe(0);

    // Capture desktop intro reveal screenshot while crest is revealing
    if (testInfo.project.name === "chrome-desktop") {
      await page.waitForTimeout(900);
      const outDir = path.resolve(process.cwd(), "test-results/visual-audit");
      fs.mkdirSync(outDir, { recursive: true });
      await page.screenshot({ path: path.join(outDir, "desktop-intro.png") });
    }

    // 3. Wait for cinematic intro completion -> scroll unlocks cleanly
    await expect(intro).toBeHidden({ timeout: 12_000 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBeNull();

    // Verify normal scrolling works once unlocked
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
    const unlockedScrollY = await page.evaluate(() => window.scrollY);
    expect(unlockedScrollY).toBeGreaterThan(200);

    // 4. Reload within same session skips intro and allows immediate scrolling
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByTestId("cinematic-intro")).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBeNull();

    // 5. Replay Brand Intro button brings back intro & scroll lock cleanly
    await page.getByRole("button", { name: /Replay Brand Intro/i }).click();
    await expect(page.getByTestId("cinematic-intro")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBe("true");
    await expect(page.getByTestId("cinematic-intro")).toBeHidden({ timeout: 12_000 });
  });

  test("respects prefers-reduced-motion and still unlocks scrolling", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const intro = page.getByTestId("cinematic-intro");
    await expect(intro).toBeVisible();
    await expect(intro).toBeHidden({ timeout: 6_000 });

    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBeNull();
  });

  test("hides admin routes publicly and enforces server-side admin protection", async ({
    page,
    request,
  }, testInfo) => {
    await page.addInitScript(() => window.sessionStorage.setItem("hor_intro_seen", "1"));
    await page.goto("/", { waitUntil: "networkidle" });

    // Verify SVG optical refraction filters exist in DOM
    expect(await page.locator("#reva-lens-pill").count()).toBe(1);
    expect(await page.locator("#reva-lens-card").count()).toBe(1);

    // Verify Hero headline uses identical font/weight/style on both lines (no italic diff)
    const headlineStyles = await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('[data-testid="hero-headline"] span'));
      return spans.map((el) => {
        const cs = window.getComputedStyle(el);
        return { fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle };
      });
    });
    expect(headlineStyles).toHaveLength(2);
    expect(headlineStyles[0]).toEqual(headlineStyles[1]);
    expect(headlineStyles[0].fontStyle).toBe("normal");

    // Verify custom LiquidGlassSelect sort dropdown opens, selects, and updates UI
    expect(await page.locator("select").count()).toBe(0);
    const sortBtn = page.getByRole("button", { name: /Sort products by price or arrival/i });
    await sortBtn.scrollIntoViewIfNeeded();
    await sortBtn.click();
    const listbox = page.getByRole("listbox", { name: /Sort products by price or arrival/i });
    await expect(listbox).toBeVisible();
    if (testInfo.project.name === "chrome-desktop") {
      await page.waitForTimeout(300);
      const outDir = path.resolve(process.cwd(), "test-results/visual-audit");
      fs.mkdirSync(outDir, { recursive: true });
      await page.screenshot({ path: path.join(outDir, "liquid-dropdown-open.png") });
    }
    await page.getByRole("option", { name: "Price: Low to High" }).click();
    await expect(listbox).toBeHidden();
    await expect(sortBtn).toContainText("Price: Low to High");

    // Verify Kurtis and Co-ord Sets appear cleanly inside the Category dropdown list
    const catFilterBtn = page.getByRole("button", { name: /Filter dresses by category/i });
    await catFilterBtn.scrollIntoViewIfNeeded();
    await catFilterBtn.click();
    await expect(page.getByRole("option", { name: /^Kurtis$/i })).toBeVisible();
    await expect(page.getByRole("option", { name: /^Co-ord Sets$/i })).toBeVisible();
    await page.keyboard.press("Escape");

    // Verify Pune, Tanushree Jadhav, new email & GPay 8805084949 payment option in Concierge section
    const contactSection = page.locator("#contact");
    await contactSection.scrollIntoViewIfNeeded();
    await expect(contactSection.getByText(/Tanushree Jadhav/i)).toBeVisible();
    await expect(contactSection.getByText(/\+91 94228 86494/).first()).toBeVisible();
    await expect(contactSection.getByText("tanushreerjadhav15@gmail.com")).toBeVisible();
    await expect(contactSection.getByText(/Pune/i).first()).toBeVisible();

    const gpayBtn = contactSection.getByRole("button", { name: /Pay with GPay.*8805084949/i });
    await expect(gpayBtn).toBeVisible();
    await gpayBtn.click();

    const gpayDialog = page.getByRole("dialog", { name: /Google Pay Direct Payment/i });
    await expect(gpayDialog).toBeVisible({ timeout: 3000 });
    const isAndroidMobile = testInfo.project.name === "chrome-mobile-touch";
    await expect(gpayDialog.getByTestId("gpay-direct-link")).toHaveAttribute(
      "href",
      isAndroidMobile
        ? /intent:\/\/pay\?pa=8805084949%40ybl.*package=com\.google\.android\.apps\.nbu\.paisa\.user;end/
        : /gpay:\/\/upi\/pay\?pa=8805084949%40ybl/,
    );
    await expect(gpayDialog.getByTestId("phonepe-direct-link")).toHaveAttribute(
      "href",
      isAndroidMobile
        ? /intent:\/\/pay\?pa=8805084949%40ybl.*package=com\.phonepe\.app;end/
        : /phonepe:\/\/pay\?pa=8805084949%40ybl/,
    );
    await expect(gpayDialog.getByTestId("paytm-direct-link")).toHaveAttribute(
      "href",
      isAndroidMobile
        ? /intent:\/\/pay\?pa=8805084949%40ybl.*package=net\.one97\.paytm;end/
        : /paytmmp:\/\/pay\?pa=8805084949%40ybl/,
    );
    await expect(gpayDialog.getByTestId("upi-fallback-link")).toHaveAttribute(
      "href",
      isAndroidMobile
        ? /intent:\/\/pay\?pa=8805084949%40ybl.*#Intent;scheme=upi;end/
        : /upi:\/\/pay\?pa=8805084949%40ybl/,
    );
    await gpayDialog.getByRole("button", { name: /Close payment window/i }).click();
    await expect(gpayDialog).toBeHidden();

    // Verify dress photo opens in Lightbox on tap (especially mobile touch viewports)
    const firstCard = page.getByTestId("product-card").first();
    if (await firstCard.count()) {
      await firstCard.scrollIntoViewIfNeeded();
      await firstCard.locator('[role="button"]').first().click();
      const lightbox = page.getByTestId("photo-gallery-lightbox");
      await expect(lightbox).toBeVisible();
      await lightbox.getByRole("button", { name: /Close photo gallery/i }).click();
      await expect(lightbox).toBeHidden();
    }

    // Verify .liquid-jelly pill & LiquidGlassButton share unified pan-y + directional slime-stretch physics
    const jellyPill = page.getByRole("button", { name: /Filter dresses by category/i });
    await jellyPill.scrollIntoViewIfNeeded();
    const touchAction = await jellyPill.evaluate((el) => window.getComputedStyle(el).touchAction);
    expect(touchAction).toContain("pan-y");

    const stretchMetrics = await jellyPill.evaluate(async (el) => {
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const nextFrames = () =>
        new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

      el.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, clientX: cx, clientY: cy }),
      );
      const downTransform = (el as HTMLElement).style.transform;

      // Horizontal pull -> should translate right & elongate scaleX > 1.12 while necking scaleY < 0.92
      el.dispatchEvent(
        new PointerEvent("pointermove", { bubbles: true, clientX: cx + 48, clientY: cy }),
      );
      await nextFrames();
      await new Promise((r) => setTimeout(r, 160));
      const horizTransform = (el as HTMLElement).style.transform;

      // Vertical pull -> should shift to scaleY elongation > 1.03 while necking scaleX
      el.dispatchEvent(
        new PointerEvent("pointermove", { bubbles: true, clientX: cx, clientY: cy + 44 }),
      );
      await nextFrames();
      await new Promise((r) => setTimeout(r, 160));
      const vertTransform = (el as HTMLElement).style.transform;

      el.dispatchEvent(
        new PointerEvent("pointerup", { bubbles: true, clientX: cx, clientY: cy + 44 }),
      );
      return { downTransform, horizTransform, vertTransform };
    });

    const parseScale3d = (t: string) => {
      const m = t.match(/scale3d\(([-\d.]+),\s*([-\d.]+)/);
      return m ? { sx: Number(m[1]), sy: Number(m[2]) } : null;
    };

    const horizScale = parseScale3d(stretchMetrics.horizTransform);
    const vertScale = parseScale3d(stretchMetrics.vertTransform);
    expect(stretchMetrics.downTransform).toContain("scale3d(");
    expect(horizScale).not.toBeNull();
    expect(vertScale).not.toBeNull();
    expect(horizScale!.sx).toBeGreaterThan(1.11);
    expect(horizScale!.sy).toBeLessThan(0.92);
    expect(vertScale!.sy).toBeGreaterThan(1.03);
    expect(vertScale!.sx).toBeLessThan(horizScale!.sx);

    // No public Admin login button or link
    const adminLinks = await page.locator('a[href*="/admin"]').count();
    expect(adminLinks).toBe(0);

    // Unauthenticated API mutations return 401
    const prodRes = await request.post("/api/admin/products", {
      data: { name: "Bypass", price: 1000, image_url: "/x.jpg", category: "Sarees" },
    });
    expect(prodRes.status()).toBe(401);

    const uploadRes = await request.post("/api/admin/upload");
    expect(uploadRes.status()).toBe(401);

    const siteMediaRes = await request.patch("/api/admin/site-media", {
      data: { slot: "hero_image", image_url: "/x.jpg" },
    });
    expect(siteMediaRes.status()).toBe(401);

    const staticPhotoRes = await request.post("/api/admin/static-photos", {
      data: { title: "Bypass", image_url: "/x.jpg" },
    });
    expect(staticPhotoRes.status()).toBe(401);

    const siteCopyRes = await request.patch("/api/admin/site-copy", {
      data: { values: { hero_headline_line1: "Hacked" } },
    });
    expect(siteCopyRes.status()).toBe(401);

    const pwRes = await request.post("/api/admin/password", {
      data: { currentPassword: "a", newPassword: "NewPassword#123", confirmPassword: "NewPassword#123" },
    });
    expect(pwRes.status()).toBe(401);

    // Visiting /admin directly by URL (even with a forged session cookie) redirects to /admin/login
    await page.context().addCookies([
      {
        name: "hor_firebase_session",
        value: "forged.jwt.payload.that.must.fail.server.verification",
        domain: "127.0.0.1",
        path: "/",
      },
    ]);
    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("heading", { name: /Administrator Sign In/i })).toBeVisible();
    expect(await page.locator('a[href*="signup"], a[href*="register"]').count()).toBe(0);
    await page.context().clearCookies();

    if (testInfo.project.name === "chrome-desktop") {
      const outDir = path.resolve(process.cwd(), "test-results/visual-audit");
      fs.mkdirSync(outDir, { recursive: true });
      await page.screenshot({ path: path.join(outDir, "admin-login.png"), fullPage: true });
    }
  });

  test("authenticates rajveer, uploads/publishes dress, checks 4:5 object-contain on public store, and deletes", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "chrome-desktop", "Single-store CRUD verification runs on desktop");

    await page.addInitScript(() => window.sessionStorage.setItem("hor_intro_seen", "1"));
    await page.goto("/admin/login", { waitUntil: "networkidle" });

    // Sign in with username 'rajveer' and password 'rajveer6699'
    await page.getByLabel(/Email or Username/i).fill("rajveer");
    await page.getByLabel(/^Password$/i).fill("rajveer6699");
    await page.getByRole("button", { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: /HOUSE OF REVA Dashboard/i })).toBeVisible();

    // Open Add New Dress form and upload a real dress photograph
    await page.getByRole("button", { name: /Add New Dress/i }).first().click();

    // Confirm expanded boutique categories (Kurtis & Co-ord Sets) exist in Admin Category Selector
    const catDropdown = page.getByRole("button", { name: /Dress Category/i });
    await catDropdown.click();
    await expect(page.getByRole("option", { name: /^Kurtis$/i })).toBeVisible();
    await expect(page.getByRole("option", { name: /^Co-ord Sets$/i })).toBeVisible();
    await page.getByRole("option", { name: /^Sarees$/i }).click();

    const testDressName = `E2E Royal Silk Saree ${Date.now()}`;

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles([
      path.resolve(process.cwd(), "public/images/collection-silk.jpg"),
      path.resolve(process.cwd(), "public/images/collection-bridal.jpg"),
    ]);
    await expect(page.getByRole("button", { name: /Replace Image/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/2\/4 Sequence/i)).toBeVisible();

    await page.getByLabel(/Dress Name/i).fill(testDressName);
    await page.locator("#dress-price").fill("54000");
    await page.locator("#dress-mrp").fill("64000");
    await expect(page.locator("#dress-discount")).toHaveValue("16");
    await page.getByLabel(/Description/i).fill("Handwoven Banarasi pure silk saree verified in QA.");

    await page.getByRole("button", { name: /Save Product/i }).click();
    await expect(page.getByText(new RegExp(`"${testDressName}" saved`, "i"))).toBeVisible();

    // Verify published dress appears on public storefront with ONLY Price & Offer (no MRP on cards), 2 carousel dots, & object-fit contain
    await page.goto("/", { waitUntil: "networkidle" });
    const arrivalCount = await page.locator("#new-arrivals article").count();
    expect(arrivalCount).toBeLessThanOrEqual(4);

    const card = page.getByTestId("product-card").filter({ hasText: testDressName }).first();
    await expect(card).toBeVisible();
    await expect(card).toContainText("₹54,000");
    await expect(card).toContainText("16% OFF");
    await expect(card).not.toContainText("₹64,000");
    await expect(card).not.toContainText("MRP");
    await expect(card.getByTestId("carousel-dots").locator("button")).toHaveCount(2);

    const fitStyle = await card.locator("img").first().evaluate((img) => {
      const cs = window.getComputedStyle(img);
      return { objectFit: cs.objectFit, objectPosition: cs.objectPosition };
    });
    expect(fitStyle.objectFit).toBe("contain");
    expect(fitStyle.objectPosition).toBe("50% 50%");

    // Tapping the dress photo opens phone-gallery Lightbox on both mobile and desktop viewports
    await page.setViewportSize({ width: 390, height: 844 });
    await card.scrollIntoViewIfNeeded();
    await card.locator('[role="button"]').first().click();
    const lightbox = page.getByTestId("photo-gallery-lightbox");
    await expect(lightbox).toBeVisible();
    await expect(lightbox.getByRole("button", { name: /View gallery photo/i })).toHaveCount(2);
    // Ensure zero instructional zoom hint text and tap on photo does NOT toggle tap-zoom
    await expect(lightbox).not.toContainText(/Tap image to zoom|pinch/i);
    await lightbox.locator("img").first().click();
    await expect(lightbox.getByRole("button", { name: /Zoom in/i })).toBeVisible();
    await lightbox.getByRole("button", { name: /Zoom in/i }).click();
    await expect(lightbox.getByRole("button", { name: /Zoom out/i })).toBeVisible();
    await lightbox.getByRole("button", { name: /Close photo gallery/i }).click();
    await expect(lightbox).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 720 });

    // Verify View Details -> smaller MRP than Price -> WhatsApp template includes Dress Link -> Pay with GPay -> Order Valuation
    await card.getByRole("button", { name: /View Details/i }).click();
    const detailDialog = page.getByRole("dialog", { name: testDressName });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog).toContainText("MRP ₹64,000");
    await expect(detailDialog).toContainText("16% OFF");
    await expect(detailDialog.getByRole("link", { name: /WhatsApp/i })).toHaveAttribute(
      "href",
      /Dress%20Link.*products%2F/i,
    );
    const strikeCheck = await detailDialog.evaluate((dialog) => {
      const outer = Array.from(dialog.querySelectorAll("span")).find((el) =>
        el.textContent?.trim().startsWith("MRP"),
      );
      const inner = outer?.querySelector("span");
      if (!outer || !inner) return null;
      return {
        outerDecor: window.getComputedStyle(outer).textDecorationLine,
        innerDecor: window.getComputedStyle(inner).textDecorationLine,
      };
    });
    expect(strikeCheck).not.toBeNull();
    expect(strikeCheck!.outerDecor).toBe("none");
    expect(strikeCheck!.innerDecor).toContain("line-through");

    await detailDialog.getByRole("button", { name: /Pay with GPay.*₹54,000/i }).click();
    const gpaySheet = page.getByRole("dialog", { name: /Google Pay Direct Payment/i });
    await expect(gpaySheet).toBeVisible();
    await expect(gpaySheet).toContainText("Order Valuation");
    await expect(gpaySheet).toContainText("8805084949@ybl");
    await expect(gpaySheet).toContainText("16% OFF");
    await expect(gpaySheet).toContainText(`Payment Note: ${testDressName}`);
    await expect(gpaySheet.getByTestId("gpay-direct-link")).toHaveAttribute(
      "href",
      new RegExp(`gpay:\\/\\/upi\\/pay\\?pa=8805084949%40ybl&pn=Tanushree%20Jadhav&am=54000&cu=INR&tn=${encodeURIComponent(testDressName)}`),
    );
    await expect(gpaySheet.getByTestId("phonepe-direct-link")).toHaveAttribute(
      "href",
      /phonepe:\/\/pay\?pa=8805084949%40ybl/,
    );
    await expect(gpaySheet.getByTestId("paytm-direct-link")).toHaveAttribute(
      "href",
      /paytmmp:\/\/pay\?pa=8805084949%40ybl/,
    );
    await expect(gpaySheet.getByTestId("upi-fallback-link")).toHaveAttribute(
      "href",
      /upi:\/\/pay\?pa=8805084949%40ybl/,
    );
    await expect(gpaySheet.getByRole("link", { name: /Send Screenshot on WhatsApp/i })).toHaveAttribute(
      "href",
      /Dress%20Link.*products%2F/i,
    );
    await gpaySheet.getByRole("button", { name: /Close payment window/i }).click();

    await detailDialog.getByRole("link", { name: /Open Full Page/i }).click();
    await expect(page).toHaveURL(/\/products\//);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBeNull();
    await page.setViewportSize({ width: 390, height: 640 });
    await page.locator('[role="button"]').first().click();
    await expect(page.getByTestId("photo-gallery-lightbox")).toBeVisible();
    await page.getByTestId("photo-gallery-lightbox").getByRole("button", { name: /Close photo gallery/i }).click();
    await page.evaluate(() => window.scrollTo({ top: 240, behavior: "instant" }));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(50);

    // Direct fresh load of /products/[id] without sessionStorage intro key must remain scrollable
    await page.evaluate(() => window.sessionStorage.removeItem("hor_intro_seen"));
    await page.reload({ waitUntil: "networkidle" });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-intro-active")))
      .toBeNull();
    await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    await page.setViewportSize({ width: 1280, height: 720 });

    // Edit dress to leave only 1 photo and confirm storefront hides carousel dots (0 dots for 1 image)
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Manage Products/i }).click();
    await page
      .locator("article")
      .filter({ hasText: testDressName })
      .first()
      .getByRole("button", { name: /^Edit$/i })
      .click();
    await page.getByRole("button", { name: /Sequence 2/i }).click();
    await page.getByRole("button", { name: /Remove selected photograph/i }).click();
    await expect(page.getByText(/1\/4 Sequence/i)).toBeVisible();
    await page.getByRole("button", { name: /Update Dress/i }).click();
    await expect(page.getByRole("heading", { name: /Manage Products/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.locator("article").filter({ hasText: testDressName }).getByText(/2 Photos/i),
    ).toHaveCount(0);

    await page.goto("/", { waitUntil: "networkidle" });
    const singlePhotoCard = page.getByTestId("product-card").filter({ hasText: testDressName }).first();
    await expect(singlePhotoCard).toBeVisible();
    await expect(singlePhotoCard.getByTestId("carousel-dots")).toHaveCount(0);

    // Clean up test dress from Manage Products & sign out
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Manage Products/i }).click();
    await page.getByRole("button", { name: new RegExp(`Delete ${testDressName}`, "i") }).click();
    await page.getByRole("button", { name: /Delete Permanently/i }).click();
    await expect(page.getByRole("button", { name: new RegExp(`Delete ${testDressName}`, "i") })).toBeHidden();

    await page.getByRole("button", { name: /Logout/i }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("lets admin upload static photos, update landing hero banner live, and reset to default", async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    test.skip(testInfo.project.name !== "chrome-desktop", "Single-store media manager verification runs on desktop");

    await page.addInitScript(() => window.sessionStorage.setItem("hor_intro_seen", "1"));
    await page.goto("/admin/login", { waitUntil: "networkidle" });

    await page.getByLabel(/Email or Username/i).fill("rajveer");
    await page.getByLabel(/^Password$/i).fill("rajveer6699");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // Open Site & Landing Photos manager
    await page.getByRole("button", { name: /Site & Landing Photos/i }).first().click();
    await expect(page.getByRole("heading", { name: /Landing Page Images/i })).toBeVisible();

    // Upload a static photo to the library
    const staticTitle = `E2E Custom Hero ${Date.now()}`;
    await page.locator("#static-photo-title").fill(staticTitle);
    const vaultFileInput = page.locator('input[type="file"]').nth(1);
    await vaultFileInput.setInputFiles(
      path.resolve(process.cwd(), "public/images/collection-bridal.jpg"),
    );

    const photoCard = page
      .getByTestId("static-photo-card")
      .filter({ hasText: staticTitle })
      .first();
    await expect(photoCard).toBeVisible({ timeout: 15_000 });

    // Apply uploaded photo to Hero Banner slot
    await photoCard.getByRole("button", { name: /^Apply$/i }).click();
    const heroSlot = page.getByTestId("site-slot-hero_image");
    await expect(heroSlot).toContainText("Custom Photo");

    // Verify public homepage reflects custom uploaded photo
    await page.goto("/", { waitUntil: "networkidle" });
    const heroImg = page.getByAltText("HOUSE OF REVA Oxblood Silk Couture Saree Editorial");
    const heroSrc = await heroImg.getAttribute("src");
    expect(heroSrc).toMatch(/^\/api\/uploads\//);

    // Reset Hero Banner to default and delete the temporary static photo
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Site & Landing Photos/i }).first().click();
    await page.getByTestId("site-slot-hero_image").getByRole("button", { name: /Reset/i }).click();
    await expect(page.getByTestId("site-slot-hero_image")).toContainText("Default");

    await page
      .getByRole("button", { name: new RegExp(`Delete static photo ${staticTitle}`, "i") })
      .click();
    await expect(
      page.getByRole("button", { name: new RegExp(`Delete static photo ${staticTitle}`, "i") }),
    ).toBeHidden();

    await page.getByRole("button", { name: /Logout/i }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("lets admin edit website & landing texts live and reset cleanly to defaults", async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    test.skip(testInfo.project.name !== "chrome-desktop", "Single-store copy editor test runs on desktop");

    await page.addInitScript(() => window.sessionStorage.setItem("hor_intro_seen", "1"));
    await page.goto("/admin/login", { waitUntil: "networkidle" });

    await page.getByLabel(/Email or Username/i).fill("rajveer");
    await page.getByLabel(/^Password$/i).fill("rajveer6699");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // Open Website Text tab
    await page.getByRole("button", { name: /Website Text/i }).first().click();
    await expect(page.getByRole("heading", { name: /Website Text & Landing Copy/i })).toBeVisible();

    // Update Hero Headline Line 1 & save
    const headlineInput = page.locator("#copy-hero_headline_line1");
    await headlineInput.fill("Crafted in Liquid Silk,");
    await page.getByRole("button", { name: /Save Website Text/i }).click();
    await expect(page.getByText(/All landing & boutique texts updated live/i)).toBeVisible();

    // Verify public storefront displays edited text cleanly
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByTestId("hero-headline")).toContainText("Crafted in Liquid Silk,");

    // Return to Website Text & reset field to default cleanly
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Website Text/i }).first().click();
    await page.getByRole("button", { name: /Reset Hero Headline — Line 1/i }).click();
    await expect(page.getByText(/Restored "Hero Headline — Line 1" to its default text/i)).toBeVisible();

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByTestId("hero-headline")).toContainText("Woven in Heritage,");
  });

  test("renders cleanly across all responsive breakpoints without horizontal overflow", async ({
    page,
  }, testInfo) => {
    test.setTimeout(180_000);
    test.skip(
      testInfo.project.name !== "chrome-desktop",
      "Breakpoint sweep runs once across all viewports",
    );

    await page.addInitScript(() => window.sessionStorage.setItem("hor_intro_seen", "1"));
    const outDir = path.resolve(process.cwd(), "test-results/visual-audit");
    fs.mkdirSync(outDir, { recursive: true });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "load" });

      // Scroll down in increments so lazy images enter viewport cleanly without spending idle time
      await page.evaluate(async () => {
        const total = document.body.scrollHeight;
        for (let y = 0; y <= total; y += 600) {
          window.scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 50));
        }
        window.scrollTo({ top: 0, behavior: "instant" });
      });

      await expect
        .poll(async () => {
          return page.evaluate(() => {
            return Array.from(document.querySelectorAll("img"))
              .filter((img) => window.getComputedStyle(img).display !== "none")
              .filter((img) => !img.complete || img.naturalWidth === 0)
              .map((img) => img.getAttribute("src"));
          });
        })
        .toEqual([]);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow at ${vp.width}px`).toBe(false);

      // Verify catalogue search bar and sort select share matching height and clean alignment
      const barMetrics = await page.evaluate(() => {
        const search = document.querySelector('input[aria-label="Search published dresses"]');
        const sort = document.querySelector(
          'button[aria-label="Sort products by price or arrival"]',
        );
        if (!search || !sort) return null;
        const sr = search.getBoundingClientRect();
        const dr = sort.getBoundingClientRect();
        return {
          searchHeight: sr.height,
          sortHeight: dr.height,
          searchWidth: sr.width,
          sortWidth: dr.width,
          searchLeft: sr.left,
          sortLeft: dr.left,
          searchTop: sr.top,
          sortTop: dr.top,
        };
      });
      expect(barMetrics).not.toBeNull();
      expect(barMetrics!.searchHeight, `Search bar squished at ${vp.width}px`).toBeGreaterThanOrEqual(42);
      expect(
        Math.abs(barMetrics!.searchHeight - barMetrics!.sortHeight),
        `Height mismatch at ${vp.width}px`,
      ).toBeLessThanOrEqual(2);
      if (vp.width < 768) {
        expect(Math.abs(barMetrics!.searchWidth - barMetrics!.sortWidth)).toBeLessThanOrEqual(2);
        expect(Math.abs(barMetrics!.searchLeft - barMetrics!.sortLeft)).toBeLessThanOrEqual(2);
      } else {
        expect(Math.abs(barMetrics!.searchTop - barMetrics!.sortTop)).toBeLessThanOrEqual(2);
      }

      if (vp.width === 390) {
        await page.screenshot({ path: path.join(outDir, "mobile-home.png"), fullPage: true });
        await page
          .locator("#catalogue .liquid-glass")
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.screenshot({ path: path.join(outDir, "mobile-catalogue-controls.png") });
        await page.evaluate(() => window.scrollTo({ top: 440, behavior: "instant" }));
        await page.getByRole("button", { name: /Open Menu/i }).click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(outDir, "mobile-menu-open.png") });
        await page.getByRole("button", { name: /Close Menu/i }).click();
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      }
      if (vp.width === 768) {
        await page
          .locator("#catalogue .liquid-glass")
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.screenshot({ path: path.join(outDir, "tablet-catalogue-controls.png") });
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      }
      if (vp.width === 1440) {
        await page.screenshot({ path: path.join(outDir, "desktop-home.png"), fullPage: true });
      }
    }
  });
});
