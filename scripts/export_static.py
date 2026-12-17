import shutil
from asyncio import run
from pathlib import Path
from tempfile import TemporaryDirectory

from starlette.requests import Request

from app.config import ROOT
from app.headers import security_headers
from app.routes.pages import NOT_FOUND, PAGES, render, robots, sitemap


async def export_site(output: Path):
    with TemporaryDirectory(prefix=".cloudflare-", dir=output.parent) as directory:
        stage = Path(directory)
        shutil.copytree(ROOT / "static", stage / "static")
        for path, page in {**PAGES, "/404": NOT_FOUND}.items():
            filename = "index.html" if path == "/" else f"{path.lstrip('/')}.html"
            target = stage / filename
            target.parent.mkdir(parents=True, exist_ok=True)
            request = Request({"type": "http", "method": "GET", "path": path, "query_string": b""})
            status = 404 if path == "/404" else 200
            target.write_bytes(render(request, path, page, status=status, static_export=True).body)

        (stage / "robots.txt").write_text(await robots(), encoding="utf-8")
        (stage / "sitemap.xml").write_bytes((await sitemap()).body)
        headers = security_headers(analytics=True, https=True)
        (stage / "_headers").write_text(
            "/*\n" + "".join(f"  {name}: {value}\n" for name, value in headers.items()),
            encoding="utf-8",
        )

        if output.exists():
            shutil.rmtree(output)
        stage.rename(output)


if __name__ == "__main__":
    run(export_site(ROOT / "dist"))
