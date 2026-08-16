export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      appointment_groups: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          label: string | null
          note: string | null
          organizer_client_id: string | null
          package_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          note?: string | null
          organizer_client_id?: string | null
          package_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          note?: string | null
          organizer_client_id?: string | null
          package_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointment_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_groups_organizer_client_id_fkey"
            columns: ["organizer_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_groups_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_items: {
        Row: {
          appointment_id: string
          created_at: string
          ends_at: string
          id: string
          position: number
          price_millimes: number
          resource_id: string | null
          service_id: string
          staff_id: string
          starts_at: string
        }
        Insert: {
          appointment_id: string
          created_at?: string
          ends_at: string
          id?: string
          position?: number
          price_millimes: number
          resource_id?: string | null
          service_id: string
          staff_id: string
          starts_at: string
        }
        Update: {
          appointment_id?: string
          created_at?: string
          ends_at?: string
          id?: string
          position?: number
          price_millimes?: number
          resource_id?: string | null
          service_id?: string
          staff_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_items_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_items_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_items_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_status_history: {
        Row: {
          appointment_id: string
          changed_at: string
          changed_by: string | null
          from_status: Database["public"]["Enums"]["appointment_status"] | null
          id: string
          note: string | null
          to_status: Database["public"]["Enums"]["appointment_status"]
        }
        Insert: {
          appointment_id: string
          changed_at?: string
          changed_by?: string | null
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          id?: string
          note?: string | null
          to_status: Database["public"]["Enums"]["appointment_status"]
        }
        Update: {
          appointment_id?: string
          changed_at?: string
          changed_by?: string | null
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          id?: string
          note?: string | null
          to_status?: Database["public"]["Enums"]["appointment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "appointment_status_history_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          client_id: string
          client_note: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          group_id: string | null
          id: string
          internal_note: string | null
          manage_token: string
          package_id: string | null
          source: Database["public"]["Enums"]["booking_source"]
          starts_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          total_millimes: number
          updated_at: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_id: string
          client_note?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          group_id?: string | null
          id?: string
          internal_note?: string | null
          manage_token?: string
          package_id?: string | null
          source?: Database["public"]["Enums"]["booking_source"]
          starts_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          total_millimes?: number
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_id?: string
          client_note?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          group_id?: string | null
          id?: string
          internal_note?: string | null
          manage_token?: string
          package_id?: string | null
          source?: Database["public"]["Enums"]["booking_source"]
          starts_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          total_millimes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "appointment_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_slots: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          reason: string | null
          resource_id: string | null
          staff_id: string | null
          starts_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          reason?: string | null
          resource_id?: string | null
          staff_id?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          reason?: string | null
          resource_id?: string | null
          staff_id?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_slots_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_slots_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_slots_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_sessions: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          counted_cash_millimes: number | null
          discrepancy_millimes: number | null
          expected_cash_millimes: number | null
          id: string
          notes: string | null
          opened_at: string
          opened_by: string
          opening_float_millimes: number
        }
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          counted_cash_millimes?: number | null
          discrepancy_millimes?: number | null
          expected_cash_millimes?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by: string
          opening_float_millimes?: number
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          counted_cash_millimes?: number | null
          discrepancy_millimes?: number | null
          expected_cash_millimes?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by?: string
          opening_float_millimes?: number
        }
        Relationships: [
          {
            foreignKeyName: "cash_sessions_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_sessions_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_photos: {
        Row: {
          appointment_id: string | null
          caption: string | null
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          storage_path: string
        }
        Insert: {
          appointment_id?: string | null
          caption?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          storage_path: string
        }
        Update: {
          appointment_id?: string | null
          caption?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_photos_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_photos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_photos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          acquisition_source: string | null
          allergies: string | null
          birthdate: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          first_name: string
          gender: string | null
          id: string
          is_blocked: boolean
          last_name: string | null
          last_visit_at: string | null
          late_cancel_count: number
          marketing_consent: boolean
          no_show_count: number
          notes: string | null
          phone: string
          photo_consent: boolean
          technical_notes: string | null
          total_spent_millimes: number
          updated_at: string
          visits_count: number
        }
        Insert: {
          acquisition_source?: string | null
          allergies?: string | null
          birthdate?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          first_name: string
          gender?: string | null
          id?: string
          is_blocked?: boolean
          last_name?: string | null
          last_visit_at?: string | null
          late_cancel_count?: number
          marketing_consent?: boolean
          no_show_count?: number
          notes?: string | null
          phone: string
          photo_consent?: boolean
          technical_notes?: string | null
          total_spent_millimes?: number
          updated_at?: string
          visits_count?: number
        }
        Update: {
          acquisition_source?: string | null
          allergies?: string | null
          birthdate?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          is_blocked?: boolean
          last_name?: string | null
          last_visit_at?: string | null
          late_cancel_count?: number
          marketing_consent?: boolean
          no_show_count?: number
          notes?: string | null
          phone?: string
          photo_consent?: boolean
          technical_notes?: string | null
          total_spent_millimes?: number
          updated_at?: string
          visits_count?: number
        }
        Relationships: []
      }
      closures: {
        Row: {
          ends_on: string
          id: string
          reason: string | null
          starts_on: string
        }
        Insert: {
          ends_on: string
          id?: string
          reason?: string | null
          starts_on: string
        }
        Update: {
          ends_on?: string
          id?: string
          reason?: string | null
          starts_on?: string
        }
        Relationships: []
      }
      notification_templates: {
        Row: {
          body: string
          channel: Database["public"]["Enums"]["notification_channel"]
          id: string
          is_active: boolean
          key: string
          provider_template_name: string | null
          updated_at: string
          variables: string[]
        }
        Insert: {
          body: string
          channel: Database["public"]["Enums"]["notification_channel"]
          id?: string
          is_active?: boolean
          key: string
          provider_template_name?: string | null
          updated_at?: string
          variables?: string[]
        }
        Update: {
          body?: string
          channel?: Database["public"]["Enums"]["notification_channel"]
          id?: string
          is_active?: boolean
          key?: string
          provider_template_name?: string | null
          updated_at?: string
          variables?: string[]
        }
        Relationships: []
      }
      notifications: {
        Row: {
          appointment_id: string | null
          attempts: number
          channel: Database["public"]["Enums"]["notification_channel"]
          client_id: string | null
          created_at: string
          id: string
          last_error: string | null
          payload: Json
          provider_message_id: string | null
          rendered_body: string | null
          scheduled_for: string
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_status"]
          template_key: string
          to_phone: string
        }
        Insert: {
          appointment_id?: string | null
          attempts?: number
          channel: Database["public"]["Enums"]["notification_channel"]
          client_id?: string | null
          created_at?: string
          id?: string
          last_error?: string | null
          payload?: Json
          provider_message_id?: string | null
          rendered_body?: string | null
          scheduled_for?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          template_key: string
          to_phone: string
        }
        Update: {
          appointment_id?: string | null
          attempts?: number
          channel?: Database["public"]["Enums"]["notification_channel"]
          client_id?: string | null
          created_at?: string
          id?: string
          last_error?: string | null
          payload?: Json
          provider_message_id?: string | null
          rendered_body?: string | null
          scheduled_for?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          template_key?: string
          to_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      occupancy_blocks: {
        Row: {
          active: boolean
          appointment_item_id: string | null
          blocked_slot_id: string | null
          created_at: string
          during: unknown
          id: string
          kind: Database["public"]["Enums"]["occupancy_kind"]
          subject_id: string
          time_off_id: string | null
        }
        Insert: {
          active?: boolean
          appointment_item_id?: string | null
          blocked_slot_id?: string | null
          created_at?: string
          during: unknown
          id?: string
          kind: Database["public"]["Enums"]["occupancy_kind"]
          subject_id: string
          time_off_id?: string | null
        }
        Update: {
          active?: boolean
          appointment_item_id?: string | null
          blocked_slot_id?: string | null
          created_at?: string
          during?: unknown
          id?: string
          kind?: Database["public"]["Enums"]["occupancy_kind"]
          subject_id?: string
          time_off_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "occupancy_blocks_appointment_item_fk"
            columns: ["appointment_item_id"]
            isOneToOne: false
            referencedRelation: "appointment_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occupancy_blocks_blocked_slot_fk"
            columns: ["blocked_slot_id"]
            isOneToOne: false
            referencedRelation: "blocked_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occupancy_blocks_time_off_fk"
            columns: ["time_off_id"]
            isOneToOne: false
            referencedRelation: "staff_time_off"
            referencedColumns: ["id"]
          },
        ]
      }
      opening_hours: {
        Row: {
          closes_at: string
          id: string
          is_closed: boolean
          opens_at: string
          weekday: number
        }
        Insert: {
          closes_at: string
          id?: string
          is_closed?: boolean
          opens_at: string
          weekday: number
        }
        Update: {
          closes_at?: string
          id?: string
          is_closed?: boolean
          opens_at?: string
          weekday?: number
        }
        Relationships: []
      }
      package_items: {
        Row: {
          delay_after_previous_minutes: number
          id: string
          package_id: string
          position: number
          service_id: string
        }
        Insert: {
          delay_after_previous_minutes?: number
          id?: string
          package_id: string
          position: number
          service_id: string
        }
        Update: {
          delay_after_previous_minutes?: number
          id?: string
          package_id?: string
          position?: number
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_items_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          bookable_online: boolean
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price_millimes: number
          requires_approval: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          bookable_online?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price_millimes: number
          requires_approval?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          bookable_online?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price_millimes?: number
          requires_approval?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_millimes: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          received_by: string
          reference: string | null
          ticket_id: string
        }
        Insert: {
          amount_millimes: number
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          received_by: string
          reference?: string | null
          ticket_id: string
        }
        Update: {
          amount_millimes?: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          received_by?: string
          reference?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          cost_millimes: number | null
          created_at: string
          id: string
          is_active: boolean
          low_stock_threshold: number
          name: string
          price_millimes: number
          sku: string | null
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          brand?: string | null
          cost_millimes?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name: string
          price_millimes: number
          sku?: string | null
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          brand?: string | null
          cost_millimes?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name?: string
          price_millimes?: number
          sku?: string | null
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      resource_types: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      resources: {
        Row: {
          capacity: number
          created_at: string
          id: string
          is_active: boolean
          name: string
          resource_type_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          capacity?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          resource_type_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          capacity?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          resource_type_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resources_resource_type_id_fkey"
            columns: ["resource_type_id"]
            isOneToOne: false
            referencedRelation: "resource_types"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          appointment_id: string | null
          client_id: string
          comment: string | null
          created_at: string
          id: string
          is_published: boolean
          rating: number
        }
        Insert: {
          appointment_id?: string | null
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          rating: number
        }
        Update: {
          appointment_id?: string | null
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      salon_settings: {
        Row: {
          address: string
          cancellation_window_hours: number
          currency: string
          facebook_url: string | null
          google_maps_url: string | null
          id: number
          instagram_url: string | null
          max_advance_days: number
          min_lead_time_minutes: number
          name: string
          no_show_threshold: number
          online_booking_enabled: boolean
          phone: string
          reminder_hours_before: number
          slot_granularity_minutes: number
          timezone: string
          updated_at: string
        }
        Insert: {
          address?: string
          cancellation_window_hours?: number
          currency?: string
          facebook_url?: string | null
          google_maps_url?: string | null
          id?: number
          instagram_url?: string | null
          max_advance_days?: number
          min_lead_time_minutes?: number
          name?: string
          no_show_threshold?: number
          online_booking_enabled?: boolean
          phone?: string
          reminder_hours_before?: number
          slot_granularity_minutes?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string
          cancellation_window_hours?: number
          currency?: string
          facebook_url?: string | null
          google_maps_url?: string | null
          id?: number
          instagram_url?: string | null
          max_advance_days?: number
          min_lead_time_minutes?: number
          name?: string
          no_show_threshold?: number
          online_booking_enabled?: boolean
          phone?: string
          reminder_hours_before?: number
          slot_granularity_minutes?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_categories: {
        Row: {
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      service_staff: {
        Row: {
          duration_override: number | null
          price_override: number | null
          service_id: string
          staff_id: string
        }
        Insert: {
          duration_override?: number | null
          price_override?: number | null
          service_id: string
          staff_id: string
        }
        Update: {
          duration_override?: number | null
          price_override?: number | null
          service_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_staff_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_staff_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          bookable_online: boolean
          buffer_after_minutes: number
          buffer_before_minutes: number
          category_id: string
          created_at: string
          deleted_at: string | null
          description: string | null
          duration_minutes: number
          followup_after_days: number | null
          gap_duration_minutes: number | null
          gap_start_minutes: number | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price_is_from: boolean
          price_millimes: number
          required_resource_type_id: string | null
          requires_approval: boolean
          resource_held_during_gap: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          bookable_online?: boolean
          buffer_after_minutes?: number
          buffer_before_minutes?: number
          category_id: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          duration_minutes: number
          followup_after_days?: number | null
          gap_duration_minutes?: number | null
          gap_start_minutes?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price_is_from?: boolean
          price_millimes: number
          required_resource_type_id?: string | null
          requires_approval?: boolean
          resource_held_during_gap?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          bookable_online?: boolean
          buffer_after_minutes?: number
          buffer_before_minutes?: number
          category_id?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          duration_minutes?: number
          followup_after_days?: number | null
          gap_duration_minutes?: number | null
          gap_start_minutes?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price_is_from?: boolean
          price_millimes?: number
          required_resource_type_id?: string | null
          requires_approval?: boolean
          resource_held_during_gap?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_required_resource_type_id_fkey"
            columns: ["required_resource_type_id"]
            isOneToOne: false
            referencedRelation: "resource_types"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          bio: string | null
          bookable_online: boolean
          color: string
          commission_rate: number
          created_at: string
          deleted_at: string | null
          display_name: string
          id: string
          is_active: boolean
          photo_url: string | null
          profile_id: string | null
          sort_order: number
          title: string | null
          updated_at: string
        }
        Insert: {
          bio?: string | null
          bookable_online?: boolean
          color?: string
          commission_rate?: number
          created_at?: string
          deleted_at?: string | null
          display_name: string
          id?: string
          is_active?: boolean
          photo_url?: string | null
          profile_id?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          bookable_online?: boolean
          color?: string
          commission_rate?: number
          created_at?: string
          deleted_at?: string | null
          display_name?: string
          id?: string
          is_active?: boolean
          photo_url?: string | null
          profile_id?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_schedules: {
        Row: {
          ends_at: string
          id: string
          staff_id: string
          starts_at: string
          valid_from: string
          valid_until: string | null
          weekday: number
        }
        Insert: {
          ends_at: string
          id?: string
          staff_id: string
          starts_at: string
          valid_from?: string
          valid_until?: string | null
          weekday: number
        }
        Update: {
          ends_at?: string
          id?: string
          staff_id?: string
          starts_at?: string
          valid_from?: string
          valid_until?: string | null
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "staff_schedules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_time_off: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          reason: string | null
          staff_id: string
          starts_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          reason?: string | null
          staff_id: string
          starts_at: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          reason?: string | null
          staff_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_time_off_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_time_off_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          delta: number
          id: string
          product_id: string
          reason: string
          ticket_item_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          delta: number
          id?: string
          product_id: string
          reason: string
          ticket_item_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delta?: number
          id?: string
          product_id?: string
          reason?: string
          ticket_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_ticket_item_id_fkey"
            columns: ["ticket_item_id"]
            isOneToOne: false
            referencedRelation: "ticket_items"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_items: {
        Row: {
          commission_millimes: number
          commission_rate: number
          created_at: string
          discount_millimes: number
          id: string
          label: string
          line_total_millimes: number
          product_id: string | null
          quantity: number
          service_id: string | null
          staff_id: string | null
          ticket_id: string
          unit_price_millimes: number
        }
        Insert: {
          commission_millimes?: number
          commission_rate?: number
          created_at?: string
          discount_millimes?: number
          id?: string
          label: string
          line_total_millimes: number
          product_id?: string | null
          quantity?: number
          service_id?: string | null
          staff_id?: string | null
          ticket_id: string
          unit_price_millimes: number
        }
        Update: {
          commission_millimes?: number
          commission_rate?: number
          created_at?: string
          discount_millimes?: number
          id?: string
          label?: string
          line_total_millimes?: number
          product_id?: string | null
          quantity?: number
          service_id?: string | null
          staff_id?: string | null
          ticket_id?: string
          unit_price_millimes?: number
        }
        Relationships: [
          {
            foreignKeyName: "ticket_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_items_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_items_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          appointment_id: string | null
          cash_session_id: string | null
          client_id: string | null
          created_at: string
          created_by: string
          discount_millimes: number
          discount_reason: string | null
          id: string
          number: number
          paid_millimes: number
          status: string
          subtotal_millimes: number
          total_millimes: number
          updated_at: string
          void_reason: string | null
          voided_at: string | null
        }
        Insert: {
          appointment_id?: string | null
          cash_session_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by: string
          discount_millimes?: number
          discount_reason?: string | null
          id?: string
          number?: number
          paid_millimes?: number
          status?: string
          subtotal_millimes?: number
          total_millimes?: number
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          appointment_id?: string | null
          cash_session_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          discount_millimes?: number
          discount_reason?: string | null
          id?: string
          number?: number
          paid_millimes?: number
          status?: string
          subtotal_millimes?: number
          total_millimes?: number
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_cash_session_id_fkey"
            columns: ["cash_session_id"]
            isOneToOne: false
            referencedRelation: "cash_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_entries: {
        Row: {
          client_id: string
          created_at: string
          earliest_date: string
          id: string
          latest_date: string
          notified_at: string | null
          preferred_staff_id: string | null
          preferred_time_from: string | null
          preferred_time_to: string | null
          preferred_weekdays: number[] | null
          service_id: string
          status: string
        }
        Insert: {
          client_id: string
          created_at?: string
          earliest_date: string
          id?: string
          latest_date: string
          notified_at?: string | null
          preferred_staff_id?: string | null
          preferred_time_from?: string | null
          preferred_time_to?: string | null
          preferred_weekdays?: number[] | null
          service_id: string
          status?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          earliest_date?: string
          id?: string
          latest_date?: string
          notified_at?: string | null
          preferred_staff_id?: string | null
          preferred_time_from?: string | null
          preferred_time_to?: string | null
          preferred_weekdays?: number[] | null
          service_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_entries_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waitlist_entries_preferred_staff_id_fkey"
            columns: ["preferred_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waitlist_entries_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_daily_revenue: {
        Row: {
          day: string | null
          discount_millimes: number | null
          revenue_millimes: number | null
          tickets_count: number | null
        }
        Relationships: []
      }
      v_occupancy_rate: {
        Row: {
          booked_minutes: number | null
          day: string | null
          staff_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointment_items_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      v_staff_performance: {
        Row: {
          commission_millimes: number | null
          items_count: number | null
          month: string | null
          revenue_millimes: number | null
          staff_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_items_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      auth_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      create_appointment_admin: {
        Args: {
          p_first_name: string
          p_last_name: string
          p_note: string
          p_phone: string
          p_service_id: string
          p_slot_start: string
          p_source: Database["public"]["Enums"]["booking_source"]
          p_staff_id: string
        }
        Returns: {
          appointment_id: string
        }[]
      }
      create_booking: {
        Args: {
          p_client_note: string
          p_first_name: string
          p_last_name: string
          p_phone: string
          p_service_id: string
          p_slot_start: string
          p_staff_id: string
        }
        Returns: {
          appointment_id: string
          manage_token: string
        }[]
      }
      get_availability: {
        Args: {
          p_date_from: string
          p_date_to: string
          p_service_id: string
          p_staff_id: string
        }
        Returns: {
          slot_start: string
          staff_id: string
        }[]
      }
      is_manager: { Args: never; Returns: boolean }
      is_owner: { Args: never; Returns: boolean }
      normalize_tn_phone: { Args: { input: string }; Returns: string }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      appointment_status:
        | "pending"
        | "confirmed"
        | "arrived"
        | "in_progress"
        | "completed"
        | "no_show"
        | "cancelled"
      booking_source:
        | "online"
        | "phone"
        | "walk_in"
        | "instagram"
        | "facebook"
        | "staff"
      notification_channel: "whatsapp_api" | "whatsapp_link" | "email" | "sms"
      notification_status:
        | "queued"
        | "sending"
        | "sent"
        | "failed"
        | "cancelled"
        | "manual_pending"
      occupancy_kind: "staff" | "resource"
      payment_method: "cash" | "card" | "transfer" | "voucher" | "other"
      user_role: "staff" | "manager" | "owner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      appointment_status: [
        "pending",
        "confirmed",
        "arrived",
        "in_progress",
        "completed",
        "no_show",
        "cancelled",
      ],
      booking_source: [
        "online",
        "phone",
        "walk_in",
        "instagram",
        "facebook",
        "staff",
      ],
      notification_channel: ["whatsapp_api", "whatsapp_link", "email", "sms"],
      notification_status: [
        "queued",
        "sending",
        "sent",
        "failed",
        "cancelled",
        "manual_pending",
      ],
      occupancy_kind: ["staff", "resource"],
      payment_method: ["cash", "card", "transfer", "voucher", "other"],
      user_role: ["staff", "manager", "owner"],
    },
  },
} as const

