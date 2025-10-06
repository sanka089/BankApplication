import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { 
  CustomerRegistrationDto, 
  CustomerLoginDto, 
  LoginResponse, 
  RegisterResponse, 
  Customer 
} from '../models/customer.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const baseUrl = 'http://localhost:8080/api/customers';

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService]
    });
    
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with saved user from localStorage', () => {
      const mockUser: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };
      
      localStorage.setItem('currentUser', JSON.stringify(mockUser));
      
      // Create new service instance to test initialization
      const newService = new AuthService(TestBed.inject(HttpClientTestingModule) as any);
      
      expect(newService.getCurrentUser()).toEqual(mockUser);
    });

    it('should initialize with null user when no saved user exists', () => {
      expect(service.getCurrentUser()).toBeNull();
    });
  });

  describe('register', () => {
    it('should register a new customer', () => {
      const registrationData: CustomerRegistrationDto = {
        username: 'newuser',
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'User',
        phoneNumber: '1234567890'
      };

      const mockResponse: RegisterResponse = {
        success: true,
        message: 'Registration successful',
        customerId: 1,
        username: 'newuser'
      };

      service.register(registrationData).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${baseUrl}/register`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(registrationData);
      req.flush(mockResponse);
    });

    it('should handle registration error', () => {
      const registrationData: CustomerRegistrationDto = {
        username: 'existinguser',
        email: 'existing@example.com',
        password: 'password123',
        firstName: 'Existing',
        lastName: 'User'
      };

      const errorResponse = {
        success: false,
        message: 'Username already exists'
      };

      service.register(registrationData).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(400);
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/register`);
      req.flush(errorResponse, { status: 400, statusText: 'Bad Request' });
    });
  });

  describe('login', () => {
    it('should login user and save to localStorage', () => {
      const loginData: CustomerLoginDto = {
        username: 'testuser',
        password: 'password123'
      };

      const mockResponse: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      service.login(loginData).subscribe(response => {
        expect(response).toEqual(mockResponse);
        expect(service.getCurrentUser()).toEqual(mockResponse);
        expect(localStorage.getItem('currentUser')).toEqual(JSON.stringify(mockResponse));
      });

      const req = httpMock.expectOne(`${baseUrl}/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(loginData);
      req.flush(mockResponse);
    });

    it('should handle failed login', () => {
      const loginData: CustomerLoginDto = {
        username: 'wronguser',
        password: 'wrongpassword'
      };

      const mockResponse: LoginResponse = {
        success: false,
        message: 'Invalid credentials',
        customerId: 0,
        username: '',
        fullName: ''
      };

      service.login(loginData).subscribe(response => {
        expect(response).toEqual(mockResponse);
        expect(service.getCurrentUser()).toBeNull();
        expect(localStorage.getItem('currentUser')).toBeNull();
      });

      const req = httpMock.expectOne(`${baseUrl}/login`);
      req.flush(mockResponse);
    });

    it('should handle login HTTP error', () => {
      const loginData: CustomerLoginDto = {
        username: 'testuser',
        password: 'password123'
      };

      service.login(loginData).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(401);
          expect(service.getCurrentUser()).toBeNull();
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/login`);
      req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    });
  });

  describe('logout', () => {
    it('should logout user and clear localStorage', () => {
      // First set a user
      const mockUser: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };
      
      localStorage.setItem('currentUser', JSON.stringify(mockUser));
      service['currentUserSubject'].next(mockUser);

      // Now logout
      service.logout();

      expect(service.getCurrentUser()).toBeNull();
      expect(localStorage.getItem('currentUser')).toBeNull();
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user', () => {
      const mockUser: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      service['currentUserSubject'].next(mockUser);
      expect(service.getCurrentUser()).toEqual(mockUser);
    });

    it('should return null when no user is logged in', () => {
      expect(service.getCurrentUser()).toBeNull();
    });
  });

  describe('isLoggedIn', () => {
    it('should return true when user is logged in', () => {
      const mockUser: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      service['currentUserSubject'].next(mockUser);
      expect(service.isLoggedIn()).toBe(true);
    });

    it('should return false when no user is logged in', () => {
      expect(service.isLoggedIn()).toBe(false);
    });
  });

  describe('getCustomerId', () => {
    it('should return customer ID when user is logged in', () => {
      const mockUser: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 123,
        username: 'testuser',
        fullName: 'Test User'
      };

      service['currentUserSubject'].next(mockUser);
      expect(service.getCustomerId()).toBe(123);
    });

    it('should return null when no user is logged in', () => {
      expect(service.getCustomerId()).toBeNull();
    });
  });

  describe('getCustomerProfile', () => {
    it('should fetch customer profile', () => {
      const customerId = 1;
      const mockProfile: Customer = {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        phoneNumber: '1234567890',
        createdAt: '2023-01-01T00:00:00Z'
      };

      service.getCustomerProfile(customerId).subscribe(profile => {
        expect(profile).toEqual(mockProfile);
      });

      const req = httpMock.expectOne(`${baseUrl}/${customerId}/profile`);
      expect(req.request.method).toBe('GET');
      req.flush(mockProfile);
    });

    it('should handle profile fetch error', () => {
      const customerId = 999;

      service.getCustomerProfile(customerId).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(404);
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/${customerId}/profile`);
      req.flush('Not Found', { status: 404, statusText: 'Not Found' });
    });
  });

  describe('currentUser$ Observable', () => {
    it('should emit current user changes', () => {
      const mockUser: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      const emittedUsers: (LoginResponse | null)[] = [];
      service.currentUser$.subscribe(user => {
        emittedUsers.push(user);
      });

      service['currentUserSubject'].next(mockUser);
      expect(emittedUsers[emittedUsers.length - 1]).toEqual(mockUser);

      service['currentUserSubject'].next(null);
      expect(emittedUsers[emittedUsers.length - 1]).toBeNull();
    });
  });
});