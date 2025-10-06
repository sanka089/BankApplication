export interface CustomerRegistrationDto {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

export interface CustomerLoginDto {
  username: string;
  password: string;
}

export interface Customer {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  createdAt: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  customerId: number;
  username: string;
  fullName: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  customerId: number;
  username: string;
}

export interface ApiError {
  success: boolean;
  message: string;
}