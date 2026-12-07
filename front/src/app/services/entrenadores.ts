import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface Entrenador {
  id?: number;
  id_usuario?: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  password?: string;
  especialidad: string;
  horario_laboral: string;
  estatus?: number;
}

@Injectable({
  providedIn: 'root',
})
export class EntrenadoresService {
  private baseUrl = `${API_BASE_URL}/entrenadores`;

  constructor(private http: HttpClient) {}

  obtenerEntrenadores(): Observable<{ success: boolean; entrenadores: Entrenador[] }> {
    return this.http.get<{ success: boolean; entrenadores: Entrenador[] }>(this.baseUrl);
  }

  crearEntrenador(entrenador: Entrenador): Observable<any> {
    return this.http.post(this.baseUrl, entrenador);
  }

  actualizarEntrenador(id: number, entrenador: Entrenador): Observable<any> {
    return this.http.put(`${this.baseUrl}/${id}`, entrenador);
  }

  eliminarEntrenador(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
