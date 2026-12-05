export function getBlobToken() {
  const token = process.env.NOVA_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("Vercel Blob token nije podešen.");
  return token;
}
