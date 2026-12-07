import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface RutinaDetalle {
  id?: number;
  id_rutina?: number;
  id_ejercicio: number;
  series: number;
  repeticiones: number;
  peso_sugerido?: string | null;
  nombre_ejercicio?: string;
  grupo_muscular?: string;
}

export interface Rutina {
  id?: number;
  id_cliente: number;
  id_entrenador: number;
  nombre_rutina: string;
  fecha_asignacion: string;
  fecha_vencimiento?: string | null;
  socio_nombre?: string;
  socio_apellido?: string;
  entrenador_nombre?: string;
  entrenador_apellido?: string;
  detalles: RutinaDetalle[];
}

@Injectable({
  providedIn: 'root',
})
export class RutinasService {
  private baseUrl = `${API_BASE_URL}/rutinas`;

  constructor(private http: HttpClient) {}

  obtenerRutinas(): Observable<{ success: boolean; rutinas: Rutina[] }> {
    return this.http.get<{ success: boolean; rutinas: Rutina[] }>(this.baseUrl);
  }

  crearRutina(rutina: Rutina): Observable<any> {
    return this.http.post(this.baseUrl, rutina);
  }

  actualizarRutina(id: number, rutina: Rutina): Observable<any> {
    return this.http.put(`${this.baseUrl}/${id}`, rutina);
  }

  eliminarRutina(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
