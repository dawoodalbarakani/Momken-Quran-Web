import { NextRequest, NextResponse } from "next/server";

const DEFAULT_BASE_URL = "https://cdn.quran.ws/qvp/v0.9.0";
const ALLOWED_ASSET_PATTERN =
  /^(VERSION\.json|atlas\.qva|\d{3}\.qvp|\d{3}\.words\.json)$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ asset: string[] }> }
) {
  const { asset } = await context.params;
  if (!asset || asset.length !== 1 || !ALLOWED_ASSET_PATTERN.test(asset[0])) {
    return NextResponse.json(
      { error: "Invalid QVP asset path." },
      { status: 400 }
    );
  }

  const filename = asset[0];
  const baseUrl = (process.env.QVP_CDN_BASE_URL || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  const targetUrl = `${baseUrl}/${filename}`;

  try {
    const upstream = await fetch(targetUrl, {
      cache: filename === "VERSION.json" ? "no-store" : "force-cache",
      signal: AbortSignal.timeout(15_000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream returned HTTP ${upstream.status} for ${filename}` },
        { status: upstream.status }
      );
    }

    const buffer = await upstream.arrayBuffer();
    const contentType = filename.endsWith(".json")
      ? "application/json; charset=utf-8"
      : "application/octet-stream";

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control":
          filename === "VERSION.json"
            ? "public, max-age=300"
            : "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: `Failed to fetch ${filename}: ${message}` },
      { status: 502 }
    );
  }
}
