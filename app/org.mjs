import { createHash } from "node:crypto";
import { normalizeEmail, isValidEmail } from "./auth.mjs";
import { readJson, updateJson } from "./store.mjs";

export function emailId(email) {
  const clean = normalizeEmail(email);
  if (!isValidEmail(clean)) throw Error("Invalid email");
  return createHash("sha256").update(clean).digest("hex").slice(0, 24);
}

export function orgPath(orgId) {
  if (!/^[a-f0-9]{24}$/.test(orgId || "")) throw Error("Invalid org ID");
  return `orgs/${orgId}.json`;
}

export function userPath(email) {
  return `users/${emailId(email)}.json`;
}

export function parseEmailList(input, { max = 20, exclude = "" } = {}) {
  const excluded = normalizeEmail(exclude);
  const raw = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[\s,;]+/)
      : [];
  const seen = new Set();
  const out = [];
  for (const part of raw) {
    const email = normalizeEmail(part);
    if (!email) continue;
    if (!isValidEmail(email)) {
      throw Error(`Invalid email address: ${part.trim()}`);
    }
    if (email === excluded || seen.has(email)) continue;
    seen.add(email);
    out.push(email);
    if (out.length > max) {
      throw Error(`You can add up to ${max} email addresses.`);
    }
  }
  return out;
}

export async function getUserProfile(email) {
  const res = await readJson(userPath(email));
  return res?.data || null;
}

export async function getOrg(orgId) {
  if (!/^[a-f0-9]{24}$/.test(orgId || "")) return null;
  const res = await readJson(orgPath(orgId));
  return res?.data || null;
}

export function checkOrgMember(org, email) {
  if (!org) return { allowed: false, role: null, owner: false };
  const clean = normalizeEmail(email);
  if (clean === normalizeEmail(org.doctorEmail)) {
    return { allowed: true, role: "doctor", owner: true };
  }
  if ((org.extraDoctorEmails || []).includes(clean)) {
    return { allowed: true, role: "doctor", owner: false };
  }
  if ((org.receptionEmails || []).includes(clean)) {
    return { allowed: true, role: "reception", owner: false };
  }
  return { allowed: false, role: null, owner: false };
}

export async function resolveWorkspace(session) {
  const email = normalizeEmail(session.email);
  const profile = await getUserProfile(email);
  if (!profile) {
    return {
      user: {
        email,
        name: session.name,
        picture: session.picture,
      },
      profile: null,
      org: null,
      authorized: false,
      pending: false,
      isOwner: false,
    };
  }
  const orgId = profile.orgId || emailId(profile.doctorEmail || email);
  const org = await getOrg(orgId);

  if (profile.role === "doctor") {
    const member = checkOrgMember(org, email);
    const isOwner = !org || normalizeEmail(org.doctorEmail) === email;
    const authorized = isOwner || member.allowed;
    return {
      user: { email, name: session.name, picture: session.picture },
      profile: {
        name: org?.clinicName || profile.clinicName || "",
        role: "doctor",
        email,
        doctorEmail: org?.doctorEmail || email,
        receptionEmail: (org?.receptionEmails || [])[0] || "",
        receptionEmails: org?.receptionEmails || [],
        extraDoctorEmails: org?.extraDoctorEmails || [],
      },
      org: org
        ? {
            id: org.id,
            clinicName: org.clinicName,
            doctorEmail: org.doctorEmail,
            receptionEmails: org.receptionEmails || [],
            extraDoctorEmails: org.extraDoctorEmails || [],
            pendingRequests: authorized ? org.pendingRequests || [] : [],
          }
        : null,
      authorized,
      pending: false,
      isOwner,
    };
  }

  // Receptionist role
  const member = checkOrgMember(org, email);
  const authorized = member.allowed;
  const requestedDoctor = normalizeEmail(profile.doctorEmail || "");
  return {
    user: { email, name: session.name, picture: session.picture },
    profile: {
      name: org?.clinicName || profile.clinicName || "",
      role: "reception",
      email,
      doctorEmail: requestedDoctor,
      receptionEmail: email,
      receptionEmails: [],
      extraDoctorEmails: [],
    },
    org: org
      ? {
          id: org.id,
          clinicName: org.clinicName || profile.clinicName || "",
          doctorEmail: org.doctorEmail,
          receptionEmails: authorized ? org.receptionEmails || [] : [],
          extraDoctorEmails: authorized ? org.extraDoctorEmails || [] : [],
          pendingRequests: [],
        }
      : null,
    authorized,
    pending: !authorized,
    isOwner: false,
  };
}

