import { supabase } from './supabase';

export type Listing = {
  kind: 'unit' | 'room'; id: string; title: string; description: string | null;
  area: string; city: string; building_name: string; building_id: string;
  bedrooms: number | null; size_sqm: number | null; rent: number; period: string;
  available: boolean; photo_url: string | null; amenities: string[] | null;
  lat: number | null; lng: number | null; free_soon: string | null;
};

export type PubBuilding = {
  id: string; name: string; area: string; city: string;
  lat: number | null; lng: number | null; available: number; rent_from: number | null;
};

export async function fetchListings(): Promise<Listing[]> {
  const { data, error } = await supabase.rpc('public_listings');
  if (error) throw error;
  return (data || []) as Listing[];
}

export async function fetchBuildings(): Promise<PubBuilding[]> {
  const { data, error } = await supabase.rpc('public_buildings');
  if (error) throw error;
  return (data || []) as PubBuilding[];
}

export async function createRequest(input: {
  unitId?: string | null; roomId?: string | null; name: string; phone: string; email?: string; message?: string;
}) {
  const { data, error } = await supabase.rpc('public_request', {
    p_unit: input.unitId || null, p_room: input.roomId || null,
    p_name: input.name, p_phone: input.phone, p_email: input.email || null, p_message: input.message || null,
  });
  if (error) throw error;
  return data as string;
}

export type MyRequest = {
  id: string; name: string; phone: string; status: string; created_at: string;
  title: string; building_name: string; rent: number; unit_id: string | null; room_id: string | null;
};

export async function myRequests(phone: string): Promise<MyRequest[]> {
  const { data, error } = await supabase.rpc('public_my_requests', { p_phone: phone });
  if (error) throw error;
  return (data || []) as MyRequest[];
}

export type TenantAccount = {
  tenant: { name: string; phone: string; start: string; end: string; rent: number; deposit: number; building: string; unit: string; room: string; status: string } | null;
  invoices: { period: string; amount: number; paid: number; due: string; status: string }[];
  paid_total: number;
  due_total: number;
};

export async function tenantAccount(phone: string): Promise<TenantAccount> {
  const { data, error } = await supabase.rpc('public_tenant_account', { p_phone: phone });
  if (error) throw error;
  return data as TenantAccount;
}
