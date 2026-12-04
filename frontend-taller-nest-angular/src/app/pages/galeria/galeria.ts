import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Foto } from '../../models/foto';
import { AuthService } from '../../services/auth-service';
import { FotosService } from '../../services/fotos-service';

interface Aviso {
  texto: string;
  tipo: 'ok' | 'error';
}

@Component({
  imports: [FormsModule, RouterLink, DecimalPipe],
  selector: 'app-galeria',
  templateUrl: './galeria.html',
})
export class Galeria implements OnInit {
  private fotosService = inject(FotosService);
  protected auth = inject(AuthService);

  protected fotos = signal<Foto[]>([]);
  protected total = signal(0);
  protected cargando = signal(true);
  protected error = signal('');
  protected busqueda = signal('');
  protected busquedaAplicada = signal('');

  protected readonly limite = 12;
  protected readonly esqueletos = Array.from({ length: 8 }, (_, i) => i);
  protected pagina = signal(1);
  protected totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.limite)));

  // Estado de cada tarjeta: imágenes que no cargaron, mensajes y confirmación de borrado
  protected imagenesRotas = signal(new Set<number>());
  protected avisos = signal<Record<number, Aviso>>({});
  protected confirmando = signal<number | null>(null);

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.fotosService
      .listar({ q: this.busquedaAplicada(), page: this.pagina(), limit: this.limite })
      .subscribe({
        next: (pagina) => {
          this.fotos.set(pagina.data);
          this.total.set(pagina.total);
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('No se pudo conectar con la API.');
          this.cargando.set(false);
        },
      });
  }

  buscar() {
    this.busquedaAplicada.set(this.busqueda().trim());
    this.pagina.set(1);
    this.cargar();
  }

  verTodas() {
    this.busqueda.set('');
    this.buscar();
  }

  irAPagina(pagina: number) {
    this.pagina.set(pagina);
    this.cargar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  calificar(foto: Foto, calificacion: number) {
    this.fotosService.actualizar(foto.id, { calificacion }).subscribe({
      next: (actualizada) => {
        this.fotos.update((lista) =>
          lista.map((f) => (f.id === actualizada.id ? { ...f, ...actualizada } : f)),
        );
        this.avisar(foto.id, { texto: 'Calificación guardada', tipo: 'ok' });
      },
      error: (e: HttpErrorResponse) =>
        this.avisar(foto.id, {
          texto:
            e.status === 403
              ? 'Solo el autor o un admin puede calificar esta foto'
              : mensajeDeError(e, 'No se pudo guardar la calificación'),
          tipo: 'error',
        }),
    });
  }

  eliminar(foto: Foto) {
    this.confirmando.set(null);
    this.fotosService.eliminar(foto.id).subscribe({
      next: () => {
        this.fotos.update((lista) => lista.filter((f) => f.id !== foto.id));
        this.total.update((t) => t - 1);
        if (this.fotos().length === 0 && this.pagina() > 1) this.irAPagina(this.pagina() - 1);
      },
      error: (e: HttpErrorResponse) =>
        this.avisar(foto.id, {
          texto:
            e.status === 403
              ? 'Solo un admin puede eliminar'
              : mensajeDeError(e, 'No se pudo eliminar la foto'),
          tipo: 'error',
        }),
    });
  }

  marcarRota(id: number) {
    this.imagenesRotas.update((rotas) => new Set(rotas).add(id));
  }

  private avisar(id: number, aviso: Aviso) {
    this.avisos.update((avisos) => ({ ...avisos, [id]: aviso }));
    // El mensaje se oculta a los 4 s, salvo que otro más reciente lo haya reemplazado
    setTimeout(() => {
      this.avisos.update((avisos) => {
        if (avisos[id] !== aviso) return avisos;
        const resto = { ...avisos };
        delete resto[id];
        return resto;
      });
    }, 4000);
  }
}

// El ValidationPipe del backend devuelve un mensaje o una lista de mensajes
function mensajeDeError(e: HttpErrorResponse, porDefecto: string): string {
  const mensaje: unknown = e.error?.message;
  return mensaje ? [mensaje].flat().join('. ') : porDefecto;
}
