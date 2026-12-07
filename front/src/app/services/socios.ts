import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export type MetodoPago = 'Efectivo' | 'Tarjeta de Crédito' | 'Tarjeta de Débito' | 'Transferencia';

export interface Socio {
  id?: number;
  id_usuario?: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  estatus?: number;
  fecha_registro?: string;
  fecha_nacimiento: string;
  genero: string;
  telefono_emergencia: string;
  contacto_emergencia: string;
  password?: string;
  id_membresia?: number;
  metodo_pago?: MetodoPago;
  fecha_inicio?: string;
  vigente?: boolean;
  fecha_fin?: string | null;
  nombre_membresia?: string | null;
  id_inscripcion?: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class SociosService {
  private apiUrl = `${API_BASE_URL}/socios`;

  constructor(private http: HttpClient) {}

  obtenerSocios(): Observable<{ success: boolean; socios: Socio[] }> {
    return this.http.get<{ success: boolean; socios: Socio[] }>(this.apiUrl);
  }

  buscarSocios(q: string): Observable<{ success: boolean; socios: Socio[] }> {
    const params = new HttpParams().set('q', q);
    return this.http.get<{ success: boolean; socios: Socio[] }>(`${this.apiUrl}/buscar`, { params });
  }

  crearSocio(socio: Socio): Observable<any> {
    return this.http.post(this.apiUrl, socio);
  }

  actualizarSocio(id: number, socio: Socio): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, socio);
  }

  eliminarSocio(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
