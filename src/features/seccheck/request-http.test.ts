import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDnsLookup, mockHttpRequest } = vi.hoisted(() => ({
  mockDnsLookup: vi.fn(),
  mockHttpRequest: vi.fn(),
}));

vi.mock("node:dns/promises", () => ({
  lookup: mockDnsLookup,
}));

vi.mock("node:http", () => ({
  request: mockHttpRequest,
}));

vi.mock("node:https", () => ({
  request: mockHttpRequest,
}));

import { requestSafe } from "./request";

type MockResponseOptions = {
  status?: number;
  headers?: Record<string, string>;
  body?: string;
};

function setupDns() {
  mockDnsLookup.mockResolvedValue([
    {
      address: "8.8.8.8",
      family: 4,
    },
  ]);
}

function setupResponse(options: MockResponseOptions = {}) {
  const {
    status = 200,
    headers = {},
    body = "OK",
  } = options;

  mockHttpRequest.mockImplementation(
    (_url, _requestOptions, callback) => {
      const request = new EventEmitter() as EventEmitter & {
        end: () => void;
        destroy: ReturnType<typeof vi.fn>;
      };

      request.destroy = vi.fn();

      request.end = () => {
        const response = new EventEmitter() as EventEmitter & {
          statusCode: number;
          headers: Record<string, string>;
          destroy: ReturnType<typeof vi.fn>;
        };

        response.statusCode = status;
        response.headers = headers;
        response.destroy = vi.fn();

        callback(response);

        response.emit("data", Buffer.from(body));
        response.emit("end");
      };

      return request;
    },
  );
}

beforeEach(() => {
  mockDnsLookup.mockReset();
  mockHttpRequest.mockReset();

  setupDns();
});

