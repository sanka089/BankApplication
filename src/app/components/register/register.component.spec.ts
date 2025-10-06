import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../services/auth.service';
import { CustomerRegistrationDto, RegisterResponse } from '../../models/customer.model';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['register']);

    await TestBed.configureTestingModule({
      imports: [RegisterComponent, ReactiveFormsModule, RouterTestingModule.withRoutes([])],
      providers: [
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    router = TestBed.inject(Router);
    
    // Spy on router methods since we're using the RouterTestingModule's router
    spyOn(router, 'navigate');
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Form Initialization', () => {
    it('should initialize form with empty fields', () => {
      expect(component.registerForm.get('username')?.value).toBe('');
      expect(component.registerForm.get('email')?.value).toBe('');
      expect(component.registerForm.get('password')?.value).toBe('');
      expect(component.registerForm.get('firstName')?.value).toBe('');
      expect(component.registerForm.get('lastName')?.value).toBe('');
      expect(component.registerForm.get('phoneNumber')?.value).toBe('');
    });

    it('should initialize with default state', () => {
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('');
      expect(component.successMessage).toBe('');
    });
  });

  describe('Form Validation', () => {
    it('should be invalid when required fields are empty', () => {
      expect(component.registerForm.valid).toBe(false);
    });

    it('should validate username requirements', () => {
      const usernameControl = component.registerForm.get('username');
      
      // Empty username
      expect(usernameControl?.hasError('required')).toBe(true);
      
      // Too short username
      usernameControl?.setValue('ab');
      expect(usernameControl?.hasError('minlength')).toBe(true);
      
      // Too long username
      usernameControl?.setValue('a'.repeat(51));
      expect(usernameControl?.hasError('maxlength')).toBe(true);
      
      // Valid username
      usernameControl?.setValue('validuser');
      expect(usernameControl?.valid).toBe(true);
    });

    it('should validate email format', () => {
      const emailControl = component.registerForm.get('email');
      
      // Empty email
      expect(emailControl?.hasError('required')).toBe(true);
      
      // Invalid email format
      emailControl?.setValue('invalid-email');
      expect(emailControl?.hasError('email')).toBe(true);
      
      // Valid email
      emailControl?.setValue('test@example.com');
      expect(emailControl?.valid).toBe(true);
    });

    it('should validate password minimum length', () => {
      const passwordControl = component.registerForm.get('password');
      
      // Empty password
      expect(passwordControl?.hasError('required')).toBe(true);
      
      // Too short password
      passwordControl?.setValue('123');
      expect(passwordControl?.hasError('minlength')).toBe(true);
      
      // Valid password
      passwordControl?.setValue('password123');
      expect(passwordControl?.valid).toBe(true);
    });

    it('should validate required firstName and lastName', () => {
      const firstNameControl = component.registerForm.get('firstName');
      const lastNameControl = component.registerForm.get('lastName');
      
      expect(firstNameControl?.hasError('required')).toBe(true);
      expect(lastNameControl?.hasError('required')).toBe(true);
      
      firstNameControl?.setValue('John');
      lastNameControl?.setValue('Doe');
      
      expect(firstNameControl?.valid).toBe(true);
      expect(lastNameControl?.valid).toBe(true);
    });

    it('should treat phoneNumber as optional', () => {
      const phoneNumberControl = component.registerForm.get('phoneNumber');
      
      expect(phoneNumberControl?.valid).toBe(true); // Should be valid even when empty
      
      phoneNumberControl?.setValue('1234567890');
      expect(phoneNumberControl?.valid).toBe(true);
    });

    it('should be valid when all required fields are filled correctly', () => {
      component.registerForm.patchValue({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        phoneNumber: '1234567890'
      });

      expect(component.registerForm.valid).toBe(true);
    });
  });

  describe('Form Submission', () => {
    beforeEach(() => {
      component.registerForm.patchValue({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        phoneNumber: '1234567890'
      });
    });

    it('should not submit when form is invalid', () => {
      component.registerForm.patchValue({
        username: '',
        email: 'invalid-email'
      });

      component.onSubmit();

      expect(authService.register).not.toHaveBeenCalled();
    });

    it('should submit valid form and show success message', fakeAsync(() => {
      const mockResponse: RegisterResponse = {
        success: true,
        message: 'Registration successful',
        customerId: 1,
        username: 'testuser'
      };

      authService.register.and.returnValue(of(mockResponse));

      component.onSubmit();

      const expectedRegistrationData: CustomerRegistrationDto = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        phoneNumber: '1234567890'
      };

      expect(component.isLoading).toBe(false);
      expect(authService.register).toHaveBeenCalledWith(expectedRegistrationData);
      expect(component.successMessage).toBe('Account created successfully! You can now sign in.');
      expect(component.errorMessage).toBe('');

      // Test navigation after timeout
      tick(2000);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    }));

    it('should handle registration failure', () => {
      const mockResponse: RegisterResponse = {
        success: false,
        message: 'Username already exists',
        customerId: 0,
        username: ''
      };

      authService.register.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Username already exists');
      expect(component.successMessage).toBe('');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should handle HTTP error during registration', () => {
      const errorResponse = {
        error: { message: 'Server error occurred' }
      };

      authService.register.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Server error occurred');
      expect(component.successMessage).toBe('');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should handle HTTP error without specific message', () => {
      const errorResponse = { status: 500 };

      authService.register.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('An error occurred during registration');
      expect(component.successMessage).toBe('');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should clear messages before new submission', () => {
      component.errorMessage = 'Previous error';
      component.successMessage = 'Previous success';
      
      const mockResponse: RegisterResponse = {
        success: true,
        message: 'Registration successful',
        customerId: 1,
        username: 'testuser'
      };

      authService.register.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.errorMessage).toBe('');
      // successMessage should be set to new message
      expect(component.successMessage).toBe('Account created successfully! You can now sign in.');
    });
  });

  describe('Template Integration', () => {
    it('should disable submit button when form is invalid', () => {
      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(true);
    });

    it('should enable submit button when form is valid', () => {
      component.registerForm.patchValue({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(false);
    });

    it('should disable submit button when loading', () => {
      component.registerForm.patchValue({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });
      component.isLoading = true;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(true);
    });

    it('should show loading text when isLoading is true', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.textContent.trim()).toBe('Creating Account...');
    });

    it('should show normal text when not loading', () => {
      component.isLoading = false;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.textContent.trim()).toBe('Create Account');
    });

    it('should display error message when present', () => {
      component.errorMessage = 'Registration failed';
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-message');
      
      expect(errorElement.textContent.trim()).toBe('Registration failed');
    });

    it('should display success message when present', () => {
      component.successMessage = 'Registration successful';
      fixture.detectChanges();

      const successElement = fixture.nativeElement.querySelector('.success-message');
      
      expect(successElement.textContent.trim()).toBe('Registration successful');
    });

    it('should have link to login page', () => {
      const loginLink = fixture.nativeElement.querySelector('a[routerLink="/login"]');
      
      expect(loginLink).toBeTruthy();
      expect(loginLink.textContent.trim()).toBe('Sign in');
    });

    it('should call onSubmit when form is submitted', () => {
      spyOn(component, 'onSubmit');
      
      const form = fixture.nativeElement.querySelector('form');
      form.dispatchEvent(new Event('submit'));

      expect(component.onSubmit).toHaveBeenCalled();
    });

    it('should show form validation errors when fields are touched', () => {
      const usernameControl = component.registerForm.get('username');
      const emailControl = component.registerForm.get('email');
      
      usernameControl?.markAsTouched();
      emailControl?.setValue('invalid-email');
      emailControl?.markAsTouched();
      
      fixture.detectChanges();

      const errorElements = fixture.nativeElement.querySelectorAll('.error-message');
      expect(errorElements.length).toBeGreaterThan(0);
    });

    it('should bind form controls to inputs correctly', () => {
      const usernameInput = fixture.nativeElement.querySelector('#username');
      const emailInput = fixture.nativeElement.querySelector('#email');
      
      usernameInput.value = 'testuser';
      usernameInput.dispatchEvent(new Event('input'));
      
      emailInput.value = 'test@example.com';
      emailInput.dispatchEvent(new Event('input'));

      expect(component.registerForm.get('username')?.value).toBe('testuser');
      expect(component.registerForm.get('email')?.value).toBe('test@example.com');
    });
  });

  describe('Navigation Timer', () => {
    it('should navigate to login after successful registration with delay', fakeAsync(() => {
      const mockResponse: RegisterResponse = {
        success: true,
        message: 'Registration successful',
        customerId: 1,
        username: 'testuser'
      };

      component.registerForm.patchValue({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      });

      authService.register.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(router.navigate).not.toHaveBeenCalled();
      
      tick(1999); // Just before 2 seconds
      expect(router.navigate).not.toHaveBeenCalled();
      
      tick(1); // Complete 2 seconds
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    }));
  });
});