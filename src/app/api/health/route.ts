export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const products = [
    "Sarvam 105B",
    "Mayura",
    "Bulbul",
    "Saaras",
    "Sarvam Prism",
    "Token Factory",
    "Document AI",
    "Dictate",
    "Content Studio (Voice Cloning)",
    "Voice Agents",
    "Cowork / Managed Agents",
  ];

  const voiceAgentConfigured = Boolean(
    process.env.SARVAM_VOICE_AGENT_ID?.trim() &&
      process.env.SARVAM_ORG_ID?.trim() &&
      process.env.SARVAM_WORKSPACE_ID?.trim() &&
      (process.env.SARVAM_VOICE_API_KEY?.trim() ||
        process.env.SARVAM_API_KEY?.trim()),
  );

  const coworkConfigured = Boolean(process.env.SARVAM_API_KEY?.trim());

  return Response.json({
    ok: true,
    keyConfigured: Boolean(process.env.SARVAM_API_KEY),
    languagesCount: 10,
    productsCount: products.length,
    voiceAgentConfigured,
    coworkConfigured,
    products,
  });
}
