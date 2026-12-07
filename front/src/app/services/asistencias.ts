import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface AsistenciaItem {
  id: number;
  id_cliente: number;
  fecha_hora_ingreso: string;
  fecha_hora_salida: string | null;
  acceso_permitido: number;
  motivo_rechazo: string | null;
  nombre: string;
  apellido: string;
  correo: string;
  vigente?: boolean;
  fecha_vencimiento?: string | null;
  nombre_membresia?: string | null;
}

export interface AccesoResponse {
  success: boolean;
  movimiento?: 'entrada' | 'salida';
  acceso_permitido?: boolean;
  motivo_rechazo?: string | null;
  message: string;
  socio?: string;
  id_cliente?: number;
  codigo_barras?: string;
  nombre_membresia?: string | null;
  fecha_vencimiento?: string | null;
  vigente?: boolean;
  id?: number;
}

@Injectable({
  providedIn: 'root',
})
export class AsistenciasService {
  private apiUrl = `${API_BASE_URL}/asistencias`;

  constructor(private http: HttpClient) {}

  obtenerAsistencias(): Observable<{ success: boolean; accesos: AsistenciaItem[] }> {
    return this.http.get<{ success: boolean; accesos: AsistenciaItem[] }>(this.apiUrl);
  }

  escanearCodigo(payload: { codigo?: string; id_cliente?: number }): Observable<AccesoResponse> {
    return this.http.post<AccesoResponse>(`${this.apiUrl}/escanear`, payload);
  }

  registrarEntrada(payload: { codigo?: string; id_cliente?: number }): Observable<AccesoResponse> {
    return this.http.post<AccesoResponse>(`${this.apiUrl}/entrada`, payload);
  }

  registrarSalida(payload: { codigo?: string; id_cliente?: number }): Observable<AccesoResponse> {
    return this.http.post<AccesoResponse>(`${this.apiUrl}/salida`, payload);
  }

  eliminarAsistencia(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.apiUrl}/${id}`);
  }
}
