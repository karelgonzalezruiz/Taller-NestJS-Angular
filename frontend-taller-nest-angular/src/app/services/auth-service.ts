import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { API_URL } from '../api.config';

interface DatosToken {
  sub: number;
  email: string;
  rol: string;
}

// Lee el contenido (payload) del JWT. Solo sirve para mostrar datos en la interfaz:
// la API es la que verifica la firma del token.
function leerToken(token: string | null): DatosToken | null {
  if (!token) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64)) as DatosToken;
  } catch {
    return null;
  }
}

@Service()
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem('token'));
  readonly autenticado = computed(() => this.token() !== null);
  readonly correo = computed(() => leerToken(this.token())?.email ?? null);

  registro(nombre: string, email: string, password: string) {
    return this.http.post(`${API_URL}/auth/registro`, { nombre, email, password });
  }

  login(email: string, password: string) {
    return this.http
      .post<{ access_token: string }>(`${API_URL}/auth/login`, { email, password })
      .pipe(
        tap(({ access_token }) => {
          localStorage.setItem('token', access_token);
          this.token.set(access_token);
        }),
      );
  }

  logout() {
    localStorage.removeItem('token');
    this.token.set(null);
    this.router.navigate(['/login']);
  }
}