export async function saveDoctorWorkspace(
  session,
  { clinicName, receptionEmail, receptionEmails, extraDoctorEmails },
) {
  const email = normalizeEmail(session.email);
  const name = String(clinicName || "").trim();
  if (!name || name.length > 90) {
    throw Error("Enter a doctor or clinic name.");
  }
  const orgId = emailId(email);
  const combinedReception = [
    ...(receptionEmail ? [receptionEmail] : []),
    ...(Array.isArray(receptionEmails)
      ? receptionEmails
      : receptionEmails
        ? String(receptionEmails).split(/[\s,;]+/)
        : []),
  ];
  const approvedReception = parseEmailList(combinedReception, {
    max: 25,
    exclude: email,
  });
  const approvedDoctors = parseEmailList(extraDoctorEmails, {
    max: 10,
    exclude: email,
  });

  await updateJson(
    orgPath(orgId),
    (org) => {
      org.id = orgId;
      org.doctorEmail = email;
      org.clinicName = name;
      org.receptionEmails = approvedReception;
      org.extraDoctorEmails = approvedDoctors;
      // Remove any pending requests that were just approved
      org.pendingRequests = (org.pendingRequests || []).filter(
        (r) =>
          !approvedReception.includes(normalizeEmail(r.email)) &&
          !approvedDoctors.includes(normalizeEmail(r.email)),
      );
      org.updatedAt = Date.now();
      return org;
    },
    () => ({
      id: orgId,
      doctorEmail: email,
      clinicName: name,
      receptionEmails: [],
      extraDoctorEmails: [],
      pendingRequests: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );

  await updateJson(
    userPath(email),
    (u) => {
      u.email = email;
      u.name = session.name || u.name || "";
      u.role = "doctor";
      u.orgId = orgId;
      u.doctorEmail = email;
      u.clinicName = name;
      u.updatedAt = Date.now();
      return u;
    },
    () => ({
      email,
      name: session.name || "",
      role: "doctor",
      orgId,
      doctorEmail: email,
      clinicName: name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );

  return resolveWorkspace(session);
}

export async function saveReceptionWorkspace(session, { clinicName, doctorEmail }) {
  const email = normalizeEmail(session.email);
  const targetDoctor = normalizeEmail(doctorEmail);
  if (!isValidEmail(targetDoctor)) {
    throw Error("Enter a valid doctor email address.");
  }
  if (targetDoctor === email) {
    throw Error(
      "Doctor email must be different from your receptionist email. Switch role to Doctor if this is your clinic.",
    );
  }
  const orgId = emailId(targetDoctor);
  const fallbackClinic = String(clinicName || "").trim().slice(0, 90);

  // Register pending join request on doctor's org if receptionist is not already authorized
  await updateJson(
    orgPath(orgId),
    (org) => {
      org.id = orgId;
      org.doctorEmail = targetDoctor;
      if (!org.clinicName && fallbackClinic) org.clinicName = fallbackClinic;
      const approved =
        (org.receptionEmails || []).includes(email) ||
        (org.extraDoctorEmails || []).includes(email);
      if (!approved) {
        const pending = (org.pendingRequests || []).filter(
          (r) => normalizeEmail(r.email) !== email,
        );
        pending.push({
          email,
          name: session.name || "",
          requestedAt: Date.now(),
        });
        org.pendingRequests = pending.slice(-30);
      }
      org.updatedAt = Date.now();
      return org;
    },
    () => ({
      id: orgId,
      doctorEmail: targetDoctor,
      clinicName: fallbackClinic,
      receptionEmails: [],
      extraDoctorEmails: [],
      pendingRequests: [
        { email, name: session.name || "", requestedAt: Date.now() },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );

  await updateJson(
    userPath(email),
    (u) => {
      u.email = email;
      u.name = session.name || u.name || "";
      u.role = "reception";
      u.orgId = orgId;
      u.doctorEmail = targetDoctor;
      u.clinicName = fallbackClinic || u.clinicName || "";
      u.updatedAt = Date.now();
      return u;
    },
    () => ({
      email,
      name: session.name || "",
      role: "reception",
      orgId,
      doctorEmail: targetDoctor,
      clinicName: fallbackClinic,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );

  return resolveWorkspace(session);
}

export async function decideReceptionRequest(session, { targetEmail, decision }) {
  const doctorEmail = normalizeEmail(session.email);
  const target = normalizeEmail(targetEmail);
  if (!isValidEmail(target)) throw Error("Invalid receptionist email.");
  if (!["approve", "decline", "remove"].includes(decision)) {
    throw Error("Invalid action.");
  }
  const orgId = emailId(doctorEmail);
  const existing = await getOrg(orgId);
  if (!existing || normalizeEmail(existing.doctorEmail) !== doctorEmail) {
    throw Error("Only the clinic owner can manage team members.");
  }

  await updateJson(
    orgPath(orgId),
    (org) => {
      org.pendingRequests = (org.pendingRequests || []).filter(
        (r) => normalizeEmail(r.email) !== target,
      );
      const list = (org.receptionEmails || []).filter(
        (e) => normalizeEmail(e) !== target,
      );
      if (decision === "approve") {
        list.push(target);
      }
      org.receptionEmails = [...new Set(list)];
      org.updatedAt = Date.now();
      return org;
    },
    () => existing,
  );

  return resolveWorkspace(session);
}
