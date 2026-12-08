export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      affiliate_links: {
        Row: {
          active: boolean
          affiliate_id: string
          code: string
          course_id: string | null
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_id: string
          code?: string
          course_id?: string | null
          created_at?: string
          id?: string
        }
        Update: {
          active?: boolean
          affiliate_id?: string
          code?: string
          course_id?: string | null
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_links_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliate_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "affiliate_links_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_profiles: {
        Row: {
          created_at: string
          referral_code: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          referral_code?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          referral_code?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          amount_inr: number
          commission_type: string
          course_id: string | null
          created_at: string
          id: string
          order_id: string | null
          payee_id: string
          plan_payment_request_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_inr: number
          commission_type: string
          course_id?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          payee_id: string
          plan_payment_request_id?: string | null
          status?: string
        }
        Update: {
          amount_inr?: number
          commission_type?: string
          course_id?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          payee_id?: string
          plan_payment_request_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_payee_id_fkey"
            columns: ["payee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_plan_payment_request_id_fkey"
            columns: ["plan_payment_request_id"]
            isOneToOne: false
            referencedRelation: "plan_payment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      course_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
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
      course_sections: {
        Row: {
          course_id: string
          created_at: string
          id: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          sort_order?: number
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_sections_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category_id: string | null
          created_at: string
          description: string
          id: string
          instructor_id: string
          is_approved: boolean
          language: string
          level: string
          old_price_inr: number | null
          pdf_path: string | null
          price_inr: number
          published_at: string | null
          slug: string
          status: string
          summary: string
          thumbnail_path: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          instructor_id: string
          is_approved?: boolean
          language?: string
          level?: string
          old_price_inr?: number | null
          pdf_path?: string | null
          price_inr?: number
          published_at?: string | null
          slug: string
          status?: string
          summary?: string
          thumbnail_path?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          instructor_id?: string
          is_approved?: boolean
          language?: string
          level?: string
          old_price_inr?: number | null
          pdf_path?: string | null
          price_inr?: number
          published_at?: string | null
          slug?: string
          status?: string
          summary?: string
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          course_id: string
          enrolled_at: string
          id: string
          order_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          enrolled_at?: string
          id?: string
          order_id?: string | null
          user_id: string
        }
        Update: {
          course_id?: string
          enrolled_at?: string
          id?: string
          order_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean
          id: string
          lesson_id: string
          updated_at: string
          user_id: string
          watched_seconds: number
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          id?: string
          lesson_id: string
          updated_at?: string
          user_id: string
          watched_seconds?: number
        }
        Update: {
          completed?: boolean
          id?: string
          lesson_id?: string
          updated_at?: string
          user_id?: string
          watched_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_at: string
          description: string
          duration_seconds: number
          id: string
          is_preview: boolean
          section_id: string
          sort_order: number
          title: string
          video_path: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          duration_seconds?: number
          id?: string
          is_preview?: boolean
          section_id: string
          sort_order?: number
          title: string
          video_path?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          duration_seconds?: number
          id?: string
          is_preview?: boolean
          section_id?: string
          sort_order?: number
          title?: string
          video_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount_inr: number
          course_id: string
          created_at: string
          currency: string
          id: string
          idempotency_key: string | null
          payment_provider: string | null
          provider_order_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_inr: number
          course_id: string
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string | null
          payment_provider?: string | null
          provider_order_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_inr?: number
          course_id?: string
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string | null
          payment_provider?: string | null
          provider_order_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          order_id: string | null
          payload: NonNullable<Json>
          processed_at: string | null
          provider: string
          provider_event_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          order_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          provider: string
          provider_event_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          order_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          provider?: string
          provider_event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_requests: {
        Row: {
          account_holder_name: string | null
          amount_inr: number
          bank_account_number: string | null
          created_at: string
          id: string
          ifsc_code: string | null
          note: string | null
          paid_at: string | null
          payment_reference: string | null
          payout_method: string
          reviewed_by: string | null
          status: string
          updated_at: string
          upi_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_holder_name?: string | null
          amount_inr: number
          bank_account_number?: string | null
          created_at?: string
          id?: string
          ifsc_code?: string | null
          note?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          payout_method: string
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          upi_id?: string | null
          user_id: string
        }
        Update: {
          account_holder_name?: string | null
          amount_inr?: number
          bank_account_number?: string | null
          created_at?: string
          id?: string
          ifsc_code?: string | null
          note?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          payout_method?: string
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          upi_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payout_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_course_assignments: {
        Row: {
          assigned_at: string
          course_id: string
          id: string
          purchase_request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          course_id: string
          id?: string
          purchase_request_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          course_id?: string
          id?: string
          purchase_request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_course_assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_course_assignments_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "plan_payment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_course_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_payment_requests: {
        Row: {
          activated_at: string | null
          admin_note: string | null
          affiliate_id: string | null
          amount_inr: number
          assigned_course_count: number
          created_at: string
          customer_name: string
          id: string
          mobile_number: string
          plan_id: string
          previous_plan_id: string | null
          request_type: string
          upgrade_from_request_id: string | null
          referral_code: string
          request_token: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          transaction_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          admin_note?: string | null
          affiliate_id?: string | null
          amount_inr: number
          assigned_course_count?: number
          created_at?: string
          customer_name: string
          id?: string
          mobile_number: string
          plan_id: string
          previous_plan_id?: string | null
          request_type?: string
          upgrade_from_request_id?: string | null
          referral_code: string
          request_token?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          transaction_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          admin_note?: string | null
          affiliate_id?: string | null
          amount_inr?: number
          assigned_course_count?: number
          created_at?: string
          customer_name?: string
          id?: string
          mobile_number?: string
          plan_id?: string
          previous_plan_id?: string | null
          request_type?: string
          upgrade_from_request_id?: string | null
          referral_code?: string
          request_token?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          transaction_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_payment_requests_previous_plan_id_fkey"
            columns: ["previous_plan_id"]
            isOneToOne: false
            referencedRelation: "premium_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_payment_requests_upgrade_from_request_id_fkey"
            columns: ["upgrade_from_request_id"]
            isOneToOne: false
            referencedRelation: "plan_payment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_payment_requests_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliate_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "plan_payment_requests_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "premium_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_payment_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_payment_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_payment_settings: {
        Row: {
          payee_name: string
          qr_image_url: string
          singleton: boolean
          updated_at: string
          updated_by: string | null
          upi_id: string
        }
        ComputedFields: never
        Insert: {
          payee_name?: string
          qr_image_url?: string
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
          upi_id?: string
        }
        Update: {
          payee_name?: string
          qr_image_url?: string
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
          upi_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_payment_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_packages: {
        Row: {
          active: boolean
          affiliate_amount_inr: number | null
          affiliate_percent: number
          course_count: number
          created_at: string
          id: string
          price_inr: number
          updated_at: string
          vidyora_amount_inr: number | null
          vidyora_percent: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_amount_inr?: never
          affiliate_percent: number
          course_count: number
          created_at?: string
          id?: string
          price_inr: number
          updated_at?: string
          vidyora_amount_inr?: never
          vidyora_percent: number
        }
        Update: {
          active?: boolean
          affiliate_amount_inr?: never
          affiliate_percent?: number
          course_count?: number
          created_at?: string
          id?: string
          price_inr?: number
          updated_at?: string
          vidyora_amount_inr?: never
          vidyora_percent?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          is_public: boolean
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          is_public?: boolean
          updated_at?: string
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_public?: boolean
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      referral_clicks: {
        Row: {
          affiliate_id: string
          affiliate_link_id: string | null
          clicked_at: string
          course_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          affiliate_link_id?: string | null
          clicked_at?: string
          course_id?: string | null
          id?: string
        }
        Update: {
          affiliate_id?: string
          affiliate_link_id?: string | null
          clicked_at?: string
          course_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_clicks_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliate_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "referral_clicks_affiliate_link_id_fkey"
            columns: ["affiliate_link_id"]
            isOneToOne: false
            referencedRelation: "affiliate_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_clicks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_approve_plan_payment: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      admin_mark_payout_paid: {
        Args: { p_reference: string; p_request_id: string }
        Returns: undefined
      }
      admin_reject_payout: {
        Args: { p_note?: string; p_request_id: string }
        Returns: undefined
      }
      admin_reject_plan_payment: {
        Args: { p_note?: string; p_request_id: string }
        Returns: undefined
      }
      submit_plan_upgrade_request: {
        Args: {
          p_plan_id: string
          p_customer_name: string
          p_mobile_number: string
          p_transaction_id: string
        }
        Returns: string
      }
      submit_plan_payment_request: {
        Args: {
          p_plan_id: string
          p_referral_code: string
          p_customer_name: string
          p_mobile_number: string
          p_transaction_id: string
        }
        Returns: string
      }
      attach_plan_payment_request: {
        Args: { p_request_token: string }
        Returns: boolean
      }
      is_valid_affiliate_link: { Args: { p_code: string }; Returns: boolean }
      request_affiliate_payout: {
        Args: {
          p_account_holder_name?: string
          p_amount: number
          p_bank_account_number?: string
          p_ifsc_code?: string
          p_method: string
          p_upi_id?: string
        }
        Returns: string
      }
      track_affiliate_click: { Args: { p_code: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
