import { NextRequest, NextResponse } from "next/server";

const publicPrefixes = ["/_next", "/favicon.ico", "/next.svg", "/vercel.svg"];

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    if (publicPrefixes.some((p) => pathname.startsWith(p))) {
        return NextResponse.next();
    }
    if (pathname === "/login") {
        return NextResponse.next();
    }
    if (pathname.startsWith("/api/auth/login") || pathname.startsWith("/api/auth/logout")) {
        return NextResponse.next();
    }

    const secret = 
}