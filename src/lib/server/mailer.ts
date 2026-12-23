import { createTransport } from "nodemailer";
import { Logger } from "#lib/logger.ts";
import * as m from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { decrypt } from "#lib/server/secrets.ts";
import { getSetting } from "#lib/server/settings.ts";

const logger = new Logger("Mailer");

export type EmailMessage = {
	to: string;
	subject: string;
	text: string;
	html: string;
};

export const mailerConfigured = () => getSetting("smtp") !== null;

/** Sends `message` through the SMTP server set up on the email settings page. */
export async function deliver(message: EmailMessage): Promise<void> {
	const smtp = getSetting("smtp");
	if (!smtp) throw new Error("No SMTP server is configured");
	await createTransport({
		host: smtp.host,
		port: smtp.port,
		secure: smtp.security === "tls",
		requireTLS: smtp.security === "starttls",
		ignoreTLS: smtp.security === "none",
		auth: smtp.username
			? { user: smtp.username, pass: decrypt(smtp.encryptedPassword) }
			: undefined,
		connectionTimeout: 15_000,
		greetingTimeout: 15_000,
		socketTimeout: 30_000,
	}).sendMail({
		from: { name: smtp.fromName, address: smtp.fromAddress },
		...message,
	});
}

/** Sends without making the caller wait: a sign-in request answers the same whether the email went out or not. */
export function send(message: EmailMessage): void {
	deliver(message).catch((error) =>
		logger.error(`Could not send "${message.subject}"`, error),
	);
}

const escapeHtml = (value: string) =>
	value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const layout = (title: string, body: string) =>
	`<!doctype html><html lang="${getLocale()}"><body style="margin:0;background:#faf7f5;font-family:system-ui,sans-serif;color:#1f1a17">
<div style="max-width:480px;margin:0 auto;padding:32px 24px">
<h1 style="font-size:20px;margin:0 0 16px">${title}</h1>${body}
<p style="margin:32px 0 0;color:#8a817c;font-size:12px">Better Livebox</p>
</div></body></html>`;

const button = (link: string, label: string) =>
	`<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="background:#e8590c;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:600">${label}</a></p>`;

export const emails = {
	magicLink: (to: string, link: string): EmailMessage => ({
		to,
		subject: m.your_sign_in_link_to_better_livebox(),
		text: `${m.email_link_text({ link })}\n${m.email_link_expiry()}`,
		html: layout(
			m.sign_in_to_better_livebox(),
			`<p style="margin:0;color:#5c5450">${m.email_link_button_hint()}</p>${button(link, m.sign_in())}<p style="margin:0;color:#5c5450;font-size:13px">${m.email_link_expiry()}</p>`,
		),
	}),
	signInCode: (to: string, code: string): EmailMessage => {
		const formatted = `${code.slice(0, 3)} ${code.slice(3)}`;
		return {
			to,
			subject: m.email_code_subject({ code: formatted }),
			text: m.email_code_text({ code: formatted }),
			html: layout(
				m.your_sign_in_code(),
				`<p style="margin:0 0 16px;color:#5c5450">${m.email_code_hint()}</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:0">${formatted}</p>`,
			),
		};
	},
	test: (to: string): EmailMessage => ({
		to,
		subject: m.better_livebox_email_test(),
		text: m.if_you_can_read_this_better_livebox(),
		html: layout(
			m.email_works(),
			`<p style="margin:0;color:#5c5450">${m.if_you_can_read_this_better_livebox()}</p>`,
		),
	}),
};
