import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { pinnedLookup, type ResolvedAddress } from "./request";

const ADDRS: ResolvedAddress[] = [
  { address: "2001:4860:4860::8888", family: 6 },
  { address: "8.8.8.8", family: 4 },
];

type RawLookup = (
  hostname: string,
  options: object,
  callback: (...args: unknown[]) => void,
) => void;

function call(addresses: ResolvedAddress[], options: object): Promise<unknown[]> {
  return new Promise((resolve) => {
    const lookup = pinnedLookup(addresses) as unknown as RawLookup;
    lookup("example.com", options, (...args) => {
      resolve(args);
    });
  });
}

describe("pinnedLookup", () => {
  it("all: true なら検証済みアドレスを配列で返す", async () => {
    expect(await call(ADDRS, { all: true })).toEqual([null, ADDRS]);
  });

  it("all が無ければ1件で返し、IPv4 を優先する", async () => {
    expect(await call(ADDRS, {})).toEqual([null, "8.8.8.8", 4]);
  });

  it("family の指定に合わせる", async () => {
    expect(await call(ADDRS, { family: 6 })).toEqual([null, "2001:4860:4860::8888", 6]);
    expect(await call(ADDRS, { family: 6, all: true })).toEqual([null, [ADDRS[0]]]);
  });

  it("指定の family のアドレスが無ければエラーにする", async () => {
    const result = await call([{ address: "8.8.8.8", family: 4 }], { family: 6 });
    expect(result[0]).toBeInstanceOf(Error);
  });

  it("Node の http.request が実際にこの lookup で接続できる", async () => {
    const server = createServer((_req, res) => {
      res.end("ok");
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        resolve();
      });
    });
    const port = (server.address() as AddressInfo).port;

    try {
      const body = await new Promise<string>((resolve, reject) => {
        const req = request(
          {
            host: "pinned.invalid",
            port,
            path: "/",
            agent: false,
            lookup: pinnedLookup([{ address: "127.0.0.1", family: 4 }]),
          },
          (res) => {
            let data = "";
            res.on("data", (chunk) => {
              data += String(chunk);
            });
            res.on("end", () => {
              resolve(data);
            });
          },
        );
        req.on("error", reject);
        req.end();
      });

      expect(body).toBe("ok");
    } finally {
      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });
    }
  });
});
