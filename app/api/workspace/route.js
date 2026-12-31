import { getSession, sameOrigin } from "../../auth.mjs";
import {
  resolveWorkspace,
  saveDoctorWorkspace,
  saveReceptionWorkspace,
  decideReceptionRequest,
} from "../../org.mjs";

export const dynamic = "force-dynamic";

const fail = (message, status = 400) => Response.json({ message }, { status });

export async function GET(req) {
  const session = getSession(req);
  if (!session) return fail("Sign in required.", 401);
  try {
    const workspace = await resolveWorkspace(session);
    return Response.json(workspace, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to load clinic workspace.", 503);
  }
}

export async function POST(req) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const session = getSession(req);
  if (!session) return fail("Sign in required.", 401);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid request body.");
  const role = body.role;
  try {
    let workspace;
    if (role === "doctor") {
      workspace = await saveDoctorWorkspace(session, {
        clinicName: body.name,
        receptionEmail: body.receptionEmail,
        receptionEmails: body.receptionists,
        extraDoctorEmails: body.doctors,
      });
    } else if (role === "reception") {
      workspace = await saveReceptionWorkspace(session, {
        clinicName: body.name,
        doctorEmail: body.doctorEmail,
      });
    } else {
      return fail("Choose Doctor or Receptionist.");
    }
    return Response.json(workspace, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return fail(err.message || "Could not save workspace settings.", 400);
  }
}

export async function PATCH(req) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const session = getSession(req);
  if (!session) return fail("Sign in required.", 401);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid request body.");
  try {
    const workspace = await decideReceptionRequest(session, {
      targetEmail: body.email,
      decision: body.decision,
    });
    return Response.json(workspace, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return fail(err.message || "Could not update team access.", 400);
  }
}
