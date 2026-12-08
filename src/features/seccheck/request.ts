import { lookup as dnsLookup } from "node:dns/promises";
import {
  request as httpRequest,
  type IncomingHttpHeaders,
  type RequestOptions,
} from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";

export interface SafeResponse {
  url: string;
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
}

export interface SafeRequestOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
}

export interface ResolvedAddress {
  address: string;
  family: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 1_000_000;
const DEFAULT_MAX_REDIRECTS = 3;

const MAX_TIMEOUT_MS = 2_147_483_647;
const MAX_RESPONSE_BYTES = 10_000_000;
const MAX_REDIRECT_COUNT = 10;

const TIMEOUT_ERROR = "通信全体がタイムアウトしました。";

function parseIp(address: string): {
  family: 4 | 6;
  value: bigint;
} | null {
  const family = isIP(address);

  if (family === 4) {
    const parts = address.split(".").map(Number);

    if (
      parts.length !== 4 ||
      parts.some(
        (part) =>
          !Number.isInteger(part) ||
          part < 0 ||
          part > 255,
      )
    ) {
      return null;
    }

    const value = parts.reduce(
      (result, part) => (result << 8n) | BigInt(part),
      0n,
    );

    return { family: 4, value };
  }

  if (family !== 6 || address.includes("%")) {
    return null;
  }

  let normalized = address.toLowerCase();

  if (normalized.includes(".")) {
    const lastColon = normalized.lastIndexOf(":");
    const ipv4 = normalized.slice(lastColon + 1);
    const parsedIpv4 = parseIp(ipv4);

    if (!parsedIpv4 || parsedIpv4.family !== 4) {
      return null;
    }

    const high = Number((parsedIpv4.value >> 16n) & 0xffffn);
    const low = Number(parsedIpv4.value & 0xffffn);

    normalized =
      normalized.slice(0, lastColon) +
      `:${high.toString(16)}:${low.toString(16)}`;
  }

  const halves = normalized.split("::");

  if (halves.length > 2) {
    return null;
  }

  const left = halves[0] ? halves[0].split(":") : [];
  const right =
    halves.length === 2 && halves[1]
      ? halves[1].split(":")
      : [];

  let groups: string[];

  if (halves.length === 2) {
    const missing = 8 - left.length - right.length;

    if (missing < 1) {
      return null;
    }

    groups = [
      ...left,
      ...Array(missing).fill("0"),
      ...right,
    ];
  } else {
    groups = left;
  }

  if (groups.length !== 8) {
    return null;
  }

  let value = 0n;

  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) {
      return null;
    }

    value = (value << 16n) | BigInt(`0x${group}`);
  }

  return { family: 6, value };
}

function inCidr(
  address: string,
  network: string,
  prefix: number,
): boolean {
  const parsedAddress = parseIp(address);
  const parsedNetwork = parseIp(network);

  if (
    !parsedAddress ||
    !parsedNetwork ||
    parsedAddress.family !== parsedNetwork.family
  ) {
    return false;
  }

  const bits = parsedAddress.family === 4 ? 32 : 128;

  if (
    !Number.isInteger(prefix) ||
    prefix < 0 ||
    prefix > bits
  ) {
    return false;
  }

  const shift = BigInt(bits - prefix);

  return (
    (parsedAddress.value >> shift) ===
    (parsedNetwork.value >> shift)
  );
}

const IPV4_DENY_RANGES: ReadonlyArray<
  readonly [string, number]
> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

const IPV6_DENY_RANGES: ReadonlyArray<
  readonly [string, number]
> = [
  // IETF Protocol Assignments
  ["2001::", 23],

  // Documentation
  ["2001:db8::", 32],

  // 6to4
  ["2002::", 16],

  // Documentation (RFC 9637)
  ["3fff::", 20],
];

export function isPublicIp(address: string): boolean {
  const parsed = parseIp(address);

  if (!parsed) {
    return false;
  }

  if (parsed.family === 4) {
    return !IPV4_DENY_RANGES.some(
      ([network, prefix]) =>
        inCidr(address, network, prefix),
    );
  }

  // IPv6 Global Unicast Address space
  if (!inCidr(address, "2000::", 3)) {
    return false;
  }

  return !IPV6_DENY_RANGES.some(
    ([network, prefix]) =>
      inCidr(address, network, prefix),
  );
}

