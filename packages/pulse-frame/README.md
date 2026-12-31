# PulseFrame

PulseFrame provides a small POST-only RPC router and a streamed HTML shell with a JSON island manifest.

The RPC router rejects unknown routes, non-POST methods, malformed JSON and request bodies above 1 MiB. Handler errors return a generic response without exposing exception details.

The shell escapes the title and JSON manifest for HTML/script context and restricts island module sources to same-origin relative paths. The bodyHtml field is intentionally trusted HTML: sanitize it before passing user-controlled content. Authentication, authorization, rate limits, CSRF/origin policy and request logging belong in the hosting application.
