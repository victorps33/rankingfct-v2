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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      competition_invites: {
        Row: {
          competition_id: string
          created_at: string
          created_by_user_id: string
          expires_at: string | null
          id: string
          max_uses: number | null
          token: string
          uses: number
        }
        Insert: {
          competition_id: string
          created_at?: string
          created_by_user_id: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          token: string
          uses?: number
        }
        Update: {
          competition_id?: string
          created_at?: string
          created_by_user_id?: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          token?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "competition_invites_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_members: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_members_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_players: {
        Row: {
          competition_id: string
          created_at: string
          current_rating: number
          id: string
          initial_rating: number
          is_active: boolean
          profile_id: string
          updated_at: string
        }
        Insert: {
          competition_id: string
          created_at?: string
          current_rating?: number
          id?: string
          initial_rating?: number
          is_active?: boolean
          profile_id: string
          updated_at?: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          current_rating?: number
          id?: string
          initial_rating?: number
          is_active?: boolean
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_players_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_players_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "global_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_players_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "global_profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      competitions: {
        Row: {
          created_at: string
          id: string
          initial_rating: number
          k_factor: number
          name: string
          owner_user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          initial_rating?: number
          k_factor?: number
          name: string
          owner_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          initial_rating?: number
          k_factor?: number
          name?: string
          owner_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitions_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "competitions_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["user_id"]
          },
        ]
      }
      global_profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      inactivity_reversals: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          player_id: string
          window_end: string
          window_start: string
        }
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          player_id: string
          window_end: string
          window_start: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          player_id?: string
          window_end?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "inactivity_reversals_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inactivity_reversals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "competition_players"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_attempts: {
        Row: {
          attempted_at: string
          id: string
          user_id: string
        }
        Insert: {
          attempted_at?: string
          id?: string
          user_id: string
        }
        Update: {
          attempted_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          competition_id: string
          created_at: string
          delta_a: number
          expected_a: number
          id: string
          is_legacy: boolean
          notes: string | null
          played_at: string
          player_a_id: string
          player_b_id: string
          rating_after_a: number
          rating_after_b: number
          rating_before_a: number
          rating_before_b: number
          score_a: number
          score_b: number
          set_details: Json | null
          sets_a: number | null
          sets_b: number | null
        }
        Insert: {
          competition_id: string
          created_at?: string
          delta_a: number
          expected_a: number
          id?: string
          is_legacy?: boolean
          notes?: string | null
          played_at?: string
          player_a_id: string
          player_b_id: string
          rating_after_a: number
          rating_after_b: number
          rating_before_a: number
          rating_before_b: number
          score_a: number
          score_b: number
          set_details?: Json | null
          sets_a?: number | null
          sets_b?: number | null
        }
        Update: {
          competition_id?: string
          created_at?: string
          delta_a?: number
          expected_a?: number
          id?: string
          is_legacy?: boolean
          notes?: string | null
          played_at?: string
          player_a_id?: string
          player_b_id?: string
          rating_after_a?: number
          rating_after_b?: number
          rating_before_a?: number
          rating_before_b?: number
          score_a?: number
          score_b?: number
          set_details?: Json | null
          sets_a?: number | null
          sets_b?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_player_a_id_fkey"
            columns: ["player_a_id"]
            isOneToOne: false
            referencedRelation: "competition_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_player_b_id_fkey"
            columns: ["player_b_id"]
            isOneToOne: false
            referencedRelation: "competition_players"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          competition_id: string
          created_at: string
          current_rating: number
          id: string
          name: string
          nickname: string | null
        }
        Insert: {
          competition_id: string
          created_at?: string
          current_rating: number
          id?: string
          name: string
          nickname?: string | null
        }
        Update: {
          competition_id?: string
          created_at?: string
          current_rating?: number
          id?: string
          name?: string
          nickname?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "players_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      rating_snapshots: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          player_id: string
          profile_id: string
          rating: number
          snapshot_date: string
        }
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          player_id: string
          profile_id: string
          rating: number
          snapshot_date: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          player_id?: string
          profile_id?: string
          rating?: number
          snapshot_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "rating_snapshots_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rating_snapshots_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "competition_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rating_snapshots_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "global_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rating_snapshots_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "global_profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      global_profiles_public: {
        Row: {
          created_at: string | null
          display_name: string | null
          id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      profiles_public: {
        Row: {
          created_at: string | null
          display_name: string | null
          id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_update_profile_name: {
        Args: {
          _competition_id: string
          _display_name: string
          _profile_id: string
        }
        Returns: boolean
      }
      cleanup_invite_attempts: { Args: never; Returns: undefined }
      create_global_profile: {
        Args: { _display_name: string }
        Returns: {
          created_at: string
          display_name: string
          id: string
          user_id: string
        }[]
      }
      get_ranking_at_date: {
        Args: { _competition_id: string; _target_date: string }
        Returns: {
          display_name: string
          player_id: string
          profile_id: string
          rank_position: number
          rating: number
        }[]
      }
      is_competition_admin: {
        Args: { _competition_id: string; _user_id: string }
        Returns: boolean
      }
      is_competition_member: {
        Args: { _competition_id: string; _user_id: string }
        Returns: boolean
      }
      is_own_profile: { Args: { _profile_id: string }; Returns: boolean }
      recalculate_competition_ratings: {
        Args: { _competition_id: string }
        Returns: undefined
      }
      take_rating_snapshot: {
        Args: { _competition_id: string; _snapshot_date?: string }
        Returns: number
      }
      use_invite: { Args: { invite_token: string }; Returns: string }
    }
    Enums: {
      app_role: "owner" | "admin" | "member"
      match_result: "win" | "loss" | "draw"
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
  public: {
    Enums: {
      app_role: ["owner", "admin", "member"],
      match_result: ["win", "loss", "draw"],
    },
  },
} as const
