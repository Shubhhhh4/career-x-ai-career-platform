import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const zipPath = path.join(process.cwd(), "career-x-ai-career-platform.zip");

    if (!fs.existsSync(zipPath)) {
      execSync(
        `git archive --format=zip --prefix=career-x-ai-career-platform/ -o "${zipPath}" HEAD`,
        { cwd: process.cwd() }
      );
    }

    const fileBuffer = fs.readFileSync(zipPath);

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="career-x-ai-career-platform.zip"',
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Failed to stream source archive:", err);
    return Response.json(
      { error: "Unable to generate source ZIP archive." },
      { status: 500 }
    );
  }
}
