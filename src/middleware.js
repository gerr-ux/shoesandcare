import { NextResponse } from 'next/server';
import { verifyToken, COOKIE_NAME } from './lib/auth';

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifyToken(token) : null;

  // Proteksi halaman /admin/*
  if (pathname.startsWith('/admin')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role !== 'admin') {
      return NextResponse.redirect(new URL('/user/dashboard', request.url));
    }
  }

  // Proteksi halaman /user/*
  if (pathname.startsWith('/user')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role === 'admin') {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
  }

  // Redirect jika sudah login tapi mengakses /login atau /register
  if (pathname === '/login' || pathname === '/register') {
    if (session) {
      const target = session.role === 'admin' ? '/admin/dashboard' : '/user/dashboard';
      return NextResponse.redirect(new URL(target, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/user/:path*', '/login', '/register'],
};
