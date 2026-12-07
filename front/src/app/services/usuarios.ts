import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface UsuarioItem {
  id?: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono?: string;
  id_rol: number;
  nombre_rol?: string;
  estatus?: number;
  password?: string;
  fecha_registro?: string;
}

@Injectable({
  providedIn: 'root',
})
export class UsuariosService {
  private apiUrl = `${API_BASE_URL}/usuarios`;

  constructor(private http: HttpClient) {}

  obtenerUsuarios(): Observable<{ success: boolean; usuarios: UsuarioItem[] }> {
    return this.http.get<{ success: boolean; usuarios: UsuarioItem[] }>(this.apiUrl);
  }

  crearUsuario(usuario: UsuarioItem): Observable<any> {
    return this.http.post(this.apiUrl, usuario);
  }

  actualizarUsuario(id: number, usuario: UsuarioItem): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, usuario);
  }

  eliminarUsuario(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
