import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { FotosService } from './fotos-service';

describe('FotosService', () => {
  let service: FotosService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(FotosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
