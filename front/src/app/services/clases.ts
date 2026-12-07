import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface ClaseGrupal {
  id?: number;
  id_disciplina: number;
  id_entrenador: number;
  id_horario: number;
  cupo_maximo: number;
  nombre_disciplina?: string;
  entrenador_nombre?: string;
  entrenador_apellido?: string;
  dia_semana?: string;
  hora_inicio?: string;
  hora_fin?: string;
  ocupados_hoy?: number;
}

export interface AsistenciaClaseItem {
  id: number;
  id_clase: number;
  id_cliente: number;
  fecha_asistencia: string;
  nombre_disciplina: string;
  dia_semana: string;
  hora_inicio: string;
  hora_fin: string;
  cupo_maximo: number;
  nombre: string;
  apellido: string;
}

@Injectable({
  providedIn: 'root',
})
export class ClasesService {
  private baseUrl = `${API_BASE_URL}/clases`;

  constructor(private http: HttpClient) {}

  obtenerClases(): Observable<{ success: boolean; clases: ClaseGrupal[] }> {
    return this.http.get<{ success: boolean; clases: ClaseGrupal[] }>(this.baseUrl);
  }

  crearClase(clase: ClaseGrupal): Observable<any> {
    return this.http.post(this.baseUrl, clase);
  }

  actualizarClase(id: number, clase: ClaseGrupal): Observable<any> {
    return this.http.put(`${this.baseUrl}/${id}`, clase);
  }

  eliminarClase(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }

  obtenerAsistenciasClases(): Observable<{ success: boolean; asistencias: AsistenciaClaseItem[] }> {
    return this.http.get<{ success: boolean; asistencias: AsistenciaClaseItem[] }>(
      `${this.baseUrl}/asistencias`
    );
  }

  registrarAsistenciaClase(
    idClase: number,
    payload: { codigo: string; fecha_asistencia?: string }
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/${idClase}/asistencias`, payload);
  }

  eliminarAsistenciaClase(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/asistencias/${id}`);
  }
}
