import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";

const { spawnMock } = vi.hoisted(() => ({ spawnMock: vi.fn() }));

vi.mock("node:child_process", () => ({ spawn: spawnMock }));

async function load() {
  vi.resetModules();
  const ocr = await import("../../services/ocrServer");
  const locale = await import("../../services/gameLocale");
  const tags = await import("../../services/ocrLanguage");
  return { ocr, locale, tags };
}

const realPlatform = process.platform;

afterEach(() => {
  Object.defineProperty(process, "platform", { value: realPlatform, configurable: true });
  spawnMock.mockReset();
});

describe("ocrLanguageTag", () => {
  it("maps every supported game locale to a Windows OCR tag", async () => {
    const { tags } = await load();
    expect(tags.ocrLanguageTag("en")).toBe("en");
    expect(tags.ocrLanguageTag("es")).toBe("es");
    expect(tags.ocrLanguageTag("de")).toBe("de");
    expect(tags.ocrLanguageTag("zh")).toBe("zh-Hans-CN");
    expect(tags.ocrLanguageTag("tc")).toBe("zh-Hant-TW");
    expect(tags.ocrLanguageTag("pt")).toBe("pt-BR");
    expect(tags.ocrLanguageTag("tr")).toBe("tr");
  });

  it("falls back to English for an unknown locale", async () => {
    const { tags } = await load();
    expect(tags.ocrLanguageTag("xx")).toBe("en");
  });
});

describe("game language reaches the OCR engines", () => {
  it("passes the configured language to the native engine", async () => {
    const { ocr, locale } = await load();
    const seen: Array<string[] | null | undefined> = [];
    ocr.setNativeRecognizeForTest(async (_input, _accuracy, langs) => {
      seen.push(langs);
      return { text: "ok", confidence: 1 };
    });

    await ocr.nativeOcrFile("scan.png", 1000);
    locale.setGameLocale("es");
    await ocr.nativeOcrFile("scan.png", 1000);

    expect(seen).toEqual([["en"], ["es"]]);
  });

  it("falls back to English when the native engine lacks the language pack", async () => {
    const { ocr, locale } = await load();
    const seen: Array<string[] | null | undefined> = [];
    ocr.setNativeRecognizeForTest(async (_input, _accuracy, langs) => {
      seen.push(langs);
      if (langs?.[0] === "es") throw new Error("language not installed");
      return { text: "english", confidence: 1 };
    });
    locale.setGameLocale("es");

    await expect(ocr.nativeOcrFile("scan.png", 1000)).resolves.toBe("english");
    expect(seen).toEqual([["es"], ["en"]]);
  });

  it("sends the configured language with every PowerShell server request", async () => {
    const { ocr, locale } = await load();
    Object.defineProperty(process, "platform", { value: "win32", configurable: true });
    const writes: string[] = [];
    spawnMock.mockImplementation(() => {
      const proc = new EventEmitter() as EventEmitter & Record<string, unknown>;
      const stdout = new EventEmitter() as EventEmitter & { setEncoding: () => void };
      stdout.setEncoding = () => {};
      proc.stdout = stdout;
      proc.stderr = new EventEmitter();
      proc.killed = false;
      proc.kill = () => {};
      proc.stdin = {
        write: (chunk: string) => {
          writes.push(chunk);
          const req = JSON.parse(chunk) as { id: string };
          queueMicrotask(() =>
            stdout.emit(
              "data",
              `${JSON.stringify({ id: req.id, ok: true, result: { text: "", lines: [] } })}\n`,
            ),
          );
        },
      };
      queueMicrotask(() => stdout.emit("data", "===OCR_SERVER_READY===\n"));
      return proc;
    });
    locale.setGameLocale("es");

    await ocr.ocrServer.runOCRStructured({ imagePath: "scan.png" }, 1000);

    expect(JSON.parse(writes[0]).lang).toBe("es");
  });
});
