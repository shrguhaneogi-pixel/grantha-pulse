export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  return Response.json({
    ok: true,
    keyConfigured: Boolean(process.env.SARVAM_API_KEY),
    languagesCount: 10,
    products: [
      "Sarvam 105B",
      "Mayura",
      "Bulbul",
      "Saaras",
      "Sarvam Prism",
      "Token Factory",
      "Document AI",
      "Dictate",
      "Content Studio (Voice Cloning)",
    ],
  });
}
