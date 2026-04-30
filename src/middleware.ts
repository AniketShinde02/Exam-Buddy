import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Create an unmodified response
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // If the cookie is being set, update the request and response
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          // If the cookie is being removed, update the request and response
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  // Performance optimization: Only check user if a supabase session cookie exists
  // or if we are accessing a protected route.
  const hasSessionCookie = request.cookies.getAll().some(c => c.name.startsWith('sb-'))
  const isDashboard = pathname.startsWith('/dashboard')
  const isLoginOrRegister = pathname === '/login' || pathname === '/register'
  
  let user = null
  if (hasSessionCookie || isDashboard) {
    const { data } = await supabase.auth.getUser()
    user = data.user
  }

  // If user is logged in and trying to access login/register, send to dashboard
  if (isLoginOrRegister && user) {
    const redirectResponse = NextResponse.redirect(new URL('/dashboard', request.url))
    // Copy cookies from the modified response to the redirect response
    response.cookies.getAll().forEach(cookie => {
      redirectResponse.cookies.set(cookie.name, cookie.value, {
        path: cookie.path,
        domain: cookie.domain,
        maxAge: cookie.maxAge,
        httpOnly: cookie.httpOnly,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
      })
    })
    return redirectResponse
  }

  // If user is NOT logged in and trying to access dashboard, send to login
  if (isDashboard && !user) {
    const redirectUrl = new URL('/login', request.url)
    // Pass the current path as a redirect param
    redirectUrl.searchParams.set('next', pathname)
    const redirectResponse = NextResponse.redirect(redirectUrl)
    // Copy cookies from the modified response to the redirect response
    response.cookies.getAll().forEach(cookie => {
      redirectResponse.cookies.set(cookie.name, cookie.value, {
        path: cookie.path,
        domain: cookie.domain,
        maxAge: cookie.maxAge,
        httpOnly: cookie.httpOnly,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
      })
    })
    return redirectResponse
  }

  return response
}

export default middleware

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - auth (Auth callback routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|auth|_next/static|_next/image|favicon.ico).*)',
  ],
}