describe("requestSafe HTTP通信", () => {
  it("HTTPS通信に成功する", async () => {
    setupResponse({
      status: 200,
      body: "Hello",
    });

    const result = await requestSafe(
      "https://example.com",
    );

    expect(result.status).toBe(200);
    expect(result.body).toBe("Hello");
    expect(result.url).toBe("https://example.com/");
  });

  it("HTTP通信に成功する", async () => {
    setupResponse({
      status: 200,
      body: "HTTP OK",
    });

    const result = await requestSafe(
      "http://example.com",
    );

    expect(result.status).toBe(200);
    expect(result.body).toBe("HTTP OK");
  });

  it("レスポンスサイズが上限を超えた場合は拒否する", async () => {
    setupResponse({
      body: "This response is too large",
    });

    await expect(
      requestSafe("https://example.com", {
        maxBytes: 5,
      }),
    ).rejects.toThrow(
      "レスポンスサイズが上限（5 bytes）を超えました。",
    );
  });

  it("HTTP通信がタイムアウトした場合は中止する", async () => {
    mockHttpRequest.mockImplementation(
      () => {
        const request = new EventEmitter() as EventEmitter & {
          end: () => void;
          destroy: ReturnType<typeof vi.fn>;
        };

        request.end = vi.fn();
        request.destroy = vi.fn();

        return request;
      },
    );

    vi.useFakeTimers();

    try {
      const result = requestSafe(
        "https://example.com",
        {
          timeoutMs: 100,
        },
      );

      const assertion = expect(result).rejects.toThrow(
        "通信全体がタイムアウトしました。",
      );

      await vi.advanceTimersByTimeAsync(100);

      await assertion;

      expect(mockHttpRequest).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("同一オリジンへのリダイレクトを許可する", async () => {
    let requestCount = 0;

    mockHttpRequest.mockImplementation(
      (_url, _options, callback) => {
        requestCount += 1;

        const request = new EventEmitter() as EventEmitter & {
          end: () => void;
          destroy: ReturnType<typeof vi.fn>;
        };

        request.destroy = vi.fn();

        request.end = () => {
          const response = new EventEmitter() as EventEmitter & {
            statusCode: number;
            headers: Record<string, string>;
            destroy: ReturnType<typeof vi.fn>;
          };

          response.statusCode =
            requestCount === 1 ? 302 : 200;

          response.headers =
            requestCount === 1
              ? { location: "/next" }
              : {};

          response.destroy = vi.fn();

          callback(response);

          response.emit(
            "data",
            Buffer.from("OK"),
          );

          response.emit("end");
        };

        return request;
      },
    );

    const result = await requestSafe(
      "https://example.com/start",
    );

    expect(result.status).toBe(200);
    expect(result.url).toBe(
      "https://example.com/next",
    );
    expect(requestCount).toBe(2);
  });

  it("別オリジンへのリダイレクトを拒否する", async () => {
    setupResponse({
      status: 302,
      headers: {
        location: "https://evil.example/path",
      },
    });

    await expect(
      requestSafe("https://example.com"),
    ).rejects.toThrow(
      "別オリジンへのリダイレクトは許可されていません。",
    );

    expect(mockHttpRequest).toHaveBeenCalledTimes(1);
  });

  it("リダイレクト回数の上限を超えた場合は拒否する", async () => {
    mockHttpRequest.mockImplementation(
      (_url, _options, callback) => {
        const request = new EventEmitter() as EventEmitter & {
          end: () => void;
          destroy: ReturnType<typeof vi.fn>;
        };

        request.destroy = vi.fn();

        request.end = () => {
          const response = new EventEmitter() as EventEmitter & {
            statusCode: number;
            headers: Record<string, string>;
            destroy: ReturnType<typeof vi.fn>;
          };

          response.statusCode = 302;
          response.headers = {
            location: "/next",
          };
          response.destroy = vi.fn();

          callback(response);

          response.emit("data", Buffer.from(""));
          response.emit("end");
        };

        return request;
      },
    );

    await expect(
      requestSafe("https://example.com", {
        maxRedirects: 1,
      }),
    ).rejects.toThrow(
      "リダイレクト回数の上限を超えました。",
    );

    expect(mockHttpRequest).toHaveBeenCalledTimes(2);
  });

  it("リダイレクト先のDNS解決にも安全性検証を適用する", async () => {
    mockDnsLookup
      .mockResolvedValueOnce([
        {
          address: "8.8.8.8",
          family: 4,
        },
      ])
      .mockResolvedValueOnce([
        {
          address: "127.0.0.1",
          family: 4,
        },
      ]);

    setupResponse({
      status: 302,
      headers: {
        location: "/next",
      },
    });

    await expect(
      requestSafe("https://example.com"),
    ).rejects.toThrow(
      "DNS応答にプライベートまたは予約済みIPアドレスが含まれています。",
    );

    expect(mockHttpRequest).toHaveBeenCalledTimes(1);
    expect(mockDnsLookup).toHaveBeenCalledTimes(2);
  });

  it("接続エラーが発生した場合は通信を失敗させる", async () => {
    mockHttpRequest.mockImplementation(() => {
      const request = new EventEmitter() as EventEmitter & {
        end: () => void;
        destroy: ReturnType<typeof vi.fn>;
      };

      request.destroy = vi.fn();

      request.end = () => {
        request.emit(
          "error",
          Object.assign(
            new Error("Connection refused"),
            { code: "ECONNREFUSED" },
          ),
        );
      };

      return request;
    });

    await expect(
      requestSafe("https://example.com"),
    ).rejects.toThrow("Connection refused");
  });

  it("レスポンスが途中で中断された場合は失敗させる", async () => {
    mockHttpRequest.mockImplementation(
      (_url, _options, callback) => {
        const request = new EventEmitter() as EventEmitter & {
          end: () => void;
          destroy: ReturnType<typeof vi.fn>;
        };

        request.destroy = vi.fn();

        request.end = () => {
          const response = new EventEmitter() as EventEmitter & {
            statusCode: number;
            headers: Record<string, string>;
            destroy: ReturnType<typeof vi.fn>;
          };

          response.statusCode = 200;
          response.headers = {};
          response.destroy = vi.fn();

          callback(response);

          response.emit(
            "data",
            Buffer.from("partial"),
          );

          response.emit("aborted");
        };

        return request;
      },
    );

    await expect(
      requestSafe("https://example.com"),
    ).rejects.toThrow(
      "レスポンスの受信が途中で中断されました。",
    );
  });

  it("レスポンス受信中のエラーを処理する", async () => {
    mockHttpRequest.mockImplementation(
      (_url, _options, callback) => {
        const request = new EventEmitter() as EventEmitter & {
          end: () => void;
          destroy: ReturnType<typeof vi.fn>;
        };

        request.destroy = vi.fn();

        request.end = () => {
          const response = new EventEmitter() as EventEmitter & {
            statusCode: number;
            headers: Record<string, string>;
            destroy: ReturnType<typeof vi.fn>;
          };

          response.statusCode = 200;
          response.headers = {};
          response.destroy = vi.fn();

          callback(response);

          response.emit(
            "error",
            new Error("Response stream failed"),
          );
        };

        return request;
      },
    );

    await expect(
      requestSafe("https://example.com"),
    ).rejects.toThrow("Response stream failed");
  });

  it("HTTP 500でもステータスと本文を取得できる", async () => {
    setupResponse({
      status: 500,
      body: "Internal Server Error",
    });

    const result = await requestSafe(
      "https://example.com",
    );

    expect(result.status).toBe(500);
    expect(result.body).toBe("Internal Server Error");
  });

  it("リダイレクト後も通信全体のタイムアウトを適用する", async () => {
    mockDnsLookup
      .mockResolvedValueOnce([
        {
          address: "8.8.8.8",
          family: 4,
        },
      ])
      .mockImplementationOnce(
        () => new Promise(() => {}),
      );

    setupResponse({
      status: 302,
      headers: {
        location: "/next",
      },
    });

    vi.useFakeTimers();

    try {
      const result = requestSafe(
        "https://example.com/start",
        {
          timeoutMs: 100,
        },
      );

      const assertion = expect(result).rejects.toThrow(
        "通信全体がタイムアウトしました。",
      );

      await vi.advanceTimersByTimeAsync(100);

      await assertion;

      expect(mockDnsLookup).toHaveBeenCalledTimes(2);
      expect(mockHttpRequest).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

});
