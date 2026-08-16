import { createClient } from "@/lib/supabase/server";

export type CatalogService = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_millimes: number;
  price_is_from: boolean;
  requires_approval: boolean;
  bookable_online: boolean;
  category_id: string;
};

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  services: CatalogService[];
};

export type StaffMember = {
  id: string;
  display_name: string;
  title: string | null;
  bio: string | null;
  photo_url: string | null;
};

export type PackageOffer = {
  id: string;
  name: string;
  description: string | null;
  price_millimes: number;
};

export type SalonSettings = {
  name: string;
  phone: string;
  address: string;
  instagram_url: string | null;
  facebook_url: string | null;
  google_maps_url: string | null;
};

// Données de la vitrine : catalogue groupé par catégorie, équipe, forfaits, infos.
export async function getVitrineData() {
  const supabase = await createClient();
  const [cats, svcs, staff, pkgs, settings] = await Promise.all([
    supabase
      .from("service_categories")
      .select("id, name, slug, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("services")
      .select(
        "id, name, description, duration_minutes, price_millimes, price_is_from, requires_approval, bookable_online, category_id, sort_order",
      )
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("staff")
      .select("id, display_name, title, bio, photo_url, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("packages")
      .select("id, name, description, price_millimes, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("salon_settings")
      .select(
        "name, phone, address, instagram_url, facebook_url, google_maps_url",
      )
      .eq("id", 1)
      .single(),
  ]);

  const services = (svcs.data ?? []) as CatalogService[];
  const categories: CatalogCategory[] = (cats.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    services: services.filter((s) => s.category_id === c.id),
  }));

  return {
    categories: categories.filter((c) => c.services.length > 0),
    staff: (staff.data ?? []) as StaffMember[],
    packages: (pkgs.data ?? []) as PackageOffer[],
    settings: (settings.data ?? null) as SalonSettings | null,
  };
}

export type BookingService = {
  id: string;
  name: string;
  duration_minutes: number;
  price_millimes: number;
  price_is_from: boolean;
  requires_approval: boolean;
  category_id: string;
};

// Données du tunnel : prestations réservables, équipe, et qui fait quoi.
export async function getBookingData() {
  const supabase = await createClient();
  const [svcs, staff, ss, cats] = await Promise.all([
    supabase
      .from("services")
      .select(
        "id, name, duration_minutes, price_millimes, price_is_from, requires_approval, category_id, sort_order",
      )
      .eq("is_active", true)
      .eq("bookable_online", true)
      .order("sort_order"),
    supabase
      .from("staff")
      .select("id, display_name, title, photo_url, sort_order")
      .eq("is_active", true)
      .eq("bookable_online", true)
      .order("sort_order"),
    supabase.from("service_staff").select("service_id, staff_id"),
    supabase
      .from("service_categories")
      .select("id, name, slug, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  return {
    services: (svcs.data ?? []) as BookingService[],
    staff: (staff.data ?? []) as Array<
      Pick<StaffMember, "id" | "display_name" | "title" | "photo_url">
    >,
    serviceStaff: (ss.data ?? []) as Array<{
      service_id: string;
      staff_id: string;
    }>,
    categories: (cats.data ?? []) as Array<{
      id: string;
      name: string;
      slug: string;
    }>,
  };
}
