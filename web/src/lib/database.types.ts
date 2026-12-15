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
      admin_activity_logs: {
        Row: {
          actor_user_id: string | null
          created_at: string
          details: Json
          event: string
          id: string
          source: string
          subject_id: string
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          event: string
          id?: string
          source: string
          subject_id: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          event?: string
          id?: string
          source?: string
          subject_id?: string
        }
        Relationships: []
      }
      folders: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "folders_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_announcements: {
        Row: {
          body: string
          created_at: string
          id: string
          status: string
          title: string
          updated_at: string
          visible_from: string
          visible_until: string | null
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          status?: string
          title: string
          updated_at?: string
          visible_from?: string
          visible_until?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          status?: string
          title?: string
          updated_at?: string
          visible_from?: string
          visible_until?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          preferences: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          preferences?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          preferences?: Json
          updated_at?: string
        }
        Relationships: []
      }
      question_progress: {
        Row: {
          attempts: number
          ease: number
          difficulty: number
          recall_streak: number
          correct_attempts: number
          created_at: string
          id: string
          last_rating: string | null
          last_reviewed_at: string | null
          mastery: string
          next_review_at: string | null
          owner_id: string
          question_id: string
          review_interval: string | null
          updated_at: string
        }
        Insert: {
          attempts?: number
          ease?: number
          difficulty?: number
          recall_streak?: number
          correct_attempts?: number
          created_at?: string
          id?: string
          last_rating?: string | null
          last_reviewed_at?: string | null
          mastery?: string
          next_review_at?: string | null
          owner_id?: string
          question_id: string
          review_interval?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          ease?: number
          difficulty?: number
          recall_streak?: number
          correct_attempts?: number
          created_at?: string
          id?: string
          last_rating?: string | null
          last_reviewed_at?: string | null
          mastery?: string
          next_review_at?: string | null
          owner_id?: string
          question_id?: string
          review_interval?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_progress_owner_id_question_id_fkey"
            columns: ["owner_id", "question_id"]
            isOneToOne: true
            referencedRelation: "questions"
            referencedColumns: ["owner_id", "id"]
          },
        ]
      }
      questions: {
        Row: {
          answer: Json
          created_at: string
          explanation: string | null
          format: string
          hint: string | null
          id: string
          is_bookmarked: boolean
          owner_id: string
          position: number
          prompt: string
          properties: Json
          reviewer_id: string
          section_id: string | null
          updated_at: string
        }
        Insert: {
          answer: Json
          created_at?: string
          explanation?: string | null
          format: string
          hint?: string | null
          id?: string
          is_bookmarked?: boolean
          owner_id?: string
          position?: number
          prompt: string
          properties?: Json
          reviewer_id: string
          section_id?: string | null
          updated_at?: string
        }
        Update: {
          answer?: Json
          created_at?: string
          explanation?: string | null
          format?: string
          hint?: string | null
          id?: string
          is_bookmarked?: boolean
          owner_id?: string
          position?: number
          prompt?: string
          properties?: Json
          reviewer_id?: string
          section_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_owner_id_reviewer_id_fkey"
            columns: ["owner_id", "reviewer_id"]
            isOneToOne: false
            referencedRelation: "reviewers"
            referencedColumns: ["owner_id", "id"]
          },
          {
            foreignKeyName: "questions_owner_id_reviewer_id_section_id_fkey"
            columns: ["owner_id", "reviewer_id", "section_id"]
            isOneToOne: false
            referencedRelation: "reviewer_sections"
            referencedColumns: ["owner_id", "reviewer_id", "id"]
          },
        ]
      }
      reviewer_sections: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          position: number
          reviewer_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_id?: string
          position?: number
          reviewer_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          position?: number
          reviewer_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviewer_sections_owner_id_reviewer_id_fkey"
            columns: ["owner_id", "reviewer_id"]
            isOneToOne: false
            referencedRelation: "reviewers"
            referencedColumns: ["owner_id", "id"]
          },
        ]
      }
      reviewers: {
        Row: {
          archived_at: string | null
          last_save_at: string | null
          last_save_key: string | null
          creation_key: string | null
          created_at: string
          description: string | null
          folder_id: string | null
          id: string
          is_favorite: boolean
          owner_id: string
          tags: string[]
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          last_save_at?: string | null
          last_save_key?: string | null
          creation_key?: string | null
          created_at?: string
          description?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean
          owner_id?: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          last_save_at?: string | null
          last_save_key?: string | null
          creation_key?: string | null
          created_at?: string
          description?: string | null
          folder_id?: string | null
          id?: string
          is_favorite?: boolean
          owner_id?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviewers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewers_owner_id_folder_id_fkey"
            columns: ["owner_id", "folder_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["owner_id", "id"]
          },
        ]
      }
      study_answers: {
        Row: {
          attempt_number: number
          hint_used: boolean
          created_at: string
          id: string
          is_correct: boolean | null
          owner_id: string
          question_id: string
          rating: string | null
          response_ms: number | null
          session_id: string
          submitted_answer: Json
          updated_at: string
        }
        Insert: {
          attempt_number?: number
          hint_used?: boolean
          created_at?: string
          id?: string
          is_correct?: boolean | null
          owner_id?: string
          question_id: string
          rating?: string | null
          response_ms?: number | null
          session_id: string
          submitted_answer: Json
          updated_at?: string
        }
        Update: {
          attempt_number?: number
          hint_used?: boolean
          created_at?: string
          id?: string
          is_correct?: boolean | null
          owner_id?: string
          question_id?: string
          rating?: string | null
          response_ms?: number | null
          session_id?: string
          submitted_answer?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_answers_owner_id_question_id_fkey"
            columns: ["owner_id", "question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["owner_id", "id"]
          },
          {
            foreignKeyName: "study_answers_owner_id_session_id_fkey"
            columns: ["owner_id", "session_id"]
            isOneToOne: false
            referencedRelation: "study_sessions"
            referencedColumns: ["owner_id", "id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          mode: string
          owner_id: string
          start_key: string | null
          started_at: string
          summary: Json
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          mode: string
          owner_id?: string
          start_key?: string | null
          started_at?: string
          summary?: Json
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          mode?: string
          owner_id?: string
          start_key?: string | null
          started_at?: string
          summary?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          created_at: string
          feature_flags: Json
          id: string
          maintenance_mode: boolean
          singleton: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          feature_flags?: Json
          id?: string
          maintenance_mode?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          feature_flags?: Json
          id?: string
          maintenance_mode?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          role?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      learning_queue: {
        Row: {
          owner_id: string
          id: string
          reviewer_id: string
          section_id: string | null
          section_title: string | null
          position: number
          mastery: string
          difficulty: number
          next_review_at: string | null
          last_reviewed_at: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      learning_report: { Args: { p_days:number; p_reviewer:string|null; p_compact:boolean }; Returns:Json }
      my_milestones: { Args: Record<PropertyKey,never>; Returns:Json }
      study_text: { Args: { value:string }; Returns:string }
      start_study: { Args: { reviewer:string; kind:string; queue:string[]; options:Json; request_key:string }; Returns:string }
      record_study_response: { Args: { target:string; question:string; response:Json; disposition:string }; Returns:Json }
      reviewer_document: { Args: { target: string }; Returns: Json }
      save_reviewer_document: { Args: { target: string | null; expected: string | null; request_key: string; material: Json }; Returns: Json }
      admin_overview: { Args: { p_days: number }; Returns: Json }
      admin_resources: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_user_detail: { Args: { p_user_id: string }; Returns: Json }
      admin_users: {
        Args: { p_search: string; p_role: string; p_status: string; p_sort: string; p_offset: number; p_limit: number }
        Returns: Json
      }
      workspace_available: { Args: Record<PropertyKey, never>; Returns: boolean }
      account_access: {
        Args: Record<PropertyKey, never>
        Returns: { role: string; status: string; admin_ready: boolean }[]
      }
      set_account_status: {
        Args: { new_status: string; target_user_id: string }
        Returns: undefined
      }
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
