// Crée (ou met à jour) le compte owner de démonstration.
// Local : node --env-file=.env.local scripts/seed-admin.mjs
// Cloud : exporter NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY puis lancer.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL ?? "owner@glowandco.tn";
const password = process.env.ADMIN_PASSWORD ?? "glowandco2019";

if (!url || !key) {
  console.error(
    "Manque NEXT_PUBLIC_SUPABASE_URL et/ou SUPABASE_SERVICE_ROLE_KEY dans l'environnement.",
  );
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userId;
const { data: created, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});

if (error) {
  if (/already|exists|registered/i.test(error.message)) {
    const { data: list, error: listErr } = await admin.auth.admin.listUsers();
    if (listErr) throw listErr;
    userId = list.users.find((u) => u.email === email)?.id;
    if (!userId) throw new Error("Utilisateur existant introuvable : " + email);
  } else {
    throw error;
  }
} else {
  userId = created.user.id;
}

const { error: profileErr } = await admin
  .from("profiles")
  .upsert({ id: userId, role: "owner", full_name: "Safa Lazrag" });
if (profileErr) throw profileErr;

console.log(`✓ Compte owner prêt : ${email} (${userId})`);
