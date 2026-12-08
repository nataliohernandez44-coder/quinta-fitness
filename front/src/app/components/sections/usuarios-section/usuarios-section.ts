import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { CatalogosService, RolItem } from '../../../services/catalogos';
import { UsuarioItem, UsuariosService } from '../../../services/usuarios';
import { destruirDataTable, inicializarDataTable } from '../../../utils/datatable.util';
import {
  limpiarSoloLetras,
  limpiarSoloNumeros,
  validarContrasenaFuerte,
  validarNombreTexto,
  validarTelefono,
} from '../../../utils/validation.util';
import {
  confirmarEliminacion,
  extraerMensajeError,
  notificarAdvertencia,
  notificarError,
  notificarExito,
} from '../../../utils/alert.util';

@Component({
  selector: 'app-usuarios-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios-section.html',
})
export class UsuariosSection implements OnInit, OnDestroy {
  private readonly tableSelector = '#tablaUsuarios';

  usuarios: UsuarioItem[] = [];
  roles: RolItem[] = [];
  cargando = false;
  mostrarForm = false;
  editandoId: number | null = null;
  formUsuario: UsuarioItem = this.nuevoUsuarioVacio();

  constructor(
    public auth: Auth,
    private usuariosService: UsuariosService,
    private catalogosService: CatalogosService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.cargarRoles();
    this.cargarUsuarios();
  }

  ngOnDestroy(): void {
    destruirDataTable(this.tableSelector);
  }

  private refrescarVista(): void {
    this.zone.run(() => {
      this.cdr.detectChanges();
    });
  }

  onSoloLetras(campo: 'nombre' | 'apellido', event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = limpiarSoloLetras(input.value);
    input.value = limpio;
    this.formUsuario[campo] = limpio;
  }

  onSoloNumeros(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = limpiarSoloNumeros(input.value, 10);
    input.value = limpio;
    this.formUsuario.telefono = limpio;
  }

  nuevoUsuarioVacio(): UsuarioItem {
    return {
      nombre: '',
      apellido: '',
      correo: '',
      telefono: '',
      id_rol: this.roles[0]?.id ?? 1,
      estatus: 1,
      password: '',
    };
  }

  cargarRoles(): void {
    this.catalogosService.obtenerRoles().subscribe({
      next: (res) => {
        this.roles = [...(res.roles || [])];
        if (!this.editandoId && this.roles[0]?.id) {
          this.formUsuario.id_rol = this.roles[0].id;
        }
        this.refrescarVista();
      },
    });
  }

  cargarUsuarios(): void {
    this.cargando = true;
    this.usuariosService.obtenerUsuarios().subscribe({
      next: (res) => {
        destruirDataTable(this.tableSelector);
        this.cargando = false;
        this.usuarios = [...(res.usuarios || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        this.cargando = false;
        this.refrescarVista();
        notificarError('Error al cargar usuarios', extraerMensajeError(err));
      },
    });
  }

  abrirNuevo(): void {
    this.editandoId = null;
    this.formUsuario = this.nuevoUsuarioVacio();
    this.mostrarForm = true;
    this.refrescarVista();
  }

  editarUsuario(u: UsuarioItem): void {
    this.editandoId = u.id ?? null;
    this.formUsuario = {
      nombre: limpiarSoloLetras(u.nombre),
      apellido: limpiarSoloLetras(u.apellido),
      correo: u.correo,
      telefono: limpiarSoloNumeros(u.telefono || '', 10),
      id_rol: u.id_rol,
      estatus: u.estatus ?? 1,
      password: '',
    };
    this.mostrarForm = true;
    this.refrescarVista();
  }

  cancelarForm(): void {
    this.mostrarForm = false;
    this.editandoId = null;
    this.refrescarVista();
  }

  guardarUsuario(): void {
    const nombreLimpio = limpiarSoloLetras(this.formUsuario.nombre).trim();
    const apellidoLimpio = limpiarSoloLetras(this.formUsuario.apellido).trim();
    const telefonoLimpio = limpiarSoloNumeros(this.formUsuario.telefono || '', 10);
    const password = (this.formUsuario.password ?? '').trim();

    if (!validarNombreTexto(nombreLimpio) || !validarNombreTexto(apellidoLimpio)) {
      notificarAdvertencia(
        'Nombre o apellido inválido',
        'El nombre y el apellido solo deben contener letras y espacios (sin números ni símbolos).'
      );
      return;
    }

    if (!validarTelefono(telefonoLimpio, false)) {
      notificarAdvertencia(
        'Teléfono inválido',
        'El teléfono debe contener únicamente números (10 dígitos).'
      );
      return;
    }

    if ((!this.editandoId || password.length > 0) && !validarContrasenaFuerte(password)) {
      notificarAdvertencia(
        'Contraseña débil',
        'La contraseña debe tener mínimo 8 caracteres e incluir al menos una mayúscula, una minúscula, un número y un carácter especial (ej. Quinta2026#).'
      );
      return;
    }

    const payload: UsuarioItem = {
      ...this.formUsuario,
      nombre: nombreLimpio,
      apellido: apellidoLimpio,
      telefono: telefonoLimpio,
      id_rol: Number(this.formUsuario.id_rol),
      estatus: Number(this.formUsuario.estatus ?? 1),
    };

    if (!password) {
      delete payload.password;
    } else {
      payload.password = password;
    }

    const eraEdicion = Boolean(this.editandoId);
    const req = this.editandoId
      ? this.usuariosService.actualizarUsuario(this.editandoId, payload)
      : this.usuariosService.crearUsuario(payload);

    req.subscribe({
      next: (res) => {
        this.mostrarForm = false;
        this.editandoId = null;
        this.cargarUsuarios();
        this.refrescarVista();
        notificarExito(
          eraEdicion ? 'Usuario actualizado' : 'Usuario registrado',
          res.message || 'Operación exitosa'
        );
      },
      error: (err) => {
        notificarError('No se pudo guardar el usuario', extraerMensajeError(err));
      },
    });
  }

  async eliminarUsuario(u: UsuarioItem): Promise<void> {
    if (!u.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar usuario?',
      `Se eliminará la cuenta de ${u.nombre} ${u.apellido} (${u.correo}).`
    );
    if (!ok) return;

    this.usuariosService.eliminarUsuario(u.id).subscribe({
      next: (res) => {
        this.usuarios = this.usuarios.filter((item) => item.id !== u.id);
        this.cargarUsuarios();
        this.refrescarVista();
        notificarExito('Usuario eliminado', res.message || 'Eliminado correctamente');
      },
      error: (err) => {
        notificarError('Error al eliminar', extraerMensajeError(err));
      },
    });
  }
}