import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { LoadingInterceptor } from './loading.interceptor';

describe('LoadingInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let interceptor: LoadingInterceptor;
  let consoleLogSpy: jasmine.Spy;

  beforeEach(() => {
    const loadingInterceptorInstance = new LoadingInterceptor();
    
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: LoadingInterceptor, useValue: loadingInterceptorInstance },
        {
          provide: HTTP_INTERCEPTORS,
          useValue: loadingInterceptorInstance,
          multi: true
        }
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    interceptor = TestBed.inject(LoadingInterceptor);
    consoleLogSpy = spyOn(console, 'log');
  });

  afterEach(() => {
    httpMock.verify();
    // Reset active requests counter for clean tests
    interceptor['activeRequests'] = 0;
  });

  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });

  describe('Loading State Management', () => {
    const testUrl = '/api/test';

    it('should log loading started for first request', () => {
      httpClient.get(testUrl).subscribe();

      const req = httpMock.expectOne(testUrl);
      
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');
      expect(interceptor['activeRequests']).toBe(1);

      req.flush({ success: true });
      
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
      expect(interceptor['activeRequests']).toBe(0);
    });

    it('should track multiple concurrent requests correctly', () => {
      const testUrl2 = '/api/test2';
      const testUrl3 = '/api/test3';

      // Start first request
      httpClient.get(testUrl).subscribe();
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');
      expect(interceptor['activeRequests']).toBe(1);

      // Start second request
      httpClient.get(testUrl2).subscribe();
      expect(interceptor['activeRequests']).toBe(2);
      // Should not log "Loading started" again since already active
      expect(consoleLogSpy).toHaveBeenCalledTimes(1);

      // Start third request
      httpClient.get(testUrl3).subscribe();
      expect(interceptor['activeRequests']).toBe(3);

      const req1 = httpMock.expectOne(testUrl);
      const req2 = httpMock.expectOne(testUrl2);
      const req3 = httpMock.expectOne(testUrl3);

      // Complete first request
      req1.flush({ success: true });
      expect(interceptor['activeRequests']).toBe(2);
      // Should not log "Loading finished" yet since other requests are active
      expect(consoleLogSpy).not.toHaveBeenCalledWith('Loading finished');

      // Complete second request
      req2.flush({ success: true });
      expect(interceptor['activeRequests']).toBe(1);
      expect(consoleLogSpy).not.toHaveBeenCalledWith('Loading finished');

      // Complete third request
      req3.flush({ success: true });
      expect(interceptor['activeRequests']).toBe(0);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
    });

    it('should handle request errors and still decrement counter', () => {
      httpClient.get(testUrl).subscribe({
        next: () => fail('Expected an error'),
        error: () => {
          // Error expected
        }
      });

      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');
      expect(interceptor['activeRequests']).toBe(1);

      const req = httpMock.expectOne(testUrl);
      req.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      expect(interceptor['activeRequests']).toBe(0);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
    });

    it('should handle mix of successful and failed requests', () => {
      const testUrl2 = '/api/test2';

      // Start two requests
      httpClient.get(testUrl).subscribe();
      httpClient.get(testUrl2).subscribe({
        next: () => fail('Expected an error'),
        error: () => {
          // Error expected
        }
      });

      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');
      expect(interceptor['activeRequests']).toBe(2);

      const req1 = httpMock.expectOne(testUrl);
      const req2 = httpMock.expectOne(testUrl2);

      // Complete first request successfully
      req1.flush({ success: true });
      expect(interceptor['activeRequests']).toBe(1);

      // Complete second request with error
      req2.flush('Error', { status: 400, statusText: 'Bad Request' });
      expect(interceptor['activeRequests']).toBe(0);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
    });

    it('should handle rapid sequential requests', () => {
      const urls = ['/api/test1', '/api/test2', '/api/test3', '/api/test4'];
      const subscriptions = urls.map(url => httpClient.get(url).subscribe());

      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');
      expect(interceptor['activeRequests']).toBe(4);

      const requests = urls.map(url => httpMock.expectOne(url));

      // Complete all requests
      requests.forEach(req => req.flush({ success: true }));

      expect(interceptor['activeRequests']).toBe(0);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
      expect(consoleLogSpy).toHaveBeenCalledTimes(2); // Started and finished
    });

    it('should maintain correct counter across different HTTP methods', () => {
      const getUrl = '/api/get';
      const postUrl = '/api/post';
      const putUrl = '/api/put';
      const deleteUrl = '/api/delete';

      // Start requests with different methods
      httpClient.get(getUrl).subscribe();
      httpClient.post(postUrl, {}).subscribe();
      httpClient.put(putUrl, {}).subscribe();
      httpClient.delete(deleteUrl).subscribe();

      expect(interceptor['activeRequests']).toBe(4);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');

      const getReq = httpMock.expectOne(getUrl);
      const postReq = httpMock.expectOne(postUrl);
      const putReq = httpMock.expectOne(putUrl);
      const deleteReq = httpMock.expectOne(deleteUrl);

      // Complete all requests
      getReq.flush({ data: 'get response' });
      postReq.flush({ data: 'post response' });
      putReq.flush({ data: 'put response' });
      deleteReq.flush({ data: 'delete response' });

      expect(interceptor['activeRequests']).toBe(0);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
    });

    it('should not log loading messages when activeRequests is already managed', () => {
      // Simulate starting with some active requests (edge case)
      interceptor['activeRequests'] = 1;

      httpClient.get(testUrl).subscribe();

      // Should increment to 2 but not log "Loading started" since it was already > 0
      expect(interceptor['activeRequests']).toBe(2);
      expect(consoleLogSpy).not.toHaveBeenCalledWith('Loading started');

      const req = httpMock.expectOne(testUrl);
      req.flush({ success: true });

      // Should decrement to 1 but not log "Loading finished" since still > 0
      expect(interceptor['activeRequests']).toBe(1);
      expect(consoleLogSpy).not.toHaveBeenCalledWith('Loading finished');
    });
  });

  describe('Private setLoading method behavior', () => {
    it('should only log loading started when transitioning from 0 to 1 active requests', () => {
      // Access private method for direct testing
      const setLoadingMethod = interceptor['setLoading'].bind(interceptor);

      // Simulate first request
      interceptor['activeRequests'] = 1;
      setLoadingMethod(true);
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading started');

      // Simulate additional requests (should not log again)
      interceptor['activeRequests'] = 2;
      setLoadingMethod(true);
      expect(consoleLogSpy).toHaveBeenCalledTimes(1);

      interceptor['activeRequests'] = 3;
      setLoadingMethod(true);
      expect(consoleLogSpy).toHaveBeenCalledTimes(1);
    });

    it('should only log loading finished when transitioning from active to 0 requests', () => {
      const setLoadingMethod = interceptor['setLoading'].bind(interceptor);

      // Set initial state with active requests
      interceptor['activeRequests'] = 2;
      setLoadingMethod(false);
      // Should not log finished since activeRequests > 0
      expect(consoleLogSpy).not.toHaveBeenCalledWith('Loading finished');

      interceptor['activeRequests'] = 1;
      setLoadingMethod(false);
      // Should not log finished since activeRequests > 0
      expect(consoleLogSpy).not.toHaveBeenCalledWith('Loading finished');

      interceptor['activeRequests'] = 0;
      setLoadingMethod(false);
      // Should log finished since activeRequests === 0
      expect(consoleLogSpy).toHaveBeenCalledWith('Loading finished');
    });
  });
});