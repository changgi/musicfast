import { describe, expect, it, vi, afterEach } from "vitest";
import { audioBackend, contentDisposition, createSignedAudioUrl, getR2Config } from "./storage";

const R2_ENV = {
  R2_ACCOUNT_ID: "0123456789abcdef0123456789abcdef",
  R2_ACCESS_KEY_ID: "test-access-key-id",
  R2_SECRET_ACCESS_KEY: "test-secret-access-key",
  R2_BUCKET: "musicfast-audio",
};

function withEnv(env: Record<string, string | undefined>) {
  vi.stubEnv("R2_ACCOUNT_ID", env.R2_ACCOUNT_ID ?? "");
  vi.stubEnv("R2_ACCESS_KEY_ID", env.R2_ACCESS_KEY_ID ?? "");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", env.R2_SECRET_ACCESS_KEY ?? "");
  vi.stubEnv("R2_BUCKET", env.R2_BUCKET ?? "");
  vi.stubEnv("R2_ENDPOINT", env.R2_ENDPOINT ?? "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", env.SUPABASE_SERVICE_ROLE_KEY ?? "");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("R2 configuration", () => {
  it("reads the R2_* variables and derives the endpoint", () => {
    withEnv(R2_ENV);
    expect(getR2Config()).toEqual({
      accountId: R2_ENV.R2_ACCOUNT_ID,
      accessKeyId: R2_ENV.R2_ACCESS_KEY_ID,
      secretAccessKey: R2_ENV.R2_SECRET_ACCESS_KEY,
      bucket: "musicfast-audio",
      endpoint: `https://${R2_ENV.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    });
  });

  it("honours an explicit R2_ENDPOINT and trims a trailing slash", () => {
    withEnv({ ...R2_ENV, R2_ENDPOINT: "https://example.r2.cloudflarestorage.com/" });
    expect(getR2Config()?.endpoint).toBe("https://example.r2.cloudflarestorage.com");
  });

  it("stays unconfigured when any variable is missing", () => {
    for (const key of Object.keys(R2_ENV) as (keyof typeof R2_ENV)[]) {
      const partial: Record<string, string> = { ...R2_ENV };
      delete partial[key];
      withEnv(partial);
      expect(getR2Config()).toBeNull();
    }
  });

  it("reports the backend that will actually serve audio", () => {
    withEnv({});
    expect(audioBackend()).toBe("none");
    withEnv(R2_ENV);
    expect(audioBackend()).toBe("r2");
    withEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "service-role" });
    expect(audioBackend()).toBe("supabase");
  });
});

describe("R2 presigned URLs", () => {
  it("signs a GET for the bucket/object path with the requested expiry", async () => {
    withEnv(R2_ENV);
    const url = await createSignedAudioUrl("audio/0001-saebyeok-du-siui-piano.mp3", { ttlSeconds: 900 });

    expect(url).toBeTruthy();
    const parsed = new URL(url!);
    expect(parsed.origin).toBe(`https://${R2_ENV.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`);
    expect(parsed.pathname).toBe("/musicfast-audio/audio/0001-saebyeok-du-siui-piano.mp3");
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("900");
    expect(parsed.searchParams.get("X-Amz-Expires") && parsed.searchParams.has("X-Amz-Signature")).toBe(true);
    expect(parsed.searchParams.get("X-Amz-Credential")).toContain(R2_ENV.R2_ACCESS_KEY_ID);
    expect(parsed.searchParams.get("X-Amz-SignedHeaders")).toContain("host");
  });

  it("adds an RFC 5987 attachment disposition for downloads", async () => {
    withEnv(R2_ENV);
    const url = await createSignedAudioUrl("audio/0002-nunmulboda-meonjeo.mp3", {
      ttlSeconds: 120,
      download: "0002 눈물보다 먼저 (AiM).mp3",
    });

    const parsed = new URL(url!);
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("120");
    expect(parsed.searchParams.get("response-content-disposition")).toBe(
      contentDisposition("0002 눈물보다 먼저 (AiM).mp3"),
    );
    expect(parsed.searchParams.get("response-content-disposition")).toContain("attachment; filename*=UTF-8''");
  });

  it("caps the expiry at seven days", async () => {
    withEnv(R2_ENV);
    const url = await createSignedAudioUrl("audio/x.mp3", { ttlSeconds: 60 * 60 * 24 * 30 });
    expect(new URL(url!).searchParams.get("X-Amz-Expires")).toBe("604800");
  });

  it("does not leak the secret key into the URL", async () => {
    withEnv(R2_ENV);
    const url = await createSignedAudioUrl("audio/x.mp3");
    expect(url).not.toContain(R2_ENV.R2_SECRET_ACCESS_KEY);
  });

  it("returns null when nothing is configured", async () => {
    withEnv({});
    await expect(createSignedAudioUrl("audio/x.mp3")).resolves.toBeNull();
  });
});
