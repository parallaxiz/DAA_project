export type UserRole = 'rider' | 'driver' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  department: string;
  is_driver: boolean;
  is_admin?: boolean;
  home_lat: number;
  home_lng: number;
  home_label: string;
  created_at?: string;
}

export interface Vehicle {
  id: string;
  driver_id: string;
  reg_number: string;
  model: string;
  seats: number;
  fuel_efficiency_kmpl: number;
  fuel_type: 'petrol' | 'diesel' | 'ev' | 'cng';
  created_at?: string;
}

export interface Schedule {
  id: string;
  user_id: string;
  day_of_week: number; // 0=Sunday, 1=Monday, ... 6=Saturday
  start_time: string; // "HH:MM"
  end_time: string; // "HH:MM"
  location_label: string;
  created_at?: string;
}

export type PoolStatus = 'open' | 'full' | 'completed' | 'cancelled';

export interface PoolWaypoint {
  lat: number;
  lng: number;
  label: string;
  stop_order: number;
  estimated_arrival?: string;
}

export interface Pool {
  id: string;
  driver_id: string;
  vehicle_id?: string | null;
  status: PoolStatus;
  departure_time: string;
  waypoints: PoolWaypoint[];
  seats_available: number;
  created_at?: string;
  driver?: Profile;
  vehicle?: Vehicle;
  members?: PoolMember[];
}

export type MemberStatus = 'requested' | 'accepted' | 'declined';

export interface PoolMember {
  pool_id: string;
  rider_id: string;
  pickup_lat: number;
  pickup_lng: number;
  pickup_order: number;
  status: MemberStatus;
  created_at?: string;
  rider?: Profile;
}

export interface SimulatedTransaction {
  id: string;
  pool_id: string;
  payer_id: string;
  amount_inr: number;
  status: 'simulated';
  created_at?: string;
  note?: string;
  payer?: Profile;
}

export interface LiveLocation {
  user_id: string;
  lat: number;
  lng: number;
  heading: number;
  updated_at: string;
  is_simulated?: boolean;
  profile?: Profile;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  ip_hash: string;
  created_at?: string;
  notified?: boolean;
}

export interface AnalyticsEvent {
  id?: string;
  user_id?: string | null;
  name: string;
  props?: Record<string, unknown>;
  created_at?: string;
}

/* ========================================================
   Algorithm Interfaces
   ======================================================== */

export interface GeoPoint {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  weight?: number;
}

// Algorithm A: Closest Pair & Clustering
export interface ClosestPairResult {
  p1: GeoPoint;
  p2: GeoPoint;
  distance_km: number;
  method: 'divide_and_conquer' | 'sweep_line' | 'brute_force';
  comparisons: number;
  elapsed_microseconds: number;
}

export interface ClusterGroup {
  cluster_id: number;
  centroid: { lat: number; lng: number };
  radius_km: number;
  members: GeoPoint[];
}

export interface ClusteringResult {
  clusters: ClusterGroup[];
  isolated: GeoPoint[];
  threshold_km: number;
  total_points: number;
  elapsed_microseconds: number;
}

// Algorithm B: Interval Scheduling & Timetable Synchronization
export interface TimeInterval {
  id: string;
  user_id?: string;
  name?: string;
  start_min: number; // minutes from 00:00 (e.g. 510 = 08:30)
  end_min: number;   // minutes from 00:00 (e.g. 1020 = 17:00)
  day_of_week?: number;
  label?: string;
}

export interface ScheduleSyncResult {
  optimal_departure_min: number;
  departure_time_str: string;
  matching_riders: Array<{
    user_id: string;
    overlap_min: number;
    window_start: string;
    window_end: string;
  }>;
  unmatched_riders: string[];
  schedule_utilization: number;
  elapsed_microseconds: number;
}

// Algorithm C: Dynamic Programming Fair Cost Allocation
export interface RiderCostShareInput {
  rider_id: string;
  name: string;
  detour_km: number;
  pickup_order: number;
  trips_per_week: number;
}

export interface CostAllocationResult {
  total_cost_inr: number;
  shares: Array<{
    rider_id: string;
    name: string;
    share_inr: number;
    exact_quota: number;
    fractional_remainder: number;
    percentage: number;
  }>;
  driver_absorbed_inr: number;
  is_simulated: true;
  rounding_verified: boolean;
  elapsed_microseconds: number;
}

// Algorithm D: Campus Gate Flow Network
export interface FlowEdgeResult {
  id: string;
  source: string;
  target: string;
  capacity: number;
  flow: number;
  utilization_percent: number;
  is_bottleneck: boolean; // edge on minimum cut
}

export interface GateFlowResult {
  algorithm: 'edmonds_karp' | 'ford_fulkerson';
  max_flow: number; // vehicles / min
  min_cut_edges: FlowEdgeResult[];
  edges: FlowEdgeResult[];
  saturated_edge_count: number;
  source: string;
  sink: string;
  elapsed_microseconds: number;
}

// Algorithm E: Route Sequencing (TSP / Pickup Ordering)
export interface RouteSequenceResult {
  algorithm: 'held_karp_exact' | 'nearest_neighbor_2opt';
  ordered_points: GeoPoint[];
  total_distance_km: number;
  is_exact: boolean;
  approximation_ratio?: number; // approx / exact when n <= 12
  node_count: number;
  elapsed_microseconds: number;
}

// Unified Matching Pipeline Result
export interface PoolMatchingResponse {
  driver_id: string;
  matching_mode?: 'corridor' | 'radius';
  origin?: {
    lat: number;
    lng: number;
    label: string;
  };
  destination?: {
    lat: number;
    lng: number;
    label: string;
  };
  recommended_pool: {
    riders: Array<{
      profile: Profile;
      pickup_order: number;
      detour_km: number;
      perpendicular_km?: number;
      along_route_pct?: number;
      cost_share_inr: number;
    }>;
    route_waypoints: GeoPoint[];
    total_route_distance_km: number;
    departure_time: string;
    total_cost_inr: number;
    driver_absorbed_inr?: number;
    riders_payable_inr?: number;
    rounding_verified?: boolean;
  };
  metrics: {
    nearby_candidates_found: number;
    corridor_candidates_found?: number;
    corridor_max_detour_km?: number;
    max_detour_km?: number;
    clustered_candidates: number;
    schedule_compatible: number;
    route_computation_ms: number;
  };
}

