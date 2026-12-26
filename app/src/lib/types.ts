export type Building = {
  id: string; name: string; city: string | null; area: string | null; address: string | null; notes: string | null;
  units?: Unit[];
};
export type Unit = {
  id: string; building_id: string; code: string; floor: number | null; bedrooms: number | null;
  size_sqm: number | null; monthly_rent: number | null; status: 'occupied' | 'vacant' | 'maintenance';
  listing_visible: boolean; listing_title: string | null; listing_notes: string | null;
  rooms?: Room[]; buildings?: Building;
};
export type Room = {
  id: string; unit_id: string; code: string; capacity: number; monthly_rent: number;
  status: 'occupied' | 'vacant' | 'maintenance'; listing_visible: boolean;
  listing_title: string | null; listing_notes: string | null;
  tenants?: Tenant[]; units?: Unit;
};
export type Tenant = {
  id: string; room_id: string; full_name: string; phone: string; email: string | null; emirates_id: string | null;
  nationality: string | null; occupants: number; contract_start: string; contract_end: string;
  rent_amount: number; due_day: number; deposit: number | null; status: 'active' | 'ended'; notes: string | null;
  rooms?: Room;
};
export type Invoice = {
  id: string; tenant_id: string; period_month: string; due_date: string; amount: number;
  paid_amount: number; paid_on: string | null; method: string | null;
  status: 'paid' | 'partial' | 'unpaid' | 'late' | 'void'; receipt_no: string | null; notes: string | null;
  tenants?: Tenant;
};
export type Vendor = {
  id: string; name: string; contact_name: string | null; phone: string | null; email: string | null;
  specialty: string | null; notes: string | null; active: boolean;
};
export type WorkOrder = {
  id: string; code: string | null; building_id: string | null; unit_id: string | null; room_id: string | null;
  vendor_id: string | null; title: string; description: string | null;
  priority: 'low' | 'normal' | 'urgent'; status: 'new' | 'assigned' | 'in_progress' | 'done' | 'cancelled';
  reported_at: string; scheduled_for: string | null; completed_at: string | null; cost: number | null;
  buildings?: { name: string }; units?: { code: string }; rooms?: { code: string };
  vendors?: { name: string; phone: string | null };
  work_order_updates?: { id: string; note: string; status: string | null; created_at: string }[];
};
export type Expense = {
  id: string; building_id: string | null; unit_id: string | null; vendor_id: string | null;
  category: 'maintenance' | 'utilities' | 'cleaning' | 'management' | 'other';
  amount: number; spent_on: string; description: string | null;
  buildings?: { name: string }; vendors?: { name: string };
};
export type Settings = {
  org_name: string; owner_name: string | null; currency: string; whatsapp_number: string | null;
  reminder_days_before: number; demo_mode: boolean; ai_enabled: boolean;
};
export type Listing = {
  kind: 'unit' | 'room'; id: string; title: string; description: string | null;
  area: string | null; city: string | null; building_name: string;
  bedrooms: number | null; size_sqm: number | null; rent: number; period: string; available: boolean;
};
