import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler } from '@angular/common/http';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

@Injectable()
export class LoadingInterceptor implements HttpInterceptor {
  private activeRequests = 0;

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<any> {
    this.activeRequests++;
    this.setLoading(true);

    return next.handle(request).pipe(
      finalize(() => {
        this.activeRequests--;
        if (this.activeRequests === 0) {
          this.setLoading(false);
        }
      })
    );
  }

  private setLoading(loading: boolean): void {
    // You can implement a loading service here to show/hide global loading indicator
    // For now, we'll just log it
    if (loading && this.activeRequests === 1) {
      console.log('Loading started');
    } else if (!loading && this.activeRequests === 0) {
      console.log('Loading finished');
    }
  }
}