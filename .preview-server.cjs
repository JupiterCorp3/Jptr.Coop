const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
};

http
  .createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    const file = path.resolve(root, `.${pathname}`);

    if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    fs.readFile(file, (error, contents) => {
      if (error) {
        response.writeHead(404).end("Not found");
        return;
      }

      response.setHeader("Content-Type", contentTypes[path.extname(file).toLowerCase()] || "application/octet-stream");
      response.end(contents);
    });
  })
  .listen(8000, "127.0.0.1", () => {
    console.log("Preview available at http://localhost:8000");
  });