export function validateHttpUrl(input: string | URL): URL {
  let url: URL;

  try {
    url =
      input instanceof URL
        ? new URL(input.href)
        : new URL(input);
  } catch {
    throw new Error("有効なURLを指定してください。");
  }

  if (
    url.protocol !== "http:" &&
    url.protocol !== "https:"
  ) {
    throw new Error(
      "HTTPまたはHTTPSのURLのみ指定できます。",
    );
  }

  if (url.username || url.password) {
    throw new Error(
      "URLにユーザー名やパスワードを含めることはできません。",
    );
  }

  if (!url.hostname) {
    throw new Error("URLにホスト名がありません。");
  }

  url.hash = "";

  return url;
}

function remainingTime(deadlineAt: number): number {
  const remaining = deadlineAt - Date.now();

  if (remaining <= 0) {
    throw new Error(TIMEOUT_ERROR);
  }

  return remaining;
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(TIMEOUT_ERROR));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

async function resolvePublicAddresses(
  hostname: string,
  deadlineAt: number,
): Promise<ResolvedAddress[]> {
  const normalizedHost = hostname.replace(/^\[|\]$/g, "");
  const literalFamily = isIP(normalizedHost);

  if (literalFamily) {
    if (!isPublicIp(normalizedHost)) {
      throw new Error(
        "プライベートまたは予約済みIPアドレスへの接続は許可されていません。",
      );
    }

    return [
      {
        address: normalizedHost,
        family: literalFamily,
      },
    ];
  }

  let addresses: Awaited<
    ReturnType<typeof dnsLookup>
  >[];

  try {
    const lookupPromise = dnsLookup(normalizedHost, {
      all: true,
      verbatim: true,
    });

    addresses = await withTimeout(
      lookupPromise,
      remainingTime(deadlineAt),
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === TIMEOUT_ERROR
    ) {
      throw error;
    }

    throw new Error(
      "ホスト名をDNS解決できませんでした。",
    );
  }

  if (addresses.length === 0) {
    throw new Error(
      "DNSからIPアドレスを取得できませんでした。",
    );
  }

  // DNS応答にプライベートIP等が1つでも含まれる場合は拒否する。
  if (
    addresses.some(
      (item) => !isPublicIp(item.address),
    )
  ) {
    throw new Error(
      "DNS応答にプライベートまたは予約済みIPアドレスが含まれています。",
    );
  }

  return addresses.map((item) => ({
    address: item.address,
    family: item.family,
  }));
}

/**
 * DNS で検証済みのアドレスだけを返す lookup 関数を作る。
 * Node 22 は接続時に { all: true } で呼ぶことがあり（autoSelectFamily）、
 * そのときは配列で返す必要がある。family の指定にも合わせる。
 * 1件で返すときは IPv4 を優先する。
 */
export function pinnedLookup(
  addresses: readonly ResolvedAddress[],
): NonNullable<RequestOptions["lookup"]> {
  return (_hostname, options, callback) => {
    const cb = callback as unknown as (
      error: Error | null,
      address: string | ResolvedAddress[],
      family?: number,
    ) => void;

    const family = options.family;
    const wanted =
      family === 4 || family === 6
        ? addresses.filter((item) => item.family === family)
        : [...addresses];

    if (wanted.length === 0) {
      cb(new Error("接続できるIPアドレスがありません。"), "");
      return;
    }

    if (options.all) {
      cb(
        null,
        wanted.map((item) => ({ address: item.address, family: item.family })),
      );
      return;
    }

    const first = wanted.find((item) => item.family === 4) ?? wanted[0]!;
    cb(null, first.address, first.family);
  };
}

