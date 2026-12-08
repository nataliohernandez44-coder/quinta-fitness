import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import {
  InscripcionItem,
  Membresia,
  PagoItem,
  PagoRegistro,
  PlanesPagosService,
} from '../../../services/planes-pagos';
import { MetodoPago, Socio, SociosService } from '../../../services/socios';
import { formatearCodigoSocio } from '../../../utils/barcode.util';
import { destruirDataTable, inicializarDataTable } from '../../../utils/datatable.util';
import { exportarExcel, exportarPdf } from '../../../utils/export.util';
import {
  confirmarEliminacion,
  extraerMensajeError,
  notificarAdvertencia,
  notificarError,
  notificarExito,
} from '../../../utils/alert.util';

@Component({
  selector: 'app-planes-pagos-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planes-pagos-section.html',
})
export class PlanesPagosSection implements OnInit, OnDestroy {
  private readonly tablePagosSelector = '#tablaPagos';
  private readonly tableInscripcionesSelector = '#tablaInscripciones';

  membresias: Membresia[] = [];
  pagos: PagoItem[] = [];
  inscripciones: InscripcionItem[] = [];
  socios: Socio[] = [];

  busquedaSocioPago = '';
  sociosCoincidentesPago: Socio[] = [];

  busquedaSocioInscripcion = '';
  sociosCoincidentesInscripcion: Socio[] = [];

  mostrarFormPlan = false;
  editandoPlanId: number | null = null;
  formPlan: Membresia = this.nuevaMembresiaVacia();

  mostrarFormPago = false;
  formPago: PagoRegistro = this.nuevoPagoVacio();

  mostrarFormInscripcion = false;
  editandoInscripcionId: number | null = null;
  formInscripcion: InscripcionItem = this.nuevaInscripcionVacia();

  readonly metodosPago: MetodoPago[] = [
    'Efectivo',
    'Tarjeta de Crédito',
    'Tarjeta de Débito',
    'Transferencia',
  ];

