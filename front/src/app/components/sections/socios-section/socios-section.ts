import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { MetodoPago, Socio, SociosService } from '../../../services/socios';
import { Membresia, PlanesPagosService } from '../../../services/planes-pagos';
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
  selector: 'app-socios-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './socios-section.html',
})
export class SociosSection implements OnInit, OnDestroy {
  private readonly tableSelector = '#tablaSocios';

  socios: Socio[] = [];
  membresias: Membresia[] = [];
  cargando = false;
  mostrarForm = false;
  editandoId: number | null = null;
  formSocio: Socio = this.nuevoSocioVacio();

  readonly metodosPago: MetodoPago[] = [
    'Efectivo',
    'Tarjeta de Crédito',
    'Tarjeta de Débito',
    'Transferencia',
  ];

  constructor(
    public auth: Auth,
    private sociosService: SociosService,
    private planesPagosService: PlanesPagosService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.cargarMembresias();
    this.cargarSocios();
  }

  ngOnDestroy(): void {
    destruirDataTable(this.tableSelector);
  }

  private refrescarVista(): void {
    this.zone.run(() => {
      this.cdr.detectChanges();
    });
  }

  onSoloLetras(campo: 'nombre' | 'apellido' | 'contacto_emergencia', event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = limpiarSoloLetras(input.value);
    input.value = limpio;
    this.formSocio[campo] = limpio;
  }

  onSoloNumeros(campo: 'telefono' | 'telefono_emergencia', event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = limpiarSoloNumeros(input.value, 10);
    input.value = limpio;
    this.formSocio[campo] = limpio;
  }

  nuevoSocioVacio(): Socio {
    return {
      nombre: '',
      apellido: '',
      correo: '',
      telefono: '',
      fecha_nacimiento: '',
      genero: 'Masculino',
      telefono_emergencia: '',
      contacto_emergencia: '',
      password: '',
      estatus: 1,
      id_membresia: this.membresias[0]?.id ?? undefined,
      metodo_pago: 'Efectivo',
      fecha_inicio: new Date().toISOString().split('T')[0],
    };
  }

  get membresiaSeleccionada(): Membresia | undefined {
    return this.membresias.find((m) => m.id === Number(this.formSocio.id_membresia));
  }

  cargarMembresias(): void {
    this.planesPagosService.obtenerMembresias().subscribe({
      next: (res) => {
        this.membresias = [...(res.membresias || [])];
        if (!this.formSocio.id_membresia && this.membresias[0]?.id) {
          this.formSocio.id_membresia = this.membresias[0].id;
        }
        this.refrescarVista();
      },
    });
  }

