export type NavRoute = 
  | 'home'
  | 'hotel-mapping'
  | 'room-mapping'
  | 'profit-maximizer'
  | 'solutions'
  | 'solution-otas'
  | 'solution-bedbanks'
  | 'solution-wholesalers'
  | 'solution-aggregators'
  | 'solution-tech'
  | 'suppliers'
  | 'capabilities'
  | 'resources'
  | 'about'
  | 'pricing'
  | 'contact'
  | 'privacy'
  | 'terms';

export interface SupplierRecord {
  supplier: string;
  hotelName: string;
  address: string;
  latitude: number;
  longitude: number;
  roomType: string;
  mealPlan: string;
  amenities: string[];
  status: 'raw' | 'normalized' | 'mapped';
}

export interface ArchitectureStage {
  id: string;
  stepNumber: string;
  title: string;
  tagline: string;
  description: string;
  details: string[];
  metrics: string;
  latency: string;
}

export interface SolutionItem {
  id: string;
  title: string;
  category: string;
  shortDesc: string;
  challenge: string;
  solution: string;
  benefits: string[];
  icon: string;
  stat: string;
  statLabel: string;
}

export interface CapabilityItem {
  id: string;
  name: string;
  category: string;
  description: string;
  highlight: string;
  verifiedStatus: string;
}

export interface CaseStudyItem {
  id: string;
  clientType: string;
  headline: string;
  summary: string;
  metrics: { value: string; label: string }[];
  quote: string;
  author: string;
}

export interface FAQItem {
  question: string;
  answer: string;
  category: 'General' | 'Hotel Mapping' | 'Room Mapping' | 'Integration';
}

export interface LeadFormData {
  fullName: string;
  businessEmail: string;
  companyName: string;
  businessType: string;
  country: string;
  message: string;
}