  constructor(
    public auth: Auth,
    private planesPagosService: PlanesPagosService,
    private sociosService: SociosService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  ngOnDestroy(): void {
    destruirDataTable(this.tablePagosSelector);
    destruirDataTable(this.tableInscripcionesSelector);
  }

  private refrescarVista(): void {
    this.zone.run(() => {
      this.cdr.detectChanges();
    });
  }

  private formatearEtiquetaSocio(socio: Socio): string {
    const id = Number(socio.id ?? 0);
    const codigo = id ? formatearCodigoSocio(id) : '';
    return `#${id} — ${socio.nombre} ${socio.apellido}${codigo ? ` (${codigo})` : ''}`;
  }

  private filtrarSocios(termino: string): Socio[] {
    const q = termino.trim().toLowerCase();
    if (!q) return [];

    const qLimpio = q.replace(/^qf-0*/i, '').replace(/^#/, '');

    return this.socios
      .filter((s) => {
        const nombreCompleto = `${s.nombre ?? ''} ${s.apellido ?? ''}`.toLowerCase();
        const correo = (s.correo ?? '').toLowerCase();
        const idStr = String(s.id ?? '');
        const codigoFormateado = s.id ? formatearCodigoSocio(Number(s.id)).toLowerCase() : '';

        return (
          nombreCompleto.includes(q) ||
          correo.includes(q) ||
          idStr === qLimpio ||
          codigoFormateado.includes(q) ||
          (qLimpio.length > 0 && idStr.includes(qLimpio))
        );
      })
      .slice(0, 8);
  }

  private resolverSocioDesdeTexto(texto: string, idActual?: number): number {
    const limpio = texto.trim();
    if (!limpio) {
      return Number(idActual ?? 0);
    }

    const q = limpio.toLowerCase();
    const qLimpio = q.replace(/^qf-0*/i, '').replace(/^#/, '');

    const coincidencia = this.socios.find((s) => {
      const etiqueta = this.formatearEtiquetaSocio(s).toLowerCase();
      const nombreCompleto = `${s.nombre ?? ''} ${s.apellido ?? ''}`.trim().toLowerCase();
      const correo = (s.correo ?? '').trim().toLowerCase();
      const idStr = String(s.id ?? '');
      const codigoFormateado = s.id ? formatearCodigoSocio(Number(s.id)).toLowerCase() : '';

      return (
        etiqueta === q ||
        nombreCompleto === q ||
        correo === q ||
        idStr === qLimpio ||
        codigoFormateado === q
      );
    });

    if (coincidencia?.id) {
      return Number(coincidencia.id);
    }

    return Number(idActual ?? 0);
  }

  buscarSocioPago(): void {
    this.formPago.id_cliente = 0;
    this.sociosCoincidentesPago = this.filtrarSocios(this.busquedaSocioPago);
    this.refrescarVista();
  }

  seleccionarSocioPago(socio: Socio): void {
    this.formPago.id_cliente = Number(socio.id ?? 0);
    this.busquedaSocioPago = this.formatearEtiquetaSocio(socio);
    this.sociosCoincidentesPago = [];
    this.refrescarVista();
  }

  buscarSocioInscripcion(): void {
    this.formInscripcion.id_cliente = 0;
    this.sociosCoincidentesInscripcion = this.filtrarSocios(this.busquedaSocioInscripcion);
    this.refrescarVista();
  }

  seleccionarSocioInscripcion(socio: Socio): void {
    this.formInscripcion.id_cliente = Number(socio.id ?? 0);
    this.busquedaSocioInscripcion = this.formatearEtiquetaSocio(socio);
    this.sociosCoincidentesInscripcion = [];
    this.refrescarVista();
  }

  nuevaMembresiaVacia(): Membresia {
    return {
      nombre_membresia: '',
      duracion_dias: 30,
      costo: 0,
      descripcion: '',
    };
  }

  nuevoPagoVacio(): PagoRegistro {
    const primerPlan = this.membresias[0];
    return {
      id_cliente: 0,
      id_membresia: Number(primerPlan?.id ?? 0),
      monto: Number(primerPlan?.costo ?? 0),
      metodo_pago: 'Efectivo',
      fecha_inicio: new Date().toISOString().split('T')[0],
    };
  }

  nuevaInscripcionVacia(): InscripcionItem {
    const hoy = new Date().toISOString().split('T')[0];
    const primerPlan = this.membresias[0];
    return {
      id_cliente: 0,
      id_membresia: Number(primerPlan?.id ?? 0),
      fecha_inicio: hoy,
      fecha_fin: hoy,
      monto_pagado: Number(primerPlan?.costo ?? 0),
    };
  }

  cargarDatos(): void {
    this.sociosService.obtenerSocios().subscribe({
      next: (res) => {
        this.socios = [...(res.socios || [])];
        this.refrescarVista();
      },
    });

    this.planesPagosService.obtenerMembresias().subscribe({
      next: (res) => {
        this.membresias = [...(res.membresias || [])];
        if (!this.formPago.id_membresia && this.membresias[0]?.id) {
          this.formPago.id_membresia = Number(this.membresias[0].id);
          this.formPago.monto = Number(this.membresias[0].costo ?? 0);
        }
        if (!this.formInscripcion.id_membresia && this.membresias[0]?.id) {
          this.formInscripcion.id_membresia = Number(this.membresias[0].id);
          this.onMembresiaInscripcionCambio();
        }
        this.refrescarVista();
      },
    });

    this.cargarPagos();
    this.cargarInscripciones();
  }

  cargarInscripciones(): void {
    this.planesPagosService.obtenerInscripciones().subscribe({
      next: (res) => {
        destruirDataTable(this.tableInscripcionesSelector);
        this.inscripciones = [...(res.inscripciones || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableInscripcionesSelector, [[0, 'desc']]), 0);
      },
    });
  }

  cargarPagos(): void {
    this.planesPagosService.obtenerPagos().subscribe({
      next: (res) => {
        destruirDataTable(this.tablePagosSelector);
        this.pagos = [...(res.pagos || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tablePagosSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        notificarError('Error al cargar pagos', extraerMensajeError(err));
      },
    });
  }

  abrirNuevoPlan(): void {
    this.editandoPlanId = null;
    this.formPlan = this.nuevaMembresiaVacia();
    this.mostrarFormPlan = true;
    this.refrescarVista();
  }

  editarPlan(plan: Membresia): void {
    this.editandoPlanId = plan.id ?? null;
    this.formPlan = { ...plan };
    this.mostrarFormPlan = true;
    this.refrescarVista();
  }

  cancelarPlan(): void {
    this.mostrarFormPlan = false;
    this.editandoPlanId = null;
    this.refrescarVista();
  }

  guardarPlan(): void {
    const eraEdicion = Boolean(this.editandoPlanId);
    const peticion = this.editandoPlanId
      ? this.planesPagosService.actualizarMembresia(this.editandoPlanId, this.formPlan)
      : this.planesPagosService.crearMembresia(this.formPlan);

    peticion.subscribe({
      next: (res) => {
        this.mostrarFormPlan = false;
        this.editandoPlanId = null;
        this.cargarDatos();
        notificarExito(
          eraEdicion ? 'Plan actualizado' : 'Plan guardado',
          res.message || 'Membresía guardada'
        );
      },
      error: (err) => {
        notificarError('No se pudo guardar el plan', extraerMensajeError(err));
      },
    });
  }

  async eliminarPlan(plan: Membresia): Promise<void> {
    if (!plan.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar membresía?',
      `Se eliminará el plan "${plan.nombre_membresia}".`
    );
    if (!ok) return;

    this.planesPagosService.eliminarMembresia(plan.id).subscribe({
      next: (res) => {
        this.cargarDatos();
        notificarExito('Plan eliminado', res.message || 'Membresía eliminada');
      },
      error: (err) => {
        notificarError('Error al eliminar', extraerMensajeError(err));
      },
    });
  }

  abrirNuevoPago(): void {
    this.formPago = this.nuevoPagoVacio();
    this.busquedaSocioPago = '';
    this.sociosCoincidentesPago = [];
    this.mostrarFormPago = true;
    this.refrescarVista();
  }

  onMembresiaSeleccionada(): void {
    const plan = this.membresias.find((m) => Number(m.id) === Number(this.formPago.id_membresia));
    if (plan) {
      this.formPago.monto = Number(plan.costo);
      this.refrescarVista();
    }
  }

  guardarPago(): void {
    const idSocio = this.resolverSocioDesdeTexto(this.busquedaSocioPago, this.formPago.id_cliente);
    if (!idSocio) {
      notificarAdvertencia(
        'Socio requerido',
        'Busca y selecciona un socio por nombre, número/ID, código o correo.'
      );
      return;
    }

    const payload: PagoRegistro = {
      ...this.formPago,
      id_cliente: idSocio,
      id_membresia: Number(this.formPago.id_membresia),
      monto: Number(this.formPago.monto),
    };

    this.planesPagosService.registrarPago(payload).subscribe({
      next: (res) => {
        this.mostrarFormPago = false;
        this.busquedaSocioPago = '';
        this.sociosCoincidentesPago = [];
        this.formPago = this.nuevoPagoVacio();
        this.cargarPagos();
        this.cargarInscripciones();
        this.refrescarVista();
        notificarExito('Pago registrado', res.message || 'Pago registrado correctamente');
      },
      error: (err) => {
        notificarError('No se pudo registrar el pago', extraerMensajeError(err));
      },
    });
  }

  async eliminarPago(pago: PagoItem): Promise<void> {
    const ok = await confirmarEliminacion(
      '¿Eliminar pago?',
      `Se eliminará el pago #${pago.id} de ${pago.nombre} ${pago.apellido}.`
    );
    if (!ok) return;

    this.planesPagosService.eliminarPago(pago.id).subscribe({
      next: (res) => {
        this.cargarPagos();
        this.cargarInscripciones();
        notificarExito('Pago eliminado', res.message || 'Pago eliminado');
      },
      error: (err) => {
        notificarError('Error al eliminar', extraerMensajeError(err));
      },
    });
  }

  abrirNuevaInscripcion(): void {
    this.editandoInscripcionId = null;
    this.formInscripcion = this.nuevaInscripcionVacia();
    this.busquedaSocioInscripcion = '';
    this.sociosCoincidentesInscripcion = [];
    this.onMembresiaInscripcionCambio();
    this.mostrarFormInscripcion = true;
    this.refrescarVista();
  }

  editarInscripcion(ins: InscripcionItem): void {
    this.editandoInscripcionId = ins.id ?? null;
    this.formInscripcion = {
      id_cliente: ins.id_cliente,
      id_membresia: ins.id_membresia,
      fecha_inicio: ins.fecha_inicio,
      fecha_fin: ins.fecha_fin,
      monto_pagado: Number(ins.monto_pagado),
    };
    const socio = this.socios.find((s) => Number(s.id) === Number(ins.id_cliente));
    this.busquedaSocioInscripcion = socio
      ? this.formatearEtiquetaSocio(socio)
      : `${ins.nombre ?? ''} ${ins.apellido ?? ''} (#${ins.id_cliente})`.trim();
    this.sociosCoincidentesInscripcion = [];
    this.mostrarFormInscripcion = true;
    this.refrescarVista();
  }

  onMembresiaInscripcionCambio(): void {
    const plan = this.membresias.find((m) => Number(m.id) === Number(this.formInscripcion.id_membresia));
    if (plan && this.formInscripcion.fecha_inicio) {
      this.formInscripcion.monto_pagado = Number(plan.costo);
      const inicio = new Date(`${this.formInscripcion.fecha_inicio}T00:00:00`);
      inicio.setDate(inicio.getDate() + Number(plan.duracion_dias));
      this.formInscripcion.fecha_fin = inicio.toISOString().split('T')[0];
      this.refrescarVista();
    }
  }

  guardarInscripcion(): void {
    const idSocio = this.resolverSocioDesdeTexto(
      this.busquedaSocioInscripcion,
      this.formInscripcion.id_cliente
    );
    if (!idSocio) {
      notificarAdvertencia(
        'Socio requerido',
        'Busca y selecciona un socio por nombre, número/ID, código o correo.'
      );
      return;
    }

    const payload: InscripcionItem = {
      ...this.formInscripcion,
      id_cliente: idSocio,
      id_membresia: Number(this.formInscripcion.id_membresia),
      monto_pagado: Number(this.formInscripcion.monto_pagado),
    };

    const eraEdicion = Boolean(this.editandoInscripcionId);
    const req = this.editandoInscripcionId
      ? this.planesPagosService.actualizarInscripcion(this.editandoInscripcionId, payload)
      : this.planesPagosService.crearInscripcion(payload);

    req.subscribe({
      next: (res) => {
        this.mostrarFormInscripcion = false;
        this.editandoInscripcionId = null;
        this.busquedaSocioInscripcion = '';
        this.sociosCoincidentesInscripcion = [];
        this.formInscripcion = this.nuevaInscripcionVacia();
        this.cargarInscripciones();
        this.cargarPagos();
        this.refrescarVista();
        notificarExito(
          eraEdicion ? 'Inscripción actualizada' : 'Inscripción registrada',
          res.message || 'Operación exitosa'
        );
      },
      error: (err) => {
        notificarError('Error en inscripción', extraerMensajeError(err));
      },
    });
  }

  async eliminarInscripcion(ins: InscripcionItem): Promise<void> {
    if (!ins.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar inscripción?',
      `Se eliminará la inscripción #${ins.id} de ${ins.nombre} ${ins.apellido}.`
    );
    if (!ok) return;

    this.planesPagosService.eliminarInscripcion(ins.id).subscribe({
      next: (res) => {
        this.cargarInscripciones();
        this.cargarPagos();
        notificarExito('Inscripción eliminada', res.message || 'Eliminada correctamente');
      },
      error: (err) => {
        notificarError('Error al eliminar', extraerMensajeError(err));
      },
    });
  }

  exportarPagosExcel(): void {
    const encabezados = ['ID', 'Socio', 'Membresía', 'Inicio', 'Fin', 'Método', 'Monto', 'Fecha Pago'];
    const filas = this.pagos.map((p) => [
      p.id,
      `${p.nombre} ${p.apellido}`,
      p.nombre_membresia,
      p.fecha_inicio,
      p.fecha_fin,
      p.metodo_pago,
      Number(p.monto),
      p.fecha_pago,
    ]);
    exportarExcel('pagos_quinta_fitness', 'Pagos', encabezados, filas);
  }

  exportarPagosPdf(): void {
    const encabezados = ['ID', 'Socio', 'Membresía', 'Vigencia', 'Método', 'Monto', 'Fecha Pago'];
    const filas = this.pagos.map((p) => [
      p.id,
      `${p.nombre} ${p.apellido}`,
      p.nombre_membresia,
      `${p.fecha_inicio} → ${p.fecha_fin}`,
      p.metodo_pago,
      `$${p.monto}`,
      p.fecha_pago,
    ]);
    exportarPdf('pagos_quinta_fitness', 'Reporte de Pagos e Inscripciones', encabezados, filas);
  }
}