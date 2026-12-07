import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface RolItem {
  id?: number;
  nombre_rol: string;
  descripcion?: string;
}

export interface ResumenSerieDia {
  dia: string;
  entradas: number;
  denegados: number;
  salidas: number;
}

export interface ResumenDashboard {
  socios: number;
  vigentes: number;
  pagos: number;
  clases: number;
  dentro: number;
  serie: ResumenSerieDia[];
}

export interface Disciplina {
  id?: number;
  nombre_disciplina: string;
  descripcion?: string;
}

export interface Horario {
  id?: number;
  dia_semana: 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo';
  hora_inicio: string;
  hora_fin: string;
}

export interface Ejercicio {
  id?: number;
  nombre_ejercicio: string;
  grupo_muscular?: string;
  descripcion_tecnica?: string;
  url_video?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CatalogosService {
  private baseUrl = API_BASE_URL;

  constructor(private http: HttpClient) {}

  obtenerRoles(): Observable<{ success: boolean; roles: RolItem[] }> {
    return this.http.get<{ success: boolean; roles: RolItem[] }>(`${this.baseUrl}/roles`);
  }

  crearRol(data: RolItem): Observable<any> {
    return this.http.post(`${this.baseUrl}/roles`, data);
  }

  actualizarRol(id: number, data: RolItem): Observable<any> {
    return this.http.put(`${this.baseUrl}/roles/${id}`, data);
  }

  eliminarRol(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/roles/${id}`);
  }

  obtenerResumen(): Observable<{ success: boolean; resumen: ResumenDashboard }> {
    return this.http.get<{ success: boolean; resumen: ResumenDashboard }>(`${this.baseUrl}/resumen`);
  }

  // Disciplinas
  obtenerDisciplinas(): Observable<{ success: boolean; disciplinas: Disciplina[] }> {
    return this.http.get<{ success: boolean; disciplinas: Disciplina[] }>(
      `${this.baseUrl}/disciplinas`
    );
  }

  crearDisciplina(data: Disciplina): Observable<any> {
    return this.http.post(`${this.baseUrl}/disciplinas`, data);
  }

  actualizarDisciplina(id: number, data: Disciplina): Observable<any> {
    return this.http.put(`${this.baseUrl}/disciplinas/${id}`, data);
  }

  eliminarDisciplina(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/disciplinas/${id}`);
  }

  // Horarios
  obtenerHorarios(): Observable<{ success: boolean; horarios: Horario[] }> {
    return this.http.get<{ success: boolean; horarios: Horario[] }>(`${this.baseUrl}/horarios`);
  }

  crearHorario(data: Horario): Observable<any> {
    return this.http.post(`${this.baseUrl}/horarios`, data);
  }

  actualizarHorario(id: number, data: Horario): Observable<any> {
    return this.http.put(`${this.baseUrl}/horarios/${id}`, data);
  }

  eliminarHorario(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/horarios/${id}`);
  }

  // Ejercicios
  obtenerEjercicios(): Observable<{ success: boolean; ejercicios: Ejercicio[] }> {
    return this.http.get<{ success: boolean; ejercicios: Ejercicio[] }>(`${this.baseUrl}/ejercicios`);
  }

  crearEjercicio(data: Ejercicio): Observable<any> {
    return this.http.post(`${this.baseUrl}/ejercicios`, data);
  }

  actualizarEjercicio(id: number, data: Ejercicio): Observable<any> {
    return this.http.put(`${this.baseUrl}/ejercicios/${id}`, data);
  }

  eliminarEjercicio(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/ejercicios/${id}`);
  }
}
