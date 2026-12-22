import { createTransport } from "nodemailer";
import { Logger } from "#lib/logger.ts";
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
	`<!doctype html><html lang="fr"><body style="margin:0;background:#faf7f5;font-family:system-ui,sans-serif;color:#1f1a17">
<div style="max-width:480px;margin:0 auto;padding:32px 24px">
<h1 style="font-size:20px;margin:0 0 16px">${title}</h1>${body}
<p style="margin:32px 0 0;color:#8a817c;font-size:12px">Better Livebox</p>
</div></body></html>`;

const button = (link: string, label: string) =>
	`<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="background:#e8590c;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:600">${label}</a></p>`;

export const emails = {
	magicLink: (to: string, link: string): EmailMessage => ({
		to,
		subject: "Votre lien de connexion à Better Livebox",
		text: `Connectez-vous à Better Livebox : ${link}\nLe lien fonctionne une fois et expire dans 10 minutes. Si vous ne l'avez pas demandé, ignorez cet e-mail.`,
		html: layout(
			"Connexion à Better Livebox",
			`<p style="margin:0;color:#5c5450">Touchez le bouton pour vous connecter sur cet appareil.</p>${button(link, "Se connecter")}<p style="margin:0;color:#5c5450;font-size:13px">Le lien fonctionne une fois et expire dans 10 minutes. Si vous ne l'avez pas demandé, ignorez cet e-mail.</p>`,
		),
	}),
	signInCode: (to: string, code: string): EmailMessage => {
		const formatted = `${code.slice(0, 3)} ${code.slice(3)}`;
		return {
			to,
			subject: `${formatted} est votre code de connexion à Better Livebox`,
			text: `Votre code de connexion à Better Livebox est ${formatted}. Il expire dans 10 minutes. Si vous ne l'avez pas demandé, ignorez cet e-mail.`,
			html: layout(
				"Votre code de connexion",
				`<p style="margin:0 0 16px;color:#5c5450">Saisissez ce code pour vous connecter. Il expire dans 10 minutes.</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:0">${formatted}</p>`,
			),
		};
	},
	test: (to: string): EmailMessage => ({
		to,
		subject: "Test d'envoi de Better Livebox",
		text: "Si vous lisez ceci, Better Livebox sait envoyer des e-mails.",
		html: layout(
			"L'envoi fonctionne",
			`<p style="margin:0;color:#5c5450">Si vous lisez ceci, Better Livebox sait envoyer des e-mails.</p>`,
		),
	}),
};
