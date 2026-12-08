import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { Entrenador, EntrenadoresService } from '../../../services/entrenadores';
import { destruirDataTable, inicializarDataTable } from '../../../utils/datatable.util';
import { exportarExcel, exportarPdf } from '../../../utils/export.util';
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
  selector: 'app-entrenadores-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './entrenadores-section.html',
})
export class EntrenadoresSection implements OnInit, OnDestroy {
  private readonly tableSelector = '#tablaEntrenadores';

  entrenadores: Entrenador[] = [];
  cargando = false;
  mostrarForm = false;
  editandoId: number | null = null;
  formEntrenador: Entrenador = this.nuevoEntrenadorVacio();

  constructor(
    public auth: Auth,
    private entrenadoresService: EntrenadoresService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.cargarEntrenadores();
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
    this.formEntrenador[campo] = limpio;
  }

  onSoloNumeros(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = limpiarSoloNumeros(input.value, 10);
    input.value = limpio;
    this.formEntrenador.telefono = limpio;
  }

  nuevoEntrenadorVacio(): Entrenador {
    return {
      nombre: '',
      apellido: '',
      correo: '',
      telefono: '',
      password: '',
      especialidad: '',
      horario_laboral: '',
      estatus: 1,
    };
  }

  cargarEntrenadores(): void {
    this.cargando = true;
    this.entrenadoresService.obtenerEntrenadores().subscribe({
      next: (res) => {
        destruirDataTable(this.tableSelector);
        this.cargando = false;
        this.entrenadores = [...(res.entrenadores || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        this.cargando = false;
        this.refrescarVista();
        notificarError('Error al cargar entrenadores', extraerMensajeError(err));
      },
    });
  }

  abrirNuevo(): void {
    this.editandoId = null;
    this.formEntrenador = this.nuevoEntrenadorVacio();
    this.mostrarForm = true;
    this.refrescarVista();
  }

  editar(e: Entrenador): void {
    this.editandoId = e.id ?? null;
    this.formEntrenador = {
      ...e,
      nombre: limpiarSoloLetras(e.nombre),
      apellido: limpiarSoloLetras(e.apellido),
      telefono: limpiarSoloNumeros(e.telefono || '', 10),
      password: '',
    };
    this.mostrarForm = true;
    this.refrescarVista();
  }

  guardar(): void {
    const nombreLimpio = limpiarSoloLetras(this.formEntrenador.nombre).trim();
    const apellidoLimpio = limpiarSoloLetras(this.formEntrenador.apellido).trim();
    const telefonoLimpio = limpiarSoloNumeros(this.formEntrenador.telefono || '', 10);
    const password = (this.formEntrenador.password ?? '').trim();

    if (!validarNombreTexto(nombreLimpio) || !validarNombreTexto(apellidoLimpio)) {
      notificarAdvertencia(
        'Nombre o apellido inválido',
        'El nombre y el apellido solo deben contener letras y espacios.'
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

    if (password.length > 0 && !validarContrasenaFuerte(password)) {
      notificarAdvertencia(
        'Contraseña débil',
        'La contraseña debe tener mínimo 8 caracteres e incluir al menos una mayúscula, una minúscula, un número y un carácter especial (ej. Coach2026#).'
      );
      return;
    }

    const payload: Entrenador = {
      ...this.formEntrenador,
      nombre: nombreLimpio,
      apellido: apellidoLimpio,
      telefono: telefonoLimpio,
    };

    if (!password) {
      delete payload.password;
    } else {
      payload.password = password;
    }

    const eraEdicion = Boolean(this.editandoId);
    const peticion = this.editandoId
      ? this.entrenadoresService.actualizarEntrenador(this.editandoId, payload)
      : this.entrenadoresService.crearEntrenador(payload);

    peticion.subscribe({
      next: (res) => {
        this.mostrarForm = false;
        this.editandoId = null;
        this.cargarEntrenadores();
        this.refrescarVista();
        notificarExito(
          eraEdicion ? 'Entrenador actualizado' : 'Entrenador registrado',
          res.message
        );
      },
      error: (err) => {
        notificarError('No se pudo guardar', extraerMensajeError(err));
      },
    });
  }

  async eliminar(e: Entrenador): Promise<void> {
    if (!e.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar entrenador?',
      `Se eliminará a ${e.nombre} ${e.apellido}.`
    );
    if (!ok) return;

    this.entrenadoresService.eliminarEntrenador(e.id).subscribe({
      next: (res) => {
        this.entrenadores = this.entrenadores.filter((item) => item.id !== e.id);
        this.cargarEntrenadores();
        this.refrescarVista();
        notificarExito('Entrenador eliminado', res.message);
      },
      error: (err) => {
        notificarError('No se pudo eliminar', extraerMensajeError(err));
      },
    });
  }

  exportarExcel(): void {
    const encabezados = ['ID', 'Nombre', 'Apellido', 'Correo', 'Teléfono', 'Especialidad', 'Horario', 'Estatus'];
    const filas = this.entrenadores.map((e) => [
      e.id,
      e.nombre,
      e.apellido,
      e.correo,
      e.telefono || '—',
      e.especialidad || '—',
      e.horario_laboral || '—',
      Number(e.estatus) === 1 ? 'Activo' : 'Inactivo',
    ]);
    exportarExcel('entrenadores_quinta_fitness', 'Entrenadores', encabezados, filas);
  }

  exportarPdf(): void {
    const encabezados = ['ID', 'Entrenador', 'Correo', 'Especialidad', 'Horario', 'Estatus'];
    const filas = this.entrenadores.map((e) => [
      e.id,
      `${e.nombre} ${e.apellido}`,
      e.correo,
      e.especialidad || '—',
      e.horario_laboral || '—',
      Number(e.estatus) === 1 ? 'Activo' : 'Inactivo',
    ]);
    exportarPdf('entrenadores_quinta_fitness', 'Equipo de Entrenadores', encabezados, filas);
  }
}