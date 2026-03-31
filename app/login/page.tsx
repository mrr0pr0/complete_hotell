"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HouseIcon } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = React.useState("admin@hospitality.group")
    const [password, setPassword] = React.useState("");
    const [error, setError] = React.useState<string | null>(null);
    const [loading, setLoading] = React.useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json"},
                credentials: "same-origin",
                body: JSON.stringify({ email, password }),
            });
            const data = (await res.json().catch(() => ({}))) as {error?: string};
            if (!res.ok) {
                setError(data.error ?? "Login failed")
                return;
            }
            router.push("/");
            router.refresh();
        } finally {
            setLoading(false);
        }
    }
    return (
        <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-zinc-100 via-white to-amber-50 p-4 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="w-full max-w-md"
            >
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <span className="text-2xl"><HouseIcon></HouseIcon></span>
                            <div>
                                <CardTitle>Partres of hotell</CardTitle>
                                <p className="text-sm text-zinc-500">Sign in to continue</p>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={onSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                            {error && (
                                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                            )}
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? "Signing inn..." : "Sign in"}
                            </Button>
                            <p className="text-center text-xs text-zinc-500">
                                Demo seed: admin@hospitality.group / your DEMO_ADMIN_PASSWORD
                            </p>
                        </form>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    )
}