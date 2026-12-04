import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../services/auth-service';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-registro',
  templateUrl: './registro.html',
})
export class Registro {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected nombre = signal('');
  protected email = signal('');
  protected password = signal('');
  protected errores = signal<string[]>([]);
  protected enviando = signal(false);

  // Registra al usuario y, si todo sale bien, inicia sesión con los mismos datos
  registrar() {
    this.errores.set([]);
    this.enviando.set(true);
    this.auth
      .registro(this.nombre(), this.email(), this.password())
      .pipe(switchMap(() => this.auth.login(this.email(), this.password())))
      .subscribe({
        next: () => this.router.navigate(['/']),
        error: (e) => {
          this.errores.set([e.error?.message ?? 'No se pudo crear la cuenta'].flat());
          this.enviando.set(false);
        },
      });
  }
}
