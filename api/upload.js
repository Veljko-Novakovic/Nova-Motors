import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { requireAdmin, requireSameOrigin, sendJson } from "../lib/admin-auth.js";
import { getBlobToken } from "../lib/blob-storage.js";

export const config = {
  api: {
    bodyParser: { sizeLimit: "4mb" }
  }
};

function detectImage(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    sendJson(response, 405, { error: "Metod nije podržan." });
    return;
  }
  if (!requireSameOrigin(request, response) || !requireAdmin(request, response)) return;

  try {
    const base64 = request.body && request.body.base64;
    if (typeof base64 !== "string" || base64.length > 3_600_000) {
      sendJson(response, 400, { error: "Fotografija je prevelika." });
      return;
    }

    const bytes = Buffer.from(base64, "base64");
    if (bytes.length === 0 || bytes.length > 2_500_000) {
      sendJson(response, 400, { error: "Fotografija je prevelika ili prazna." });
      return;
    }

    const contentType = detectImage(bytes);
    if (!contentType) {
      sendJson(response, 400, { error: "Koristite JPG, PNG ili WebP fotografiju." });
      return;
    }

    const extension = contentType.split("/")[1];
    const blob = await put(`nova-motors/images/${randomUUID()}.${extension}`, bytes, {
      access: "public",
      addRandomSuffix: true,
      contentType,
      token: getBlobToken()
    });
    sendJson(response, 201, { url: blob.url });
  } catch (error) {
    console.error("Postavljanje fotografije nije uspjelo.", error);
    sendJson(response, 503, { error: "Fotografija nije sačuvana. Provjerite Vercel Blob podešavanja." });
  }
}
