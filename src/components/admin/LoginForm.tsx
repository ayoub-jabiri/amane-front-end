"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { AdminButton, Field, fieldClasses } from "@/components/admin/ui";
import { ADMIN_HOME_PATH } from "@/lib/admin/session";

export function LoginForm() {
    const { t, lang, setLang } = useAdminI18n();
    const router = useRouter();
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const response = await fetch("/api/admin/login", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({ phone, password }),
            });
            if (response.ok) {
                router.replace(ADMIN_HOME_PATH);
                return;
            }
            setError(
                response.status === 403
                    ? t.login.notAdmin
                    : response.status === 422
                    ? t.login.invalid
                    : response.status === 429
                    ? t.login.tooMany
                    : t.login.unavailable
            );
        } catch {
            setError(t.login.unavailable);
        }
        setBusy(false);
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-surface p-4">
            <div className="w-full max-w-sm rounded-3xl border border-border bg-white p-6 shadow-soft sm:p-8">
                <div className="mb-6 flex items-start justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-navy">
                            {t.login.title}
                        </h1>
                        <p className="mt-1 text-sm text-muted">
                            {t.login.subtitle}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
                        className="rounded-full border border-border px-3 py-1 text-xs font-bold text-navy hover:bg-surface"
                    >
                        {lang === "fr" ? t.lang.ar : t.lang.fr}
                    </button>
                </div>

                <form
                    onSubmit={submit}
                    className="flex flex-col gap-4"
                    noValidate
                >
                    {error ? (
                        <p
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                        >
                            {error}
                        </p>
                    ) : null}
                    <Field label={t.login.phone}>
                        {(id) => (
                            <input
                                id={id}
                                name="phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="username"
                                dir="ltr"
                                required
                                value={phone}
                                onChange={(event) =>
                                    setPhone(event.target.value)
                                }
                                className={fieldClasses}
                                placeholder="Phone Number"
                            />
                        )}
                    </Field>
                    <Field label={t.login.password}>
                        {(id) => (
                            <input
                                id={id}
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                dir="ltr"
                                required
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                className={fieldClasses}
                                placeholder="Password"
                            />
                        )}
                    </Field>
                    <AdminButton
                        type="submit"
                        variant="primary"
                        disabled={busy || !phone.trim() || !password}
                    >
                        {busy ? t.login.submitting : t.login.submit}
                    </AdminButton>
                </form>
            </div>
        </main>
    );
}
