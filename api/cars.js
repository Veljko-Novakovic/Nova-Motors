import { list, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { requireAdmin, requireSameOrigin, sendJson } from "../lib/admin-auth.js";
import { getBlobToken } from "../lib/blob-storage.js";

const DATA_PATH = "nova-motors/cars.json";
const IMAGE_HOST_SUFFIX = ".public.blob.vercel-storage.com";
const MAX_LISTING_IMAGES = 14;

class ListingValidationError extends Error {}

async function readListings() {
  const token = getBlobToken();
  const { blobs } = await list({ prefix: DATA_PATH, limit: 1, token });
  if (blobs.length === 0) return [];

  const response = await fetch(blobs[0].url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Čitanje oglasa nije uspjelo (${response.status}).`);

  const listings = await response.json();
  if (!Array.isArray(listings)) throw new Error("Sačuvani oglasi imaju neispravan format.");
  return listings;
}

function text(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function optionalNumber(value, min, max) {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : undefined;
}

function validateListing(body) {
  const make = text(body.make, 60);
  const model = text(body.model, 80);
  if (!make || !model) throw new ListingValidationError("Unesite marku i model.");

  const year = optionalNumber(body.year, 1886, new Date().getFullYear() + 1);
  const price = optionalNumber(body.price, 0, 100000000);
  const mileage = optionalNumber(body.mileage, 0, 10000000);
  if (year === undefined || price === undefined || mileage === undefined) {
    throw new ListingValidationError("Provjerite godinu, cijenu i kilometražu.");
  }

  const images = Array.isArray(body.images) ? body.images : [];
  if (images.length > MAX_LISTING_IMAGES) {
    throw new ListingValidationError(`Možete dodati najviše ${MAX_LISTING_IMAGES} fotografija.`);
  }
  for (const image of images) {
    let url;
    try {
      url = new URL(image);
    } catch {
      throw new ListingValidationError("Fotografija oglasa nije ispravna.");
    }
    if (url.protocol !== "https:" || !url.hostname.endsWith(IMAGE_HOST_SUFFIX)) {
      throw new ListingValidationError("Fotografija mora biti postavljena kroz formu na sajtu.");
    }
  }

  const description = text(body.description, 3000)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 30);
  const color = /^#[\da-f]{6}$/i.test(body.color) ? body.color : "#56544e";

  return {
    id: randomUUID(),
    make,
    model,
    trim: text(body.trim, 80),
    year,
    price,
    mileage,
    fuel: text(body.fuel, 40),
    engine: text(body.engine, 60),
    power: text(body.power, 40),
    gearbox: text(body.gearbox, 40),
    drive: text(body.drive, 40),
    package: text(body.package, 80),
    body: text(body.body, 40) || "Ostalo",
    tag: text(body.tag, 40) || model,
    color,
    images,
    description
  };
}

export default async function handler(request, response) {
  if (request.method === "GET") {
    try {
      sendJson(response, 200, { cars: await readListings() });
    } catch (error) {
      console.error("Učitavanje oglasa nije uspjelo.", error);
      sendJson(response, 503, { error: "Oglasi trenutno nijesu dostupni." });
    }
    return;
  }

  if (request.method === "PUT") {
    if (!requireSameOrigin(request, response) || !requireAdmin(request, response)) return;

    try {
      const id = text(request.body && request.body.id, 100);
      if (!id) {
        sendJson(response, 400, { error: "Označen je neispravan oglas." });
        return;
      }
      const listings = await readListings();
      const index = listings.findIndex((listing) => listing && listing.id === id);
      if (index < 0) {
        sendJson(response, 404, { error: "Oglas nije pronađen." });
        return;
      }

      const updated = validateListing({ ...request.body, id });
      updated.id = id;
      listings[index] = updated;
      await put(DATA_PATH, JSON.stringify(listings), {
        access: "public",
        allowOverwrite: true,
        contentType: "application/json",
        cacheControlMaxAge: 60,
        token: getBlobToken()
      });
      sendJson(response, 200, { car: updated });
    } catch (error) {
      if (error instanceof ListingValidationError) {
        sendJson(response, 400, { error: error.message });
        return;
      }
      console.error("Izmjena oglasa nije uspjela.", error);
      sendJson(response, 503, { error: "Oglas nije izmijenjen. Pokušajte ponovo." });
    }
    return;
  }

  if (request.method === "DELETE") {
    if (!requireSameOrigin(request, response) || !requireAdmin(request, response)) return;

    try {
      const id = text(request.body && request.body.id, 100);
      if (!id) {
        sendJson(response, 400, { error: "Označen je neispravan oglas." });
        return;
      }
      const listings = await readListings();
      const remaining = listings.filter((listing) => listing && listing.id !== id);
      if (remaining.length === listings.length) {
        sendJson(response, 404, { error: "Oglas nije pronađen." });
        return;
      }
      await put(DATA_PATH, JSON.stringify(remaining), {
        access: "public",
        allowOverwrite: true,
        contentType: "application/json",
        cacheControlMaxAge: 60,
        token: getBlobToken()
      });
      sendJson(response, 200, { deletedId: id });
    } catch (error) {
      console.error("Brisanje oglasa nije uspjelo.", error);
      sendJson(response, 503, { error: "Oglas nije obrisan. Pokušajte ponovo." });
    }
    return;
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST, PUT, DELETE");
    sendJson(response, 405, { error: "Metod nije podržan." });
    return;
  }

  if (!requireSameOrigin(request, response) || !requireAdmin(request, response)) return;

  try {
    const listing = validateListing(request.body || {});
    const listings = await readListings();
    listings.unshift(listing);
    await put(DATA_PATH, JSON.stringify(listings), {
      access: "public",
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
      token: getBlobToken()
    });
    sendJson(response, 201, { car: listing });
  } catch (error) {
    if (error instanceof ListingValidationError) {
      sendJson(response, 400, { error: error.message });
      return;
    }
    console.error("Čuvanje oglasa nije uspjelo.", error);
    sendJson(response, 503, { error: "Oglas nije sačuvan. Provjerite Vercel Blob podešavanja i pokušajte ponovo." });
  }
}
