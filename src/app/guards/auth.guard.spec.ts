import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['isLoggedIn']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    guard = TestBed.inject(AuthGuard);
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  describe('canActivate', () => {
    it('should return true when user is logged in', () => {
      authService.isLoggedIn.and.returnValue(true);

      const result = guard.canActivate();

      expect(result).toBe(true);
      expect(authService.isLoggedIn).toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should return false and navigate to login when user is not logged in', () => {
      authService.isLoggedIn.and.returnValue(false);

      const result = guard.canActivate();

      expect(result).toBe(false);
      expect(authService.isLoggedIn).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('should call isLoggedIn only once per activation attempt', () => {
      authService.isLoggedIn.and.returnValue(true);

      guard.canActivate();

      expect(authService.isLoggedIn).toHaveBeenCalledTimes(1);
    });

    it('should navigate to login with correct path when access denied', () => {
      authService.isLoggedIn.and.returnValue(false);

      guard.canActivate();

      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(router.navigate).toHaveBeenCalledTimes(1);
    });
  });

  describe('multiple canActivate calls', () => {
    it('should consistently return true for authenticated users', () => {
      authService.isLoggedIn.and.returnValue(true);

      expect(guard.canActivate()).toBe(true);
      expect(guard.canActivate()).toBe(true);
      expect(guard.canActivate()).toBe(true);

      expect(authService.isLoggedIn).toHaveBeenCalledTimes(3);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should consistently return false and navigate for unauthenticated users', () => {
      authService.isLoggedIn.and.returnValue(false);

      expect(guard.canActivate()).toBe(false);
      expect(guard.canActivate()).toBe(false);

      expect(authService.isLoggedIn).toHaveBeenCalledTimes(2);
      expect(router.navigate).toHaveBeenCalledTimes(2);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('authentication state changes', () => {
    it('should adapt to authentication state changes', () => {
      // Initially not logged in
      authService.isLoggedIn.and.returnValue(false);
      expect(guard.canActivate()).toBe(false);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);

      // Then logged in
      authService.isLoggedIn.and.returnValue(true);
      expect(guard.canActivate()).toBe(true);

      // Then logged out again
      authService.isLoggedIn.and.returnValue(false);
      expect(guard.canActivate()).toBe(false);

      expect(authService.isLoggedIn).toHaveBeenCalledTimes(3);
      expect(router.navigate).toHaveBeenCalledTimes(2);
    });
  });
});