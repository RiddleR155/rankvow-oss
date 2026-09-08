/**
 * Hand-maintained mirror of the SQL in `supabase/migrations`.
 * Regenerate with `npx supabase gen types typescript --project-id <ref>`
 * if the schema changes.
 */

export type PlatformType = "PC" | "PlayStation" | "Xbox";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type LfgMode = "ranked" | "casual";
export type LfgStatus = "open" | "filled" | "expired";
export type ResponseStatus = "pending" | "accepted" | "declined";
export type ReportReason =
  "harassment" | "cheating" | "fake_rank" | "spam" | "impersonation" | "other";
export type ReportStatus = "open" | "actioned" | "dismissed";
export type MatchVerdict = "matched" | "below";

export type GameRequestRow = {
  user_id: string;
  game: string;
  created_at: string;
};

export type MatchConfirmationRow = {
  id: string;
  thread_id: string;
  rater_id: string;
  rated_id: string;
  game: string;
  verdict: MatchVerdict;
  created_at: string;
};

export type SquadNightRow = {
  id: string;
  game: string;
  title: string;
  city: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  created_by: string | null;
  created_at: string;
};

export type SquadNightRsvpRow = {
  night_id: string;
  user_id: string;
  created_at: string;
};

export type PlayerHandlesRow = {
  user_id: string;
  discord: string | null;
  steam: string | null;
  apex_ign: string | null;
  tekken_ign: string | null;
  updated_at: string;
};

export type BlockRow = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

