import { sha256Hex } from "./qvp-data-repository";
import type { QvpEngine, QvpGlobalNamespace } from "./types";

const EXPECTED_WASM_SHA256 =
  "8eb57196480963414a9d95165d851cbe7c29747b27b09c392301b2887eb05f1e";

declare global {
  interface Window {
    QVP?: QvpGlobalNamespace;
  }
}

let scriptPromise: Promise<QvpGlobalNamespace> | null = null;
let wasmPromise: Promise<Uint8Array> | null = null;

export function loadQvpScript(): Promise<QvpGlobalNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("QVP can only initialize in the browser."));
  }
  if (window.QVP) {
    return Promise.resolve(window.QVP);
  }
  if (!scriptPromise) {
    scriptPromise = new Promise<QvpGlobalNamespace>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/qvp/qvp.js";
      script.async = true;
      script.onload = () => {
        if (window.QVP) {
          resolve(window.QVP);
        } else {
          scriptPromise = null;
          reject(new Error("QVP script loaded without global QVP namespace."));
        }
      };
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Failed to load /qvp/qvp.js."));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

async function loadVerifiedWasmBytes(): Promise<Uint8Array> {
  if (!wasmPromise) {
    wasmPromise = (async () => {
      const response = await fetch("/qvp/qvp_ffi.wasm");
      if (!response.ok) {
        throw new Error(
          `Failed to fetch /qvp/qvp_ffi.wasm (HTTP ${response.status}).`
        );
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      const digest = await sha256Hex(bytes);
      if (digest !== EXPECTED_WASM_SHA256) {
        throw new Error("QVP WebAssembly engine checksum mismatch.");
      }
      return bytes;
    })().catch((err: unknown) => {
      wasmPromise = null;
      throw err;
    });
  }
  return wasmPromise;
}

export async function initQvpWebEngine(): Promise<{
  qvp: QvpGlobalNamespace;
  engine: QvpEngine;
}> {
  const [qvp, wasmBytes] = await Promise.all([
    loadQvpScript(),
    loadVerifiedWasmBytes(),
  ]);
  const engine = await qvp.QvpEngine.init(wasmBytes);
  return { qvp, engine };
}
