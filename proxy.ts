import { convexAuthNextjsProxy, nextjsProxyRedirect } from "./lib/ConvexAuth";

export default convexAuthNextjsProxy(async (request, { isAuthenticated }) => {
  const isAuthPage = ["/signin", "/signup"].includes(request.nextUrl.pathname);
  const isPublicPage = ["/about", "/download", "/scan"].includes(
    request.nextUrl.pathname,
  );
  const authed = await isAuthenticated();
  if (!isAuthPage && !isPublicPage && !authed) {
    return nextjsProxyRedirect(request, "/signin");
  }
  if (isAuthPage && authed) {
    return nextjsProxyRedirect(request, "/");
  }
});

export const config = {
  matcher: ["/((?!auth(?:/|$)|_next/static|_next/image|favicon.ico).*)"],
};