export type ReportRow = {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: ReportReason;
  detail: string | null;
  context: string | null;
  status: ReportStatus;
  reviewed_by: string | null;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export type ProfileRow = {
  id: string;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  country: string;
  city: string | null;
  platform: PlatformType | null;
  main_game: string;
  rank: string | null;
  availability_window: string | null;
  language_pref: string[];
  mic_available: boolean;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
};

export type RankVerificationRow = {
  id: string;
  user_id: string;
  game: string;
  screenshot_url: string;
  claimed_rank: string;
  status: VerificationStatus;
  challenge_code: string | null;
  screenshot_hash: string | null;
  challenge_screenshot_url: string | null;
  reviewed_by: string | null;
  review_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
};

export type LfgPostRow = {
  id: string;
  user_id: string;
  game: string;
  mode: LfgMode;
  min_rank: string;
  max_rank: string;
  min_rank_idx: number;
  max_rank_idx: number;
  players_needed: number;
  mic_required: boolean;
  availability: string;
  language_pref: string;
  note: string | null;
  status: LfgStatus;
  created_at: string;
};

export type LfgResponseRow = {
  id: string;
  lfg_post_id: string;
  responder_id: string;
  status: ResponseStatus;
  created_at: string;
};

export type ChatThreadRow = {
  id: string;
  lfg_post_id: string | null;
  created_at: string;
};

export type ChatParticipantRow = {
  thread_id: string;
  user_id: string;
  joined_at: string;
};

export type MessageRow = {
  id: string;
  thread_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

type Relationship<
  Name extends string,
  Column extends string,
  Ref extends string,
> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: ["id"];
};

type Table<
  Row,
  Insert = Partial<Row>,
  Relationships extends readonly unknown[] = [],
  Update = Partial<Row>,
> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, Partial<ProfileRow> & { id: string }>;
      rank_verifications: Table<
        RankVerificationRow,
        Pick<
          RankVerificationRow,
          "user_id" | "screenshot_url" | "claimed_rank" | "game"
        > &
          Partial<RankVerificationRow>,
        [
          Relationship<
            "rank_verifications_user_id_fkey",
            "user_id",
            "profiles"
          >,
          Relationship<
            "rank_verifications_reviewed_by_fkey",
            "reviewed_by",
            "profiles"
          >,
        ]
      >;
      lfg_posts: Table<
        LfgPostRow,
        Omit<
          LfgPostRow,
          "id" | "created_at" | "status" | "min_rank_idx" | "max_rank_idx"
        > &
          Partial<LfgPostRow>,
        [Relationship<"lfg_posts_user_id_fkey", "user_id", "profiles">]
      >;
      lfg_responses: Table<
        LfgResponseRow,
        Pick<LfgResponseRow, "lfg_post_id" | "responder_id"> &
          Partial<LfgResponseRow>,
        [
          Relationship<
            "lfg_responses_lfg_post_id_fkey",
            "lfg_post_id",
            "lfg_posts"
          >,
          Relationship<
            "lfg_responses_responder_id_fkey",
            "responder_id",
            "profiles"
          >,
        ]
      >;
      chat_threads: Table<
        ChatThreadRow,
        Partial<ChatThreadRow>,
        [
          Relationship<
            "chat_threads_lfg_post_id_fkey",
            "lfg_post_id",
            "lfg_posts"
          >,
        ]
      >;
      chat_participants: Table<
        ChatParticipantRow,
        Partial<ChatParticipantRow>,
        [
          Relationship<
            "chat_participants_thread_id_fkey",
            "thread_id",
            "chat_threads"
          >,
          Relationship<"chat_participants_user_id_fkey", "user_id", "profiles">,
        ]
      >;
      match_confirmations: Table<
        MatchConfirmationRow,
        Pick<
          MatchConfirmationRow,
          "thread_id" | "rater_id" | "rated_id" | "game" | "verdict"
        > &
          Partial<MatchConfirmationRow>,
        [
          Relationship<
            "match_confirmations_thread_id_fkey",
            "thread_id",
            "chat_threads"
          >,
          Relationship<
            "match_confirmations_rater_id_fkey",
            "rater_id",
            "profiles"
          >,
          Relationship<
            "match_confirmations_rated_id_fkey",
            "rated_id",
            "profiles"
          >,
        ]
      >;
      squad_nights: Table<
        SquadNightRow,
        Pick<SquadNightRow, "game" | "title" | "starts_at" | "ends_at"> &
          Partial<SquadNightRow>,
        [Relationship<"squad_nights_created_by_fkey", "created_by", "profiles">]
      >;
      squad_night_rsvps: Table<
        SquadNightRsvpRow,
        Pick<SquadNightRsvpRow, "night_id" | "user_id"> &
          Partial<SquadNightRsvpRow>,
        [
          Relationship<
            "squad_night_rsvps_night_id_fkey",
            "night_id",
            "squad_nights"
          >,
          Relationship<"squad_night_rsvps_user_id_fkey", "user_id", "profiles">,
        ]
      >;
      player_handles: Table<
        PlayerHandlesRow,
        Pick<PlayerHandlesRow, "user_id"> & Partial<PlayerHandlesRow>,
        [Relationship<"player_handles_user_id_fkey", "user_id", "profiles">]
      >;
      blocks: Table<
        BlockRow,
        Pick<BlockRow, "blocker_id" | "blocked_id"> & Partial<BlockRow>,
        [
          Relationship<"blocks_blocker_id_fkey", "blocker_id", "profiles">,
          Relationship<"blocks_blocked_id_fkey", "blocked_id", "profiles">,
        ]
      >;
      reports: Table<
        ReportRow,
        Pick<ReportRow, "reporter_id" | "reported_id" | "reason"> &
          Partial<ReportRow>,
        [
          Relationship<"reports_reporter_id_fkey", "reporter_id", "profiles">,
          Relationship<"reports_reported_id_fkey", "reported_id", "profiles">,
        ]
      >;
      game_requests: Table<
        GameRequestRow,
        Pick<GameRequestRow, "user_id" | "game"> & Partial<GameRequestRow>,
        [Relationship<"game_requests_user_id_fkey", "user_id", "profiles">]
      >;
      messages: Table<
        MessageRow,
        Pick<MessageRow, "thread_id" | "sender_id" | "content"> &
          Partial<MessageRow>,
        [
          Relationship<"messages_thread_id_fkey", "thread_id", "chat_threads">,
          Relationship<"messages_sender_id_fkey", "sender_id", "profiles">,
        ]
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      rank_index: { Args: { g: string; r: string }; Returns: number };
      is_admin: { Args: { uid: string }; Returns: boolean };
      is_thread_participant: {
        Args: { tid: string; uid: string };
        Returns: boolean;
      };
      review_verification: {
        Args: {
          p_verification_id: string;
          p_approve: boolean;
          p_note?: string;
        };
        Returns: undefined;
      };
      accept_lfg_response: { Args: { p_response_id: string }; Returns: string };
      ensure_verification_challenge: {
        Args: { p_game: string };
        Returns: string;
      };
      game_request_tally: {
        Args: Record<string, never>;
        Returns: { game: string; votes: number; mine: boolean }[];
      };
      screenshot_duplicates: {
        Args: { p_verification_id: string };
        Returns: {
          other_user: string;
          other_username: string | null;
          submitted_at: string;
        }[];
      };
      decline_lfg_response: {
        Args: { p_response_id: string };
        Returns: undefined;
      };
      is_blocked: { Args: { a: string; b: string }; Returns: boolean };
      shares_thread: { Args: { a: string; b: string }; Returns: boolean };
      credential_standing: {
        Args: { p_user_id: string; p_game: string };
        Returns: { matched_count: number; below_count: number }[];
      };
      disputed_credentials: {
        Args: { p_threshold?: number };
        Returns: {
          user_id: string;
          username: string | null;
          game: string;
          rank: string | null;
          matched_count: number;
          below_count: number;
        }[];
      };
      revoke_credential: {
        Args: { p_user_id: string; p_game: string; p_note?: string };
        Returns: undefined;
      };
      public_card: {
        Args: { p_username: string };
        Returns: {
          username: string;
          avatar_url: string | null;
          main_game: string;
          member_since: string;
          game: string;
          rank: string;
          verified_at: string | null;
        }[];
      };
      thread_has_block: {
        Args: { tid: string; uid: string };
        Returns: boolean;
      };
      review_report: {
        Args: { p_report_id: string; p_status: ReportStatus; p_note?: string };
        Returns: undefined;
      };
    };
    Enums: {
      platform_type: PlatformType;
      verification_status: VerificationStatus;
      lfg_mode: LfgMode;
      lfg_status: LfgStatus;
      response_status: ResponseStatus;
      report_reason: ReportReason;
      report_status: ReportStatus;
      match_verdict: MatchVerdict;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
