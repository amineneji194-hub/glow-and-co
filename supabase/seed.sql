-- ════════════════════════════════════════════════════════════════════════════
--  SEED — sprint démo Glow & Co
--  Un agenda vide ne vend rien. Ce seed remplit le catalogue réel, l'équipe et
--  ~40 rendez-vous répartis de façon crédible sur les 2 semaines à venir.
--  Tout est relatif à la date du jour : un `db reset` reste toujours « à jour ».
-- ════════════════════════════════════════════════════════════════════════════

-- ── Réglages salon (singleton) ─────────────────────────────────────────────
insert into salon_settings (id, instagram_url, facebook_url, google_maps_url)
values (
  1,
  'https://www.instagram.com/glowandco1/',
  'https://www.facebook.com/glowandco1/',
  'https://maps.google.com/?q=Glow+%26+Co+Boumhal+Bel+Air+Hammam-Lif'
)
on conflict (id) do update set
  instagram_url = excluded.instagram_url,
  facebook_url = excluded.facebook_url,
  google_maps_url = excluded.google_maps_url;

-- ── Horaires d'ouverture : 7j/7 10h–19h ────────────────────────────────────
insert into opening_hours (weekday, opens_at, closes_at)
select g, time '10:00', time '19:00' from generate_series(0, 6) g;

