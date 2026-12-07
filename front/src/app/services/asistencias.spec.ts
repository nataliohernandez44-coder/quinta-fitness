import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { AsistenciasService } from './asistencias';

describe('AsistenciasService', () => {
  let service: AsistenciasService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(AsistenciasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
