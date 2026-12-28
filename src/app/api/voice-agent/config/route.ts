export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const appId = process.env.SARVAM_VOICE_AGENT_ID?.trim() || null;
  const orgId = process.env.SARVAM_ORG_ID?.trim() || null;
  const workspaceId = process.env.SARVAM_WORKSPACE_ID?.trim() || null;
  const apiKeyConfigured = Boolean(
    process.env.SARVAM_VOICE_API_KEY?.trim() ||
      process.env.SARVAM_API_KEY?.trim(),
  );
  const voiceApiKeyConfigured = Boolean(
    process.env.SARVAM_VOICE_API_KEY?.trim(),
  );

  const missing: string[] = [];
  if (!apiKeyConfigured) missing.push("SARVAM_API_KEY");
  if (!appId) missing.push("SARVAM_VOICE_AGENT_ID");
  if (!orgId) missing.push("SARVAM_ORG_ID");
  if (!workspaceId) missing.push("SARVAM_WORKSPACE_ID");

  return Response.json({
    configured: missing.length === 0,
    appId,
    orgId,
    workspaceId,
    apiKeyConfigured,
    voiceApiKeyConfigured,
    missing,
  });
}
