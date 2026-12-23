import {
	passwordMaxLength,
	passwordMinLength,
	passwordRules,
} from "@zedensix/ui/password";
import * as m from "#lib/paraglide/messages.js";

export const passwordRuleLabels = (): Record<string, string> => ({
	length: m.password_min_length({ count: passwordMinLength }),
	variety: m.password_variety(),
	email: m.password_not_email(),
	max: m.password_max_length({ count: passwordMaxLength }),
});

/** The rules `password` breaks. */
export const brokenPasswordRules = (password: string, email: string) =>
	passwordRules(password, email)
		.filter((rule) => !rule.passed)
		.map((rule) => `${passwordRuleLabels()[rule.id] ?? rule.label}.`);

export const passwordMessages = () => ({
	password: m.password(),
	confirm: m.confirm_the_password(),
	mismatch: m.the_passwords_dont_match(),
	weak: m.password_weak(),
	fair: m.password_fair(),
	good: m.password_good(),
	strong: m.strong(),
	show: m.show(),
	hide: m.hide(),
});