  cargarSocios(): void {
    this.cargando = true;
    this.sociosService.obtenerSocios().subscribe({
      next: (res) => {
        destruirDataTable(this.tableSelector);
        this.cargando = false;
        this.socios = [...(res.socios || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        this.cargando = false;
        this.refrescarVista();
        notificarError('Error al cargar socios', extraerMensajeError(err));
      },
    });
  }

  abrirNuevo(): void {
    this.editandoId = null;
    this.formSocio = this.nuevoSocioVacio();
    this.mostrarForm = true;
    this.refrescarVista();
  }

  editarSocio(socio: Socio): void {
    this.editandoId = socio.id ?? null;
    this.formSocio = {
      ...socio,
      nombre: limpiarSoloLetras(socio.nombre),
      apellido: limpiarSoloLetras(socio.apellido),
      telefono: limpiarSoloNumeros(socio.telefono || '', 10),
      contacto_emergencia: limpiarSoloLetras(socio.contacto_emergencia || ''),
      telefono_emergencia: limpiarSoloNumeros(socio.telefono_emergencia || '', 10),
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

  guardarSocio(): void {
    const nombreLimpio = limpiarSoloLetras(this.formSocio.nombre).trim();
    const apellidoLimpio = limpiarSoloLetras(this.formSocio.apellido).trim();
    const telefonoLimpio = limpiarSoloNumeros(this.formSocio.telefono || '', 10);
    const contactoEmergenciaLimpio = limpiarSoloLetras(this.formSocio.contacto_emergencia || '').trim();
    const telefonoEmergenciaLimpio = limpiarSoloNumeros(this.formSocio.telefono_emergencia || '', 10);
    const password = (this.formSocio.password ?? '').trim();

    if (!validarNombreTexto(nombreLimpio) || !validarNombreTexto(apellidoLimpio)) {
      notificarAdvertencia(
        'Nombre o apellido inválido',
        'El nombre y el apellido solo deben contener letras y espacios.'
      );
      return;
    }

    if (!validarTelefono(telefonoLimpio, false) || !validarTelefono(telefonoEmergenciaLimpio, false)) {
      notificarAdvertencia(
        'Teléfono inválido',
        'Los teléfonos deben contener únicamente números (10 dígitos).'
      );
      return;
    }

    if (contactoEmergenciaLimpio && !validarNombreTexto(contactoEmergenciaLimpio)) {
      notificarAdvertencia(
        'Contacto de emergencia inválido',
        'El contacto de emergencia solo debe contener letras y espacios.'
      );
      return;
    }

    if ((!this.editandoId || password.length > 0) && !validarContrasenaFuerte(password)) {
      notificarAdvertencia(
        'Contraseña débil',
        'La contraseña debe tener mínimo 8 caracteres e incluir al menos una mayúscula, una minúscula, un número y un carácter especial (ej. Socio2026#).'
      );
      return;
    }

    if (!this.editandoId) {
      if (!this.formSocio.id_membresia || !this.formSocio.metodo_pago) {
        notificarAdvertencia(
          'Datos de inscripción requeridos',
          'Selecciona una membresía y un método de pago para registrar al socio.'
        );
        return;
      }
    }

    const payload: Socio = {
      ...this.formSocio,
      nombre: nombreLimpio,
      apellido: apellidoLimpio,
      telefono: telefonoLimpio,
      contacto_emergencia: contactoEmergenciaLimpio,
      telefono_emergencia: telefonoEmergenciaLimpio,
      id_membresia: this.formSocio.id_membresia ? Number(this.formSocio.id_membresia) : undefined,
    };

    if (!password) {
      delete payload.password;
    } else {
      payload.password = password;
    }

    const eraEdicion = Boolean(this.editandoId);
    const peticion = this.editandoId
      ? this.sociosService.actualizarSocio(this.editandoId, payload)
      : this.sociosService.crearSocio(payload);

    peticion.subscribe({
      next: (res) => {
        this.mostrarForm = false;
        this.editandoId = null;
        this.cargarSocios();
        this.refrescarVista();
        notificarExito(
          eraEdicion ? 'Socio actualizado' : 'Socio registrado',
          res.message || 'Operación completada correctamente'
        );
      },
      error: (err) => {
        notificarError('No se pudo guardar el socio', extraerMensajeError(err));
      },
    });
  }

  async eliminarSocio(socio: Socio): Promise<void> {
    if (!socio.id) return;
    const confirmado = await confirmarEliminacion(
      '¿Eliminar socio?',
      `Se eliminará a ${socio.nombre} ${socio.apellido} y su cuenta de usuario.`
    );
    if (!confirmado) return;

    this.sociosService.eliminarSocio(socio.id).subscribe({
      next: (res) => {
        this.cargarSocios();
        this.refrescarVista();
        notificarExito('Socio eliminado', res.message || 'Socio eliminado correctamente');
      },
      error: (err) => {
        notificarError('No se pudo eliminar', extraerMensajeError(err));
      },
    });
  }

  exportarExcel(): void {
    const encabezados = [
      'Código',
      'Nombre',
      'Apellido',
      'Correo',
      'Teléfono',
      'Membresía',
      'Vigencia',
      'Vencimiento',
      'Estatus',
    ];
    const filas = this.socios.map((s) => [
      s.id,
      s.nombre,
      s.apellido,
      s.correo,
      s.telefono || '—',
      s.nombre_membresia || 'Sin plan',
      s.vigente ? 'Vigente' : 'Vencida',
      s.fecha_fin || '—',
      Number(s.estatus) === 1 ? 'Activo' : 'Inactivo',
    ]);
    exportarExcel('socios_quinta_fitness', 'Socios', encabezados, filas);
  }

  exportarPdf(): void {
    const encabezados = ['Código', 'Socio', 'Correo', 'Membresía', 'Vigencia', 'Vencimiento', 'Estatus'];
    const filas = this.socios.map((s) => [
      s.id,
      `${s.nombre} ${s.apellido}`,
      s.correo,
      s.nombre_membresia || 'Sin plan',
      s.vigente ? 'Vigente' : 'Vencida',
      s.fecha_fin || '—',
      Number(s.estatus) === 1 ? 'Activo' : 'Inactivo',
    ]);
    exportarPdf('socios_quinta_fitness', 'Listado de Socios', encabezados, filas);
  }
}