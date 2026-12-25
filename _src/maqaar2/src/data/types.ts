// Shared listing types (data comes from Supabase).
import type { Lang } from '../lib/i18n';

export type VStatus = 'verified' | 'pending' | 'unverified';
export interface Price { initial: number; followup?: number; online?: number; status: 'estimated' | 'confirmed' }
export interface Doctor {
  id: string; sample: boolean; name: string; title: string; gender: 'f' | 'm';
  country: string; city: string; clinicId?: string; specialties: string[]; languages: Lang[] | string[];
  years: number; qualifications: string[]; experience: string[]; about: string;
  price: Price; online: boolean; inClinic: boolean; kids: boolean; verified: VStatus; premium: boolean;
  rating?: number; reviewCount: number; hours: string; days: number[]; slots: string[]; photo?: string;
  phone?: string; whatsapp?: string;
  uid?: string; avail?: { weekday: number; start_time: string; end_time: string }[];
}
export interface Clinic {
  id: string; sample: boolean; name: string; country: string; city: string; address: string; lat: number; lng: number;
  phone: string; services: { name: string; usd: number; status: 'estimated' | 'confirmed' }[];
  hours: string; specialties: string[]; verified: VStatus; premium: boolean; hairTransplant: boolean;
  rating?: number; reviewCount: number; about: string; logo?: string; photos?: string[]; whatsapp?: string; uid?: string;
}

