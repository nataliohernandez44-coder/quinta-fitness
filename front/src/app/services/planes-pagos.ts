import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';
import { MetodoPago } from './socios';

export interface Membresia {
  id?: number;
  nombre_membresia: string;
  duracion_dias: number;
  costo: number;
  descripcion?: string;
}

export interface PagoRegistro {
  id_cliente: number;
  id_membresia: number;
  monto: number;
  metodo_pago: MetodoPago;
  fecha_inicio?: string;
}

export interface PagoItem {
  id: number;
  id_inscripcion: number;
  fecha_pago: string;
  monto: number;
  metodo_pago: string;
  id_cliente: number;
  id_membresia: number;
  fecha_inicio: string;
  fecha_fin: string;
  nombre: string;
  apellido: string;
  nombre_membresia: string;
}

export interface InscripcionItem {
  id?: number;
  id_cliente: number;
  id_membresia: number;
  fecha_inicio: string;
  fecha_fin: string;
  monto_pagado: number;
  nombre?: string;
  apellido?: string;
  nombre_membresia?: string;
  vigente?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class PlanesPagosService {
  private baseUrl = API_BASE_URL;

  constructor(private http: HttpClient) {}

  obtenerMembresias(): Observable<{ success: boolean; membresias: Membresia[] }> {
    return this.http.get<{ success: boolean; membresias: Membresia[] }>(`${this.baseUrl}/membresias`);
  }

  crearMembresia(membresia: Membresia): Observable<any> {
    return this.http.post(`${this.baseUrl}/membresias`, membresia);
  }

  actualizarMembresia(id: number, membresia: Membresia): Observable<any> {
    return this.http.put(`${this.baseUrl}/membresias/${id}`, membresia);
  }

  eliminarMembresia(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/membresias/${id}`);
  }

  obtenerPagos(): Observable<{ success: boolean; pagos: PagoItem[] }> {
    return this.http.get<{ success: boolean; pagos: PagoItem[] }>(`${this.baseUrl}/pagos`);
  }

  registrarPago(pago: PagoRegistro): Observable<any> {
    return this.http.post(`${this.baseUrl}/pagos`, pago);
  }

  actualizarPago(id: number, data: { monto: number; metodo_pago: string }): Observable<any> {
    return this.http.put(`${this.baseUrl}/pagos/${id}`, data);
  }

  eliminarPago(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/pagos/${id}`);
  }

  obtenerInscripciones(): Observable<{ success: boolean; inscripciones: InscripcionItem[] }> {
    return this.http.get<{ success: boolean; inscripciones: InscripcionItem[] }>(
      `${this.baseUrl}/inscripciones`
    );
  }

  crearInscripcion(data: InscripcionItem): Observable<any> {
    return this.http.post(`${this.baseUrl}/inscripciones`, data);
  }

  actualizarInscripcion(id: number, data: InscripcionItem): Observable<any> {
    return this.http.put(`${this.baseUrl}/inscripciones/${id}`, data);
  }

  eliminarInscripcion(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/inscripciones/${id}`);
  }
}
