import { createServer, type Server } from "node:http";

export function createApp(): Server {
  return createServer((request, response) => {
    const found = request.method === "GET" && request.url === "/health";
    response.writeHead(found ? 200 : 404, {
      "content-type": "application/json",
      "x-content-type-options": "nosniff",
    });
    response.end(JSON.stringify(found ? { status: "ok" } : { error: "not found" }));
  });
}
