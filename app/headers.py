def security_headers(*, analytics=False, https=False):
    script_sources = "'self'"
    connection_sources = "'self'"
    if analytics:
        script_sources += " https://static.cloudflareinsights.com"
        connection_sources += " https://cloudflareinsights.com"

    headers = {
        "Content-Security-Policy": (
            "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; "
            f"script-src {script_sources}; style-src 'self'; font-src 'self'; img-src 'self' data:; "
            f"form-action 'none'; connect-src {connection_sources}"
        ),
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "same-origin" if analytics else "no-referrer",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    }
    if https:
        headers["Strict-Transport-Security"] = "max-age=31536000"
    return headers
