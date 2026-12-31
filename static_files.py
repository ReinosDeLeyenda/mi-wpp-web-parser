from starlette.middleware.gzip import GZipMiddleware


class CompressedText:
    """Compress scripts and styles only. Images and program downloads are already compressed."""

    def __init__(self, files):
        self.files = files
        self.gzip = GZipMiddleware(files, minimum_size=1024, compresslevel=6)

    async def __call__(self, scope, receive, send):
        text = scope["type"] == "http" and scope["path"].endswith((".js", ".css", ".svg"))
        await (self.gzip if text else self.files)(scope, receive, send)