function requestOnce(
  url: URL,
  addresses: readonly ResolvedAddress[],
  timeoutMs: number,
  maxBytes: number,
): Promise<SafeResponse> {
  return new Promise((resolve, reject) => {
    let settled = false;

    let request:
      | ReturnType<typeof httpRequest>
      | undefined;

    let response:
      | import("node:http").IncomingMessage
      | undefined;

    const cleanup = () => {
      clearTimeout(timer);
    };

    const fail = (error: Error) => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();

      response?.destroy();
      request?.destroy();

      reject(error);
    };

    const timer = setTimeout(() => {
      fail(new Error(TIMEOUT_ERROR));
    }, timeoutMs);

    const requestOptions: RequestOptions = {
      method: "GET",
      agent: false,
      headers: {
        "User-Agent": "reflow-seccheck/1.0",
        Accept: "text/html, text/plain, */*",
        "Accept-Encoding": "identity",
      },
      lookup: pinnedLookup(addresses),
    };

    const send =
      url.protocol === "https:"
        ? httpsRequest
        : httpRequest;

    try {
      request = send(
        url,
        requestOptions,
        (incomingResponse) => {
          if (settled) {
            incomingResponse.destroy();
            return;
          }

          response = incomingResponse;

          const chunks: Buffer[] = [];
          let totalBytes = 0;

          response.on(
            "data",
            (chunk: Buffer | string) => {
              if (settled) {
                return;
              }

              const buffer = Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(chunk);

              totalBytes += buffer.length;

              if (totalBytes > maxBytes) {
                fail(
                  new Error(
                    `レスポンスサイズが上限（${maxBytes} bytes）を超えました。`,
                  ),
                );
                return;
              }

              chunks.push(buffer);
            },
          );

          response.on("end", () => {
            if (settled) {
              return;
            }

            settled = true;
            cleanup();

            resolve({
              url: url.href,
              status: response?.statusCode ?? 0,
              headers: response?.headers ?? {},
              body: Buffer.concat(chunks).toString("utf8"),
            });
          });

          response.on("aborted", () => {
            fail(
              new Error(
                "レスポンスの受信が途中で中断されました。",
              ),
            );
          });

          response.on("error", (error) => {
            fail(error);
          });
        },
      );

      request.on("error", (error) => {
        fail(error);
      });

      request.end();
    } catch (error) {
      fail(
        error instanceof Error
          ? error
          : new Error("HTTP通信に失敗しました。"),
      );
    }
  });
}

/**
 * 同じホスト名で、http から https への切り替えか（どちらも標準のポート）。
 * これ以外の別オリジンへのリダイレクトは拒否する。
 */
export function isHttpsUpgrade(from: URL, to: URL): boolean {
  return (
    from.protocol === "http:" &&
    to.protocol === "https:" &&
    from.hostname === to.hostname &&
    from.port === "" &&
    to.port === ""
  );
}

export async function requestSafe(
  input: string | URL,
  options: SafeRequestOptions = {},
): Promise<SafeResponse> {
  const timeoutMs =
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const maxBytes =
    options.maxBytes ?? DEFAULT_MAX_BYTES;

  const maxRedirects =
    options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;

  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > MAX_TIMEOUT_MS ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes <= 0 ||
    maxBytes > MAX_RESPONSE_BYTES ||
    !Number.isSafeInteger(maxRedirects) ||
    maxRedirects < 0 ||
    maxRedirects > MAX_REDIRECT_COUNT
  ) {
    throw new Error(
      "通信オプションの値が不正です。",
    );
  }

  const deadlineAt = Date.now() + timeoutMs;

  let currentUrl = validateHttpUrl(input);
  let allowedOrigin = currentUrl.origin;

  for (
    let redirectCount = 0;
    ;
    redirectCount += 1
  ) {
    const addresses = await resolvePublicAddresses(
      currentUrl.hostname,
      deadlineAt,
    );

    const response = await requestOnce(
      currentUrl,
      addresses,
      remainingTime(deadlineAt),
      maxBytes,
    );

    const isRedirect = [
      301,
      302,
      303,
      307,
      308,
    ].includes(response.status);

    if (!isRedirect) {
      return response;
    }

    const location = response.headers.location;

    if (!location) {
      return response;
    }

    if (redirectCount >= maxRedirects) {
      throw new Error(
        "リダイレクト回数の上限を超えました。",
      );
    }

    let nextUrl: URL;

    try {
      nextUrl = validateHttpUrl(
        new URL(location, currentUrl),
      );
    } catch {
      throw new Error(
        "リダイレクト先URLが不正です。",
      );
    }

    if (nextUrl.origin !== allowedOrigin) {
      if (!isHttpsUpgrade(currentUrl, nextUrl)) {
        throw new Error(
          "別オリジンへのリダイレクトは許可されていません。",
        );
      }

      // 同じホスト名で http から https への切り替えだけ許可する。
      allowedOrigin = nextUrl.origin;
    }

    currentUrl = nextUrl;

    remainingTime(deadlineAt);
  }
}
