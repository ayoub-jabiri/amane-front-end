/** Shapes returned by the admin API (`/api/v1/admin/*`, through the `/api/admin` proxy). */

export type IncidentStatus = "published" | "pending" | "hidden";
export type IncidentCategory =
  | "verbal"
  | "following"
  | "blocking_path"
  | "physical_contact"
  | "exposure"
  | "intimidation"
  | "work_study"
  | "other";
export type PeriodName = "morning" | "afternoon" | "evening" | "night";

export interface PageMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface AdminUser {
  id: number;
  name: string;
  phone: string;
  is_admin: boolean;
}

export interface AdminStats {
  incidents: { total: number; published: number; pending: number; hidden: number };
  byCategory: Record<IncidentCategory, number>;
  byPeriod: Record<PeriodName, number>;
  cells: { flagged: number; hidden: number };
  centers: { total: number };
  evidences?: { total: number; pending: number };
  community: {
    posts: { total: number; published: number; pending: number; hidden: number };
    flaggedPosts: number;
    flaggedComments: number;
  };
  trend: { date: string; total: number }[];
}

export interface AdminIncident {
  id: number;
  status: IncidentStatus;
  category: IncidentCategory;
  behaviors: string[];
  vehicleType: string;
  threatLevel: number;
  source: string;
  isDemo: boolean;
  occurredAt: string | null;
  publishedAt: string | null;
  createdAt: string | null;
  cell: { id: string; centerLat: number; centerLng: number; hidden: boolean };
}

export interface AdminFlaggedCell {
  cellId: string;
  centerLat: number;
  centerLng: number;
  status: "visible" | "hidden" | "restored";
  hidden: boolean;
  reason: string | null;
  decidedAt: string | null;
  activeFlaggers: number;
  totalFlaggers: number;
  incidentCount: number;
}

export interface AdminCenter {
  id: number;
  directory_id: string | null;
  name: string;
  type: string;
  type_label: string;
  province: string | null;
  city: string | null;
  address: string | null;
  phones: string[];
  email: string | null;
  website: string | null;
  services_offered: string[];
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  source: "directory" | "admin";
  updated_at: string | null;
}

export interface CentersMeta extends PageMeta {
  categories: Record<string, string>;
  provinces: string[];
}

/** Body of POST /centers and PUT /centers/{id}. */
export interface CenterInput {
  name: string;
  type: string;
  province: string | null;
  city: string | null;
  address: string | null;
  phones: string[];
  email: string | null;
  website: string | null;
  services_offered: string[];
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
}

export type CommunityStatus = "published" | "pending" | "hidden";
export type CommunityCategory = "experience" | "advice" | "healing" | "question" | "encouragement";

export interface AdminCommunityPost {
  id: number;
  category: CommunityCategory;
  title: string | null;
  body: string;
  authorAlias: string | null;
  status: CommunityStatus;
  flagCount: number;
  isDemo: boolean;
  commentsCount: number;
  reactionsCount: number;
  createdAt: string | null;
}

export interface AdminCommunityComment {
  id: number;
  postId: number;
  postTitle: string;
  parentId: number | null;
  body: string;
  authorAlias: string | null;
  status: "published" | "hidden";
  flagCount: number;
  createdAt: string | null;
}
export type EvidenceStatus = "pending" | "verified" | "rejected";

/** Metadata of a declared evidence file (snake_case, as the API sends it). Never carries the reporter's pseudonym. */
export interface AdminEvidence {
  id: number;
  reference_code: string;
  file_type: string;
  file_size: number;
  file_hash: string;
  category: string | null;
  description: string | null;
  original_name: string | null;
  incident_id: number | null;
  source: "web" | "app";
  status: EvidenceStatus;
  created_at: string | null;
}

export interface EvidenceIntegrity {
  id: number;
  file_hash: string;
  file_present: boolean;
  matches: boolean;
}
