import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { CustomerLoginDto, LoginResponse } from '../../models/customer.model';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule, RouterTestingModule.withRoutes([])],
      providers: [
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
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
      expect(component.loginForm.get('username')?.value).toBe('');
      expect(component.loginForm.get('password')?.value).toBe('');
    });

    it('should have form controls with proper validators', () => {
      const usernameControl = component.loginForm.get('username');
      const passwordControl = component.loginForm.get('password');

      expect(usernameControl?.hasError('required')).toBe(true);
      expect(passwordControl?.hasError('required')).toBe(true);
    });

    it('should initialize with default state', () => {
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('');
    });
  });

  describe('Form Validation', () => {
    it('should be invalid when fields are empty', () => {
      expect(component.loginForm.valid).toBe(false);
    });

    it('should be valid when all required fields are filled', () => {
      component.loginForm.patchValue({
        username: 'testuser',
        password: 'password123'
      });

      expect(component.loginForm.valid).toBe(true);
    });

    it('should show username required error', () => {
      const usernameControl = component.loginForm.get('username');
      usernameControl?.markAsTouched();
      fixture.detectChanges();

      expect(usernameControl?.hasError('required')).toBe(true);
      
      const errorElement = fixture.nativeElement.querySelector('.error-message');
      expect(errorElement?.textContent.trim()).toBe('Username is required');
    });

    it('should show password required error', () => {
      const passwordControl = component.loginForm.get('password');
      passwordControl?.markAsTouched();
      fixture.detectChanges();

      expect(passwordControl?.hasError('required')).toBe(true);
      
      const errorElements = fixture.nativeElement.querySelectorAll('.error-message');
      const passwordError = Array.from(errorElements).find((el: any) => 
        el.textContent.trim() === 'Password is required'
      );
      expect(passwordError).toBeTruthy();
    });
  });

  describe('Form Submission', () => {
    beforeEach(() => {
      component.loginForm.patchValue({
        username: 'testuser',
        password: 'password123'
      });
    });

    it('should not submit when form is invalid', () => {
      component.loginForm.patchValue({
        username: '',
        password: ''
      });

      component.onSubmit();

      expect(authService.login).not.toHaveBeenCalled();
    });

    it('should submit valid form and navigate on successful login', () => {
      const mockResponse: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      authService.login.and.returnValue(of(mockResponse));

      component.onSubmit();

      const expectedLoginData: CustomerLoginDto = {
        username: 'testuser',
        password: 'password123'
      };

      expect(component.isLoading).toBe(false);
      expect(authService.login).toHaveBeenCalledWith(expectedLoginData);
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
      expect(component.errorMessage).toBe('');
    });

    it('should handle login failure with error message from response', () => {
      const mockResponse: LoginResponse = {
        success: false,
        message: 'Invalid credentials',
        customerId: 0,
        username: '',
        fullName: ''
      };

      authService.login.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Invalid credentials');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should handle HTTP error during login', () => {
      const errorResponse = {
        error: { message: 'Server error occurred' }
      };

      authService.login.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Server error occurred');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should handle HTTP error without specific message', () => {
      const errorResponse = { status: 500 };

      authService.login.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('An error occurred during login');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should set loading state during form submission', () => {
      const mockResponse: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      authService.login.and.returnValue(of(mockResponse));

      expect(component.isLoading).toBe(false);
      
      component.onSubmit();
      
      // isLoading should be set to false after the observable completes
      expect(component.isLoading).toBe(false);
    });

    it('should clear error message before new submission', () => {
      component.errorMessage = 'Previous error';
      
      const mockResponse: LoginResponse = {
        success: true,
        message: 'Login successful',
        customerId: 1,
        username: 'testuser',
        fullName: 'Test User'
      };

      authService.login.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.errorMessage).toBe('');
    });
  });

  describe('Template Integration', () => {
    it('should disable submit button when form is invalid', () => {
      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(true);
    });

    it('should enable submit button when form is valid', () => {
      component.loginForm.patchValue({
        username: 'testuser',
        password: 'password123'
      });
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(false);
    });

    it('should disable submit button when loading', () => {
      component.loginForm.patchValue({
        username: 'testuser',
        password: 'password123'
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
      
      expect(submitButton.textContent.trim()).toBe('Signing In...');
    });

    it('should show normal text when not loading', () => {
      component.isLoading = false;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.textContent.trim()).toBe('Sign In');
    });

    it('should display error message when present', () => {
      component.errorMessage = 'Login failed';
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-message');
      
      expect(errorElement.textContent.trim()).toBe('Login failed');
    });

    it('should not display error message when empty', () => {
      component.errorMessage = '';
      fixture.detectChanges();

      const errorElements = fixture.nativeElement.querySelectorAll('.error-message');
      const loginErrorElement = Array.from(errorElements).find((el: any) => 
        el.textContent.trim() === ''
      );
      
      // Should not find an empty error message element displayed
      expect(loginErrorElement).toBeFalsy();
    });

    it('should have link to register page', () => {
      const registerLink = fixture.nativeElement.querySelector('a[routerLink="/register"]');
      
      expect(registerLink).toBeTruthy();
      expect(registerLink.textContent.trim()).toBe('Sign up');
    });

    it('should call onSubmit when form is submitted', () => {
      spyOn(component, 'onSubmit');
      
      const form = fixture.nativeElement.querySelector('form');
      form.dispatchEvent(new Event('submit'));

      expect(component.onSubmit).toHaveBeenCalled();
    });

    it('should bind form controls to inputs', () => {
      const usernameInput = fixture.nativeElement.querySelector('#username');
      const passwordInput = fixture.nativeElement.querySelector('#password');

      usernameInput.value = 'testuser';
      usernameInput.dispatchEvent(new Event('input'));
      
      passwordInput.value = 'testpass';
      passwordInput.dispatchEvent(new Event('input'));

      expect(component.loginForm.get('username')?.value).toBe('testuser');
      expect(component.loginForm.get('password')?.value).toBe('testpass');
    });
  });
});