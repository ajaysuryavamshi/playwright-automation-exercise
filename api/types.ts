export interface ApiMessageResponse {
  responseCode: number;
  message: string;
}

export interface ProductCategory {
  usertype: {
    usertype: string;
  };
  category: string;
}

export interface Product {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: ProductCategory;
}

export interface ProductsListResponse {
  responseCode: number;
  products: Product[];
}

export interface Brand {
  id: number;
  brand: string;
}

export interface BrandsListResponse {
  responseCode: number;
  brands: Brand[];
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  title: string;
  birth_day?: string;
  birth_date?: string;
  birth_month: string;
  birth_year: string;
  first_name: string;
  last_name: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  state: string;
  city: string;
  zipcode: string;
  mobile_number?: string;
}

export interface UserDetailResponse {
  responseCode: number;
  user: UserProfile;
}

export interface UserAccountForm {
  name: string;
  email: string;
  password: string;
  title: string;
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
}

export interface ApiResult<T> {
  status: number;
  body: T;
  rawBody: string;
  headers: Record<string, string>;
  durationMs: number;
}
