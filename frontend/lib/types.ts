/** Shared TypeScript shapes used by API calls, cards, filters, and forms. */

export type VehicleImage = {
  id?: number;
  url: string;
  alt_text: string;
  sort_order: number;
};

export type VehicleFeature = {
  id?: number;
  category: string;
  name: string;
  description: string;
};

export type VehicleComponent = {
  id?: number;
  name: string;
  summary: string;
  icon: string;
  x_position: number | string;
  y_position: number | string;
};

export type Review = {
  id?: number;
  customer_name: string;
  country: string;
  rating: number;
  title: string;
  body: string;
  created_at?: string;
};

export type Vehicle = {
  id: number;
  slug: string;
  stock_number: string;
  display_name: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  price: number | string;
  daily_rental_price?: number | string | null;
  mileage: number;
  status: string;
  condition: string;
  body_style: string;
  fuel_type: string;
  transmission: string;
  drivetrain?: string;
  exterior_color?: string;
  interior_color?: string;
  engine?: string;
  horsepower?: number;
  torque_nm?: number;
  acceleration_0_100?: number | string;
  top_speed_kmh?: number;
  seats?: number;
  doors?: number;
  vin?: string | null;
  description?: string;
  hero_image_url: string;
  primary_image?: string;
  badge: string;
  featured: boolean;
  is_for_sale: boolean;
  is_rentable: boolean;
  images?: VehicleImage[];
  features?: VehicleFeature[];
  components?: VehicleComponent[];
  reviews?: Review[];
};

export type PaginatedVehicles = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Vehicle[];
};

export type VehicleOptions = {
  makes: string[];
  body_styles: string[];
  fuel_types: string[];
  transmissions: string[];
};
