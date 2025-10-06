import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HTTP_INTERCEPTORS, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ErrorInterceptor } from './error.interceptor';

describe('ErrorInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let router: jasmine.SpyObj<Router>;
  let consoleErrorSpy: jasmine.Spy;

  beforeEach(() => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    consoleErrorSpy = spyOn(console, 'error');

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: HTTP_INTERCEPTORS,
          useClass: ErrorInterceptor,
          multi: true
        },
        { provide: Router, useValue: routerSpy }
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    // Just check that the test setup works without directly injecting the interceptor
    expect(httpMock).toBeTruthy();
    expect(httpClient).toBeTruthy();
  });

  describe('HTTP Error Handling', () => {
    const testUrl = '/api/test';

    it('should handle successful requests without interference', () => {
      const mockResponse = { success: true };

      httpClient.get(testUrl).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(testUrl);
      req.flush(mockResponse);
      
      expect(consoleErrorSpy).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should handle 401 Unauthorized error and redirect to login', () => {
      const errorMessage = 'Unauthorized access';

      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Unauthorized. Please log in again.');
          expect(error.status).toBe(401);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush(errorMessage, { status: 401, statusText: 'Unauthorized' });

      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(consoleErrorSpy).toHaveBeenCalledWith('HTTP Error:', 'Unauthorized. Please log in again.');
    });

    it('should handle 403 Forbidden error', () => {
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Access forbidden.');
          expect(error.status).toBe(403);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush('Forbidden', { status: 403, statusText: 'Forbidden' });

      expect(router.navigate).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith('HTTP Error:', 'Access forbidden.');
    });

    it('should handle 404 Not Found error', () => {
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Resource not found.');
          expect(error.status).toBe(404);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush('Not Found', { status: 404, statusText: 'Not Found' });

      expect(router.navigate).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith('HTTP Error:', 'Resource not found.');
    });

    it('should handle 500 Internal Server Error', () => {
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Internal server error. Please try again later.');
          expect(error.status).toBe(500);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush('Internal Server Error', { status: 500, statusText: 'Internal Server Error' });

      expect(router.navigate).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith('HTTP Error:', 'Internal server error. Please try again later.');
    });

    it('should handle server error with custom message from response body', () => {
      const customErrorResponse = { message: 'Custom server error message' };

      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Custom server error message');
          expect(error.status).toBe(400);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush(customErrorResponse, { status: 400, statusText: 'Bad Request' });

      expect(consoleErrorSpy).toHaveBeenCalledWith('HTTP Error:', 'Custom server error message');
    });

    it('should handle unknown server error with default format', () => {
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toContain('Error Code: 418');
          expect(error.message).toContain('I\'m a teapot');
          expect(error.status).toBe(418);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush('I\'m a teapot', { status: 418, statusText: 'I\'m a teapot' });

      expect(consoleErrorSpy).toHaveBeenCalledWith(jasmine.stringMatching('HTTP Error:'), jasmine.stringMatching(/Error Code: 418[\s\S]*I'm a teapot/));
    });

    it('should handle client-side error (ErrorEvent)', () => {
      const errorEvent = new ErrorEvent('Network error', {
        message: 'Connection failed'
      });

      // Create a mock HttpErrorResponse with client-side error
      const errorResponse = new HttpErrorResponse({
        error: errorEvent,
        status: 0,
        statusText: 'Unknown Error'
      });

      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error: HttpErrorResponse) => {
          expect(error.message).toBe('Error: Connection failed');
          expect(error.status).toBe(0);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.error(errorEvent);

      expect(consoleErrorSpy).toHaveBeenCalledWith('HTTP Error:', 'Error: Connection failed');
    });

    it('should preserve original error properties while adding message', () => {
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Resource not found.');
          expect(error.status).toBe(404);
          expect(error.statusText).toBe('Not Found');
          expect(error.url).toBe(testUrl);
        }
      });

      const req = httpMock.expectOne(testUrl);
      req.flush('Not found', { status: 404, statusText: 'Not Found' });
    });

    it('should handle multiple concurrent requests with errors', () => {
      const testUrl2 = '/api/test2';
      let error1Handled = false;
      let error2Handled = false;

      // First request - 401 error
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Unauthorized. Please log in again.');
          error1Handled = true;
        }
      });

      // Second request - 404 error
      httpClient.get(testUrl2).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.message).toBe('Resource not found.');
          error2Handled = true;
        }
      });

      const req1 = httpMock.expectOne(testUrl);
      const req2 = httpMock.expectOne(testUrl2);

      req1.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
      req2.flush('Not Found', { status: 404, statusText: 'Not Found' });

      expect(error1Handled).toBe(true);
      expect(error2Handled).toBe(true);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(router.navigate).toHaveBeenCalledTimes(1); // Only for 401 error
      expect(consoleErrorSpy).toHaveBeenCalledTimes(2);
    });
  });
});