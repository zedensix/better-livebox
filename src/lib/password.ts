import {
	passwordMaxLength,
	passwordMinLength,
	passwordRules,
} from "@zedensix/ui/password";

export const PASSWORD_RULE_LABELS: Record<string, string> = {
	length: `Au moins ${passwordMinLength} caractères`,
	variety: "Trois parmi : minuscule, majuscule, chiffre, symbole",
	email: "Ne contient pas le nom de votre e-mail",
	max: `Au plus ${passwordMaxLength} caractères`,
};

/** The rules `password` breaks, in French. */
export const brokenPasswordRules = (password: string, email: string) =>
	passwordRules(password, email)
		.filter((rule) => !rule.passed)
		.map((rule) => `${PASSWORD_RULE_LABELS[rule.id] ?? rule.label}.`);
