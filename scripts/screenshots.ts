#!/usr/bin/env bun
/**
 * Retakes docs/images from the built app (`bun run build` first) in front of the fake Livebox.
 *
 *   CHROMIUM_PATH=/usr/bin/chromium bun run screenshots
 *
 * Without CHROMIUM_PATH it uses Playwright's own: bunx playwright-core install chromium
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Browser, chromium, type Page } from "playwright-core";

const IMAGES = join(import.meta.dir, "../docs/images");
const LIVEBOX_PORT = "34910";
const APP_PORT = "34911";
const APP = `http://127.0.0.1:${APP_PORT}`;
const EMAIL = "camille@example.com";
const PASSWORD = "Une-demo-pas-secrete-42";

const PAGES = {
	dashboard: "/",
	devices: "/devices",
	map: "/devices/map",
	device: "/devices/02:00:00:00:00:04",
	wifi: "/wifi",
	ports: "/nat",
	dhcp: "/dhcp",
	firewall: "/firewall",
	diagnostics: "/diag",
	applications: "/apps",
	"sign-in-settings": "/settings/sign-in",
};
const PHONE_PAGES = {
	"phone-dashboard": "/",
	"phone-devices": "/devices",
	"phone-wifi": "/wifi",
	"phone-diagnostics": "/diag",
};

/** Playwright only writes PNG and JPEG: the browser itself turns the capture into WebP. */
async function save(page: Page, name: string) {
	const png = (await page.screenshot()).toString("base64");
	const converter = await page.context().newPage();
	const webp = await converter.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const canvas = document.createElement("canvas");
		canvas.width = image.naturalWidth;
		canvas.height = image.naturalHeight;
		canvas.getContext("2d")?.drawImage(image, 0, 0);
		return canvas.toDataURL("image/webp", 0.85).split(",")[1] ?? "";
	}, png);
	await converter.close();
	await Bun.write(join(IMAGES, `${name}.webp`), Buffer.from(webp, "base64"));
}

async function shoot(
	browser: Browser,
	cookies: Awaited<ReturnType<typeof signUp>>,
	pages: Record<string, string>,
	viewport: { width: number; height: number },
) {
	for (const colorScheme of ["light", "dark"] as const) {
		const context = await browser.newContext({
			viewport,
			colorScheme,
			deviceScaleFactor: 2,
			locale: "en-US",
			timezoneId: "Europe/Paris",
			reducedMotion: "reduce",
		});
		await context.addCookies(cookies);
		const page = await context.newPage();
		for (const [name, path] of Object.entries(pages)) {
			const response = await page.goto(APP + path);
			if (!response?.ok()) throw new Error(`${path}: ${response?.status()}`);
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="skeleton"]'),
			);
			await page.waitForTimeout(500);
			await save(page, colorScheme === "dark" ? `${name}-dark` : name);
		}
		await context.close();
	}
}

async function signUp(browser: Browser, code: string) {
	const context = await browser.newContext();
	const page = await context.newPage();
	await page.goto(`${APP}/auth/setup`, { waitUntil: "networkidle" });
	await page.locator("input").first().click();
	await page.keyboard.type(code);
	await page.getByRole("button", { name: "Continue" }).click();
	await page.locator('input[name="email"]').fill(EMAIL);
	await page.locator('input[name="name"]').fill("Camille");
	await page.locator('input[name="password"]').fill(PASSWORD);
	await page.locator('input[name="confirmPassword"]').fill(PASSWORD);
	await page.getByRole("button", { name: "Create the account" }).click();
	await page.waitForURL(`${APP}/`);
	const cookies = await context.cookies();
	await context.close();
	return cookies;
}

/** The README's banner: the desktop and the phone, side by side. */
async function banner(browser: Browser) {
	const image = async (name: string) =>
		`data:image/webp;base64,${Buffer.from(await Bun.file(join(IMAGES, `${name}.webp`)).arrayBuffer()).toString("base64")}`;
	const context = await browser.newContext({
		viewport: { width: 1280, height: 720 },
		deviceScaleFactor: 2,
	});
	const page = await context.newPage();
	await page.setContent(`<body style="margin:0;height:720px;position:relative;overflow:hidden;background:linear-gradient(135deg,#ffb27a,#e8590c 55%,#7a2a00)">
<img src="${await image("map")}" style="position:absolute;left:64px;top:64px;width:1040px;border-radius:16px;box-shadow:0 30px 80px #0006">
<img src="${await image("phone-diagnostics-dark")}" style="position:absolute;right:64px;bottom:40px;width:262px;border-radius:32px;border:6px solid #1c1917;box-shadow:0 30px 80px #0008">
</body>`);
	await page.waitForTimeout(300);
	await save(page, "banner");
	await context.close();
}

const directory = await mkdtemp(join(tmpdir(), "better-livebox-"));
const livebox = Bun.spawn(["bun", join(import.meta.dir, "fake-livebox.ts")], {
	env: { ...process.env, FAKE_LIVEBOX_PORT: LIVEBOX_PORT },
	stdout: "ignore",
	stderr: "inherit",
});
const app = Bun.spawn(["./build/server"], {
	cwd: join(import.meta.dir, ".."),
	env: {
		AUTH_SECRET: "only-for-screenshots-only-for-screenshots",
		ORIGIN: APP,
		ADMIN_PASSWORD: "demo",
		LIVEBOX_URL: `http://127.0.0.1:${LIVEBOX_PORT}`,
		DATA_PATH: join(directory, "demo.sqlite"),
		HOST: "127.0.0.1",
		PORT: APP_PORT,
	},
	stdout: "pipe",
	stderr: "inherit",
});

try {
	let log = "";
	let code: string | undefined;
	const reader = app.stdout.getReader();
	while (!code) {
		const { value, done } = await reader.read();
		if (done) throw new Error("The app stopped before printing its setup code");
		log += new TextDecoder().decode(value);
		code = log.match(/Setup code: (\d{3} \d{3})/)?.[1]?.replace(" ", "");
	}
	(async () => {
		while (!(await reader.read()).done);
	})();
	while (!(await fetch(`${APP}/healthz`).catch(() => null))?.ok) await Bun.sleep(100);

	const browser = await chromium.launch({
		executablePath: process.env.CHROMIUM_PATH,
	});
	const cookies = await signUp(browser, code);
	await Promise.all([
		shoot(browser, cookies, PAGES, { width: 1440, height: 900 }),
		shoot(browser, cookies, PHONE_PAGES, { width: 390, height: 844 }),
	]);
	await banner(browser);
	await browser.close();
} finally {
	app.kill();
	livebox.kill();
	await rm(directory, { recursive: true });
}
