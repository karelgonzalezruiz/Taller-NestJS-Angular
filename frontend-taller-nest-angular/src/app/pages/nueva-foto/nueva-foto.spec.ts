import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NuevaFoto } from './nueva-foto';

describe('NuevaFoto', () => {
  let component: NuevaFoto;
  let fixture: ComponentFixture<NuevaFoto>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NuevaFoto],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(NuevaFoto);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
