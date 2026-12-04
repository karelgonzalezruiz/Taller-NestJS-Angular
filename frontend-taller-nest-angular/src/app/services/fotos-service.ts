import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_URL } from '../api.config';
import { Foto, NuevaFoto, Pagina } from '../models/foto';

@Service()
export class FotosService {
  private http = inject(HttpClient);
  private url = `${API_URL}/fotos`;

  listar(filtro: { q?: string; min?: number; page?: number; limit?: number } = {}) {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== '') params = params.set(clave, valor);
    }
    return this.http.get<Pagina<Foto>>(this.url, { params });
  }

  crear(foto: NuevaFoto) {
    return this.http.post<Foto>(this.url, foto);
  }

  actualizar(id: number, cambios: Partial<NuevaFoto>) {
    return this.http.patch<Foto>(`${this.url}/${id}`, cambios);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
