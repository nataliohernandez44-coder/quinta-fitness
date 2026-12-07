import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { PlanesPagosService } from './planes-pagos';

describe('PlanesPagosService', () => {
  let service: PlanesPagosService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(PlanesPagosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