-- ── Types de ressources et ressources (informatif ; le moteur démo ne s'en sert pas) ─
insert into resource_types (name, slug) values
  ('Bac', 'bac'),
  ('Fauteuil coiffage', 'fauteuil'),
  ('Table manucure', 'table-manucure'),
  ('Cabine soin', 'cabine-soin'),
  ('Salle hammam', 'salle-hammam');

insert into resources (resource_type_id, name, sort_order)
select rt.id, x.name, x.ord from (values
  ('bac', 'Bac 1', 1),
  ('fauteuil', 'Fauteuil 1', 2),
  ('fauteuil', 'Fauteuil 2', 3),
  ('table-manucure', 'Table manucure', 4),
  ('cabine-soin', 'Cabine soin', 5),
  ('salle-hammam', 'Hammam', 6)
) as x(slug, name, ord)
join resource_types rt on rt.slug = x.slug;

-- ── Catégories ─────────────────────────────────────────────────────────────
insert into service_categories (name, slug, sort_order) values
  ('Cheveux', 'cheveux', 1),
  ('Make-up', 'make-up', 2),
  ('Ongles', 'ongles', 3),
  ('Soin du visage', 'soin-visage', 4),
  ('Microblading', 'microblading', 5),
  ('Hammam & Spa', 'hammam-spa', 6);

-- ── Prestations (vraies prestations Glow & Co, tarifs en millimes) ──────────
insert into services (
  category_id, name, description, duration_minutes, price_millimes, price_is_from,
  required_resource_type_id, requires_approval, followup_after_days, sort_order
)
select
  c.id, x.name, x.description, x.dur, x.price, x.is_from,
  rt.id, x.approval, x.followup, x.ord
from (values
  ('cheveux',      'Brushing',           'Brushing soigné, toutes longueurs.',                45,  25000,  false, 'fauteuil',      false, null, 1),
  ('cheveux',      'Coupe + brushing',   'Coupe personnalisée suivie d''un brushing.',        60,  45000,  false, 'fauteuil',      false, null, 2),
  ('cheveux',      'Coloration',         'Coloration professionnelle, à partir de.',          120, 90000,  true,  'fauteuil',      false, 56,   3),
  ('cheveux',      'Lissage protéine',   'Lissage à la protéine, longue tenue.',              180, 250000, true,  'fauteuil',      false, null, 4),
  ('cheveux',      'Soin capillaire',    'Soin profond réparateur au bac.',                   45,  40000,  false, 'bac',           false, null, 5),
  ('make-up',      'Make-up soirée',     'Maquillage soirée longue tenue.',                   60,  80000,  false, null,            false, null, 6),
  ('make-up',      'Make-up mariée',     'Maquillage mariée, essai inclus.',                  120, 250000, true,  null,            true,  null, 7),
  ('ongles',       'Manucure gel',       'Manucure semi-permanente au gel.',                  75,  45000,  false, 'table-manucure',false, null, 8),
  ('soin-visage',  'Soin du visage',     'Soin visage nettoyant et éclat.',                   60,  60000,  false, 'cabine-soin',   false, null, 9),
  ('microblading', 'Microblading',       'Restructuration des sourcils, retouche à 6 sem.',   120, 350000, false, 'cabine-soin',   false, 42,   10)
) as x(cat, name, description, dur, price, is_from, res_slug, approval, followup, ord)
join service_categories c on c.slug = x.cat
left join resource_types rt on rt.slug = x.res_slug;

-- ── Forfait (catalogue uniquement ; hors tunnel démo) ──────────────────────
insert into packages (name, description, price_millimes, requires_approval, sort_order)
values (
  'Hammam Spa Aroussa',
  'Forfait hammam de mariée : gommage, enveloppement, soin et brunch. Sur demande.',
  400000, true, 1
);

-- ── Équipe : 3 praticiennes (photos placeholder, à remplacer après la vente) ─
insert into staff (display_name, title, bio, photo_url, color, sort_order, commission_rate) values
  (
    'Safa Lazrag', 'Fondatrice · Make-up & Microblading',
    'Fondatrice de Glow & Co depuis 2019. Spécialiste maquillage mariée et microblading.',
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&q=80',
    '#8FA98B', 1, 0
  ),
  (
    'Ines Ben Ali', 'Coloriste & Coiffure',
    'Experte couleur, lissage et coiffure. Dix ans de métier.',
    'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=400&q=80',
    '#C8A24E', 2, 30
  ),
  (
    'Rania Trabelsi', 'Prothésiste ongulaire & Esthétique',
    'Manucure, soins du visage et make-up soirée.',
    'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400&q=80',
    '#B98BA9', 3, 30
  );

-- ── Qui fait quoi (spécialités) ─────────────────────────────────────────────
insert into service_staff (service_id, staff_id)
select s.id, st.id
from (values
  ('Brushing',         'Ines Ben Ali'),
  ('Coupe + brushing', 'Ines Ben Ali'),
  ('Coloration',       'Ines Ben Ali'),
  ('Lissage protéine', 'Ines Ben Ali'),
  ('Soin capillaire',  'Ines Ben Ali'),
  ('Make-up soirée',   'Safa Lazrag'),
  ('Make-up mariée',   'Safa Lazrag'),
  ('Microblading',     'Safa Lazrag'),
  ('Soin du visage',   'Safa Lazrag'),
  ('Manucure gel',     'Rania Trabelsi'),
  ('Soin du visage',   'Rania Trabelsi'),
  ('Make-up soirée',   'Rania Trabelsi')
) as m(svc, stf)
join services s on s.name = m.svc
join staff st on st.display_name = m.stf;

-- ── Horaires de travail : chacune un jour de repos → agenda réaliste ────────
-- Safa off lundi (1) ; Ines off mardi (2) ; Rania off dimanche (0).
insert into staff_schedules (staff_id, weekday, starts_at, ends_at)
select st.id, wd, time '10:00', time '19:00'
from staff st
cross join generate_series(0, 6) wd
where not (
  (st.display_name = 'Safa Lazrag' and wd = 1) or
  (st.display_name = 'Ines Ben Ali' and wd = 2) or
  (st.display_name = 'Rania Trabelsi' and wd = 0)
);

-- ── Clientes (noms tunisiens, téléphones valides) ──────────────────────────
insert into clients (first_name, last_name, phone, acquisition_source) values
  ('Emna',   'Ben Salah',   '22145210', 'instagram'),
  ('Yasmine','Trabelsi',    '55300118', 'instagram'),
  ('Nour',   'Gharbi',      '98220447', 'facebook'),
  ('Sarra',  'Jebali',      '21360902', 'instagram'),
  ('Mariem', 'Bouazizi',    '52410733', 'bouche-à-oreille'),
  ('Amira',  'Chaabane',    '94510028', 'instagram'),
  ('Khaoula','Mabrouk',     '23880164', 'facebook'),
  ('Syrine', 'Khelifi',     '55142390', 'instagram'),
  ('Farah',  'Ben Youssef', '97330615', 'passage'),
  ('Cyrine', 'Hamdi',       '20770481', 'instagram'),
  ('Molka',  'Sassi',       '53620907', 'facebook'),
  ('Eya',    'Ayari',       '99110253', 'instagram'),
  ('Aya',    'Ben Amor',    '24500619', 'bouche-à-oreille'),
  ('Wafa',   'Nasri',       '56830142', 'instagram'),
  ('Salma',  'Baccouche',   '92240578', 'facebook'),
  ('Dorra',  'Mejri',       '21990304', 'instagram'),
  ('Ghada',  'Ferchichi',   '54710266', 'passage'),
  ('Asma',   'Ben Hassine', '96420839', 'instagram'),
  ('Hiba',   'Zouari',      '22630715', 'instagram'),
  ('Rym',    'Bouzid',      '50180492', 'facebook'),
  ('Sabrine','Ben Romdhane','93550107', 'instagram'),
  ('Meriem', 'Chebbi',      '27340188', 'bouche-à-oreille'),
  ('Ons',    'Lahmar',      '58900231', 'instagram'),
  ('Ines',   'Saidi',       '95260470', 'facebook');

-- ── ~40 rendez-vous répartis sur les 14 prochains jours ────────────────────
-- Samedi chargé, mardi creux (après-midi seulement), trous naturels entre RDV.
do $$
declare
  today          date := (now() at time zone 'Africa/Tunis')::date;
  d              date;
  dow            int;
  s              record;
  staff_services uuid[];
  n              int;
  i              int;
  cur            time;
  start_hour     time;
  chosen         uuid;
  svc_dur        int;
  svc_price      int;
  slot_start     timestamptz;
  slot_end       timestamptz;
  cli            uuid;
  appt           uuid;
  st             appointment_status;
  gap            int;
  total          int := 0;
  target         int := 40;
begin
  for d in select generate_series(today, today + 13, interval '1 day')::date loop
    exit when total >= target;
    dow := extract(dow from d)::int;

    for s in select id, display_name from staff order by sort_order loop
      exit when total >= target;

      -- pas de RDV un jour de repos
      if not exists (
        select 1 from staff_schedules ss where ss.staff_id = s.id and ss.weekday = dow
      ) then
        continue;
      end if;

      select array_agg(service_id) into staff_services
      from service_staff where staff_id = s.id;
      if staff_services is null then continue; end if;

      -- nombre de RDV selon le jour de la semaine (+ un peu d'aléa)
      n := case dow
        when 6 then 4   -- samedi chargé
        when 5 then 3   -- vendredi
        when 0 then 3   -- dimanche
        when 3 then 2
        when 4 then 2
        when 1 then 1   -- lundi léger
        when 2 then 1   -- mardi creux
        else 2
      end;
      n := n + floor(random() * 2)::int;

      -- mardi : matinée creuse, on démarre l'après-midi
      start_hour := case when dow = 2 then time '14:00' else time '10:00' end;
      cur := start_hour;

      i := 0;
      while i < n and total < target loop
        chosen := staff_services[1 + floor(random() * array_length(staff_services, 1))::int];
        select duration_minutes,
               coalesce(
                 (select price_override from service_staff where service_id = chosen and staff_id = s.id),
                 price_millimes
               )
          into svc_dur, svc_price
        from services where id = chosen;

        exit when (cur + make_interval(mins => svc_dur)) > time '19:00';

        slot_start := timezone('Africa/Tunis', (d + cur)::timestamp);
        slot_end   := slot_start + make_interval(mins => svc_dur);

        select id into cli from clients order by random() limit 1;

        st := case
          when slot_end <= now() then 'completed'::appointment_status
          when slot_start <= now() and slot_end > now() then 'in_progress'::appointment_status
          when random() < 0.12 then 'pending'::appointment_status
          else 'confirmed'::appointment_status
        end;

        insert into appointments (client_id, status, source, starts_at, ends_at, total_millimes)
        values (
          cli, st,
          (array['online','phone','walk_in','instagram']::booking_source[])[1 + floor(random() * 4)::int],
          slot_start, slot_end, svc_price
        )
        returning id into appt;

        insert into appointment_items (appointment_id, service_id, staff_id, starts_at, ends_at, price_millimes)
        values (appt, chosen, s.id, slot_start, slot_end, svc_price);

        total := total + 1;
        i := i + 1;

        -- trou naturel entre deux RDV
        gap := (array[0, 0, 15, 30, 45, 60])[1 + floor(random() * 6)::int];
        cur := cur + make_interval(mins => svc_dur + gap);
      end loop;
    end loop;
  end loop;

  raise notice 'Seed : % rendez-vous créés', total;
end $$;

-- ── Modèles de notification (repli wa.me) ──────────────────────────────────
insert into notification_templates (key, channel, body, variables) values
  (
    'booking_confirmed', 'whatsapp_link',
    'Bonjour {{first_name}} 🌿 Votre rendez-vous chez Glow & Co est confirmé le {{date}} à {{time}} pour {{service}}. À très vite ! 📍 Boumhal Bel Air, Hammam-Lif.',
    array['first_name', 'date', 'time', 'service']
  ),
  (
    'reminder', 'whatsapp_link',
    'Rappel 🌸 Votre rendez-vous Glow & Co est demain {{date}} à {{time}} ({{service}}). Au plaisir de vous recevoir !',
    array['date', 'time', 'service']
  );
