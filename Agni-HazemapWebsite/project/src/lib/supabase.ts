import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export type Company = {
  id: string;
  user_id: string;
  email: string;
  username: string;
  company_name: string;
  company_address: string | null;
  owner_name: string | null;
  industry_type: string | null;
  owner_personal_email: string | null;
  data_operator_name: string | null;
  data_operator_email: string | null;
  created_at: string;
};

export type Workspace = {
  id: string;
  user_id: string;
  factory_name: string;
  num_employees: number;
  employees_working_today: number | null;
  factory_area: string | null;
  zone_of_factory: string | null;
  nearby_infrastructure: string | null;
  factory_address: string | null;
  live_location: string | null;
  num_cc_cameras: number;
  license_number: string | null;
  license_image_url: string | null;
  blueprint_image_url: string | null;
  red_zones: number;
  yellow_zones: number;
  orange_zones: number;
  green_zones: number;
  num_cases: number;
  cameras_working: number;
  sensors_working: number;
  summary_report: string | null;
  image_url: string | null;
  created_at: string;
};

export type Camera = {
  id: string;
  workspace_id: string;
  camera_name: string;
  camera_number: string | null;
  location: string | null;
  cloud_url: string | null;
  created_at: string;
};

export type Sensor = {
  id: string;
  workspace_id: string;
  sensor_name: string;
  sensor_type: string | null;
  location: string | null;
  data_type: string | null;
  created_at: string;
};

export type Review = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  rating: number;
  created_at: string;
};
