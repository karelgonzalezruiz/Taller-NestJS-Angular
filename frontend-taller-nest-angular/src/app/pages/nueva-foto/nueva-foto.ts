import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FotosService } from '../../services/fotos-service';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-nueva-foto',
  templateUrl: './nueva-foto.html',
})
export class NuevaFoto {
  private fotosService = inject(FotosService);
  private router = inject(Router);

  protected titulo = signal('');
  protected descripcion = signal('');
  protected ruta = signal('');
  protected calificacion = signal<number | null>(null);
  protected etiquetas = signal('');
  protected errores = signal<string[]>([]);
  protected enviando = signal(false);

  // Vista previa: solo se intenta cargar cuando la ruta parece una URL
  protected rutaValida = computed(() => /^https?:\/\/\S+$/.test(this.ruta().trim()));
  protected vistaRota = signal(false);
  protected listaEtiquetas = computed(() =>
    this.etiquetas()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  );

  cambiarRuta(ruta: string) {
    this.ruta.set(ruta);
    this.vistaRota.set(false);
  }

  guardar() {
    this.errores.set([]);
    this.enviando.set(true);
    this.fotosService
      .crear({
        titulo: this.titulo(),
        descripcion: this.descripcion().trim() || null,
        ruta: this.ruta().trim(),
        // Si el campo queda vacío se envía null y el backend responde con su mensaje de validación
        calificacion: this.calificacion() as number,
        etiquetas: this.listaEtiquetas(),
      })
      .subscribe({
        next: () => this.router.navigate(['/']),
        // Los mensajes de validación vienen del ValidationPipe del backend
        error: (e) => {
          this.errores.set([e.error?.message ?? 'No se pudo guardar la foto'].flat());
          this.enviando.set(false);
        },
      });
  }
}
