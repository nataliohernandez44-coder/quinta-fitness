import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { SociosService } from './socios';

describe('SociosService', () => {
  let service: SociosService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(SociosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
