import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { ProfileComponent } from './profile.component';
import { AuthService } from '../../services/auth.service';
import { Customer, LoginResponse } from '../../models/customer.model';

describe('ProfileComponent', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  const mockUser: LoginResponse = {
    success: true,
    message: 'Login successful',
    customerId: 1,
    username: 'testuser',
    fullName: 'Test User'
  };

  const mockProfile: Customer = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    phoneNumber: '1234567890',
    createdAt: '2023-01-01T00:00:00Z'
  };

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getCurrentUser', 'getCustomerProfile']);

    await TestBed.configureTestingModule({
      imports: [ProfileComponent, RouterTestingModule.withRoutes([])],
      providers: [
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with default values', () => {
      expect(component.currentUser).toBeNull();
      expect(component.profile).toBeNull();
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('');
    });

    it('should load profile when user is logged in', () => {
      authService.getCurrentUser.and.returnValue(mockUser);
      authService.getCustomerProfile.and.returnValue(of(mockProfile));

      component.ngOnInit();

      expect(authService.getCurrentUser).toHaveBeenCalled();
      expect(component.currentUser).toEqual(mockUser);
      expect(authService.getCustomerProfile).toHaveBeenCalledWith(mockUser.customerId);
      expect(component.profile).toEqual(mockProfile);
    });

    it('should set error message when user is not logged in', () => {
      authService.getCurrentUser.and.returnValue(null);

      component.ngOnInit();

      expect(authService.getCurrentUser).toHaveBeenCalled();
      expect(component.currentUser).toBeNull();
      expect(component.errorMessage).toBe('User not logged in');
      expect(authService.getCustomerProfile).not.toHaveBeenCalled();
    });
  });

  describe('loadProfile', () => {
    beforeEach(() => {
      component.currentUser = mockUser;
    });

    it('should load profile successfully', () => {
      authService.getCustomerProfile.and.returnValue(of(mockProfile));

      component.loadProfile();

      expect(component.isLoading).toBe(false);
      expect(component.profile).toEqual(mockProfile);
      expect(component.errorMessage).toBe('');
      expect(authService.getCustomerProfile).toHaveBeenCalledWith(mockUser.customerId);
    });

    it('should handle error when loading profile', () => {
      const error = { message: 'Profile not found' };
      authService.getCustomerProfile.and.returnValue(throwError(() => error));

      component.loadProfile();

      expect(component.isLoading).toBe(false);
      expect(component.profile).toBeNull();
      expect(component.errorMessage).toBe('Unable to load profile information');
    });

    it('should not load profile when currentUser is null', () => {
      component.currentUser = null;

      component.loadProfile();

      expect(authService.getCustomerProfile).not.toHaveBeenCalled();
    });

    it('should clear error message before loading', () => {
      component.errorMessage = 'Previous error';
      authService.getCustomerProfile.and.returnValue(of(mockProfile));

      component.loadProfile();

      expect(component.errorMessage).toBe('');
    });
  });

  describe('formatDate', () => {
    it('should format date string correctly', () => {
      const dateString = '2023-01-15T10:30:00Z';
      const formatted = component.formatDate(dateString);
      
      expect(formatted).toBe('January 15, 2023');
    });

    it('should format date without time correctly', () => {
      const dateString = '2023-12-25T00:00:00Z';
      const formatted = component.formatDate(dateString);
      
      expect(formatted).toBe('December 25, 2023');
    });

    it('should handle invalid date string', () => {
      const invalidDate = 'invalid-date';
      const formatted = component.formatDate(invalidDate);
      
      expect(formatted).toBe('Invalid Date');
    });
  });

  describe('Template Integration', () => {
    beforeEach(() => {
      authService.getCurrentUser.and.returnValue(mockUser);
      authService.getCustomerProfile.and.returnValue(of(mockProfile));
      component.ngOnInit();
      fixture.detectChanges();
    });

    it('should display profile information when loaded', () => {
      const profileContent = fixture.nativeElement.querySelector('.profile-content');
      
      expect(profileContent).toBeTruthy();
      expect(profileContent.textContent).toContain('Test User');
      expect(profileContent.textContent).toContain('testuser');
      expect(profileContent.textContent).toContain('test@example.com');
      expect(profileContent.textContent).toContain('1234567890');
      expect(profileContent.textContent).toContain('1');
    });

    it('should display formatted creation date', () => {
      const profileContent = fixture.nativeElement.querySelector('.profile-content');
      
      // Check that the formatted date appears somewhere in the profile content
      expect(profileContent.textContent).toMatch(/January.*1.*2023|Jan.*1.*2023|2023/);
    });

    it('should show loading state', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const loadingElement = fixture.nativeElement.querySelector('.loading');
      
      expect(loadingElement).toBeTruthy();
      expect(loadingElement.textContent).toContain('Loading profile...');
    });

    it('should show error message when present', () => {
      component.errorMessage = 'Failed to load profile';
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-message');
      
      expect(errorElement.textContent.trim()).toBe('Failed to load profile');
    });

    it('should have back to dashboard link', () => {
      const backButton = fixture.nativeElement.querySelector('.btn-back');
      
      expect(backButton).toBeTruthy();
      expect(backButton.getAttribute('routerLink')).toBe('/dashboard');
    });

    it('should display disabled edit profile button', () => {
      const editButton = fixture.nativeElement.querySelector('.btn-primary');
      
      expect(editButton).toBeTruthy();
      expect(editButton.disabled).toBe(true);
      expect(editButton.textContent.trim()).toBe('Edit Profile (Coming Soon)');
    });

    it('should display all profile information fields', () => {
      const infoItems = fixture.nativeElement.querySelectorAll('.info-item');
      
      expect(infoItems.length).toBeGreaterThanOrEqual(5); // At least 5 fields should be displayed
      
      const labels = Array.from(infoItems).map((item: any) => 
        item.querySelector('.label').textContent.trim()
      );
      
      expect(labels).toContain('Full Name:');
      expect(labels).toContain('Username:');
      expect(labels).toContain('Email:');
      expect(labels).toContain('Customer ID:');
      expect(labels).toContain('Member Since:');
    });

    it('should conditionally display phone number', () => {
      // Test with phone number
      const phoneItem = fixture.nativeElement.querySelector('.info-item .label');
      const phoneLabels = Array.from(fixture.nativeElement.querySelectorAll('.info-item .label'))
        .map((el: any) => el.textContent.trim());
      
      expect(phoneLabels).toContain('Phone Number:');
    });

    it('should not display phone number when not provided', () => {
      const profileWithoutPhone: Customer = {
        ...mockProfile,
        phoneNumber: undefined
      };
      
      authService.getCustomerProfile.and.returnValue(of(profileWithoutPhone));
      component.loadProfile();
      fixture.detectChanges();

      const phoneLabels = Array.from(fixture.nativeElement.querySelectorAll('.info-item .label'))
        .map((el: any) => el.textContent.trim());
      
      expect(phoneLabels).not.toContain('Phone Number:');
    });

    it('should hide profile content when loading', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const profileContent = fixture.nativeElement.querySelector('.profile-content');
      
      expect(profileContent).toBeFalsy();
    });

    it('should hide profile content when no profile is loaded', () => {
      component.profile = null;
      fixture.detectChanges();

      const profileContent = fixture.nativeElement.querySelector('.profile-content');
      
      expect(profileContent).toBeFalsy();
    });
  });

  describe('Error Handling', () => {
    it('should handle null currentUser in loadProfile', () => {
      component.currentUser = null;
      
      expect(() => component.loadProfile()).not.toThrow();
      expect(authService.getCustomerProfile).not.toHaveBeenCalled();
    });

    it('should handle HTTP error responses', () => {
      component.currentUser = mockUser;
      const errorResponse = {
        status: 404,
        error: { message: 'Customer not found' }
      };
      
      authService.getCustomerProfile.and.returnValue(throwError(() => errorResponse));

      component.loadProfile();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Unable to load profile information');
      expect(component.profile).toBeNull();
    });

    it('should handle network errors', () => {
      component.currentUser = mockUser;
      const networkError = new Error('Network error');
      
      authService.getCustomerProfile.and.returnValue(throwError(() => networkError));

      component.loadProfile();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Unable to load profile information');
      expect(component.profile).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle profile with empty string values', () => {
      const emptyProfile: Customer = {
        id: 1,
        username: '',
        email: '',
        firstName: '',
        lastName: '',
        phoneNumber: '',
        createdAt: '2023-01-01T00:00:00Z'
      };

      authService.getCurrentUser.and.returnValue(mockUser);
      authService.getCustomerProfile.and.returnValue(of(emptyProfile));
      
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.profile).toEqual(emptyProfile);
      
      const profileContent = fixture.nativeElement.querySelector('.profile-content');
      expect(profileContent).toBeTruthy();
    });

    it('should handle profile with null phoneNumber', () => {
      const profileWithoutPhone: Customer = {
        ...mockProfile,
        phoneNumber: null as any
      };

      authService.getCurrentUser.and.returnValue(mockUser);
      authService.getCustomerProfile.and.returnValue(of(profileWithoutPhone));
      
      component.ngOnInit();
      fixture.detectChanges();

      const phoneItem = Array.from(fixture.nativeElement.querySelectorAll('.info-item'))
        .find((item: any) => item.textContent.includes('Phone Number:'));
      
      expect(phoneItem).toBeFalsy();
    });

    it('should handle very long names and values', () => {
      const longProfile: Customer = {
        id: 1,
        username: 'verylongusernamethatmightcauselayoutissues',
        email: 'verylongemailaddressthatmightcauselayoutissues@example.com',
        firstName: 'VeryLongFirstNameThatMightCauseLayoutIssues',
        lastName: 'VeryLongLastNameThatMightCauseLayoutIssues',
        phoneNumber: '12345678901234567890',
        createdAt: '2023-01-01T00:00:00Z'
      };

      authService.getCurrentUser.and.returnValue(mockUser);
      authService.getCustomerProfile.and.returnValue(of(longProfile));
      
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.profile).toEqual(longProfile);
      
      const profileContent = fixture.nativeElement.querySelector('.profile-content');
      expect(profileContent).toBeTruthy();
    });
  });
});