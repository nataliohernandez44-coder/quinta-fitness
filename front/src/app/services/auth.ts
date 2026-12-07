import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api.config';

export interface UsuarioSesion {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  id_rol: number;
}

export interface LoginResponse {
  success: boolean;
  rol?: string;
  error?: string;
  usuario?: UsuarioSesion;
}

export type SeccionDashboard =
  | 'inicio'
  | 'socios'
  | 'planes-pagos'
  | 'asistencias'
  | 'clases'
  | 'entrenadores'
  | 'rutinas'
  | 'usuarios'
  | 'catalogos';

const PERMISOS_POR_ROL: Record<string, SeccionDashboard[]> = {
  administrador: [
    'inicio',
    'socios',
    'planes-pagos',
    'asistencias',
    'clases',
    'entrenadores',
    'rutinas',
    'usuarios',
    'catalogos',
  ],
  admin: [
    'inicio',
    'socios',
    'planes-pagos',
    'asistencias',
    'clases',
    'entrenadores',
    'rutinas',
    'usuarios',
    'catalogos',
  ],
  recepcionista: ['inicio', 'socios', 'planes-pagos', 'asistencias', 'clases'],
  recepcion: ['inicio', 'socios', 'planes-pagos', 'asistencias', 'clases'],
  entrenador: ['inicio', 'clases', 'rutinas', 'catalogos'],
  socio: ['inicio', 'clases', 'rutinas'],
};

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private apiUrl = `${API_BASE_URL}/auth/login`;
  private storageKey = 'usuario_quinta_fitness';

  constructor(private http: HttpClient) {}

  login(correo: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(this.apiUrl, { correo, password });
  }

  guardarSesion(res: LoginResponse): void {
    if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
      localStorage.setItem(this.storageKey, JSON.stringify(res));
    }
  }

  obtenerSesion(): LoginResponse | null {
    if (typeof localStorage === 'undefined' || typeof localStorage.getItem !== 'function') {
      return null;
    }
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as LoginResponse;
    } catch {
      return null;
    }
  }

  estaAutenticado(): boolean {
    const sesion = this.obtenerSesion();
    return Boolean(sesion?.success && sesion?.usuario);
  }

  obtenerRol(): string {
    return (this.obtenerSesion()?.rol || '').trim();
  }

  obtenerRolNormalizado(): string {
    return this.obtenerRol().toLowerCase();
  }

  esAdmin(): boolean {
    const rol = this.obtenerRolNormalizado();
    return rol === 'administrador' || rol === 'admin';
  }

  puedeEditarGestion(): boolean {
    const rol = this.obtenerRolNormalizado();
    return rol !== 'socio';
  }

  puedeEliminar(): boolean {
    const rol = this.obtenerRolNormalizado();
    return rol === 'administrador' || rol === 'admin' || rol === 'recepcionista' || rol === 'recepcion';
  }

  puedeAccederSeccion(seccion: SeccionDashboard): boolean {
    const rol = this.obtenerRolNormalizado();
    if (!rol) return true;
    const permitidas = PERMISOS_POR_ROL[rol];
    if (!permitidas) return true;
    return permitidas.includes(seccion);
  }

  cerrarSesion(): void {
    if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
      localStorage.removeItem(this.storageKey);
    }
  }
}
