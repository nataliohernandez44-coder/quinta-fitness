import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { Rutina, RutinaDetalle, RutinasService } from '../../../services/rutinas';
import { Socio, SociosService } from '../../../services/socios';
import { Entrenador, EntrenadoresService } from '../../../services/entrenadores';
import { CatalogosService, Ejercicio } from '../../../services/catalogos';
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
  selector: 'app-rutinas-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rutinas-section.html',
})
export class RutinasSection implements OnInit, OnDestroy {
  private readonly tableSelector = '#tablaRutinas';

  rutinas: Rutina[] = [];
  socios: Socio[] = [];
  entrenadores: Entrenador[] = [];
  ejercicios: Ejercicio[] = [];

  mostrarForm = false;
  editandoId: number | null = null;
  formRutina: Rutina = this.nuevaRutinaVacia();
  rutinaSeleccionada: Rutina | null = null;

  constructor(
    public auth: Auth,
    private rutinasService: RutinasService,
    private sociosService: SociosService,
    private entrenadoresService: EntrenadoresService,
    private catalogosService: CatalogosService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarCatalogos();
    this.cargarRutinas();
  }

  ngOnDestroy(): void {
    destruirDataTable(this.tableSelector);
  }

  nuevaRutinaVacia(): Rutina {
    return {
      id_cliente: this.socios[0]?.id ?? 0,
      id_entrenador: this.entrenadores[0]?.id ?? 0,
      nombre_rutina: '',
      fecha_asignacion: new Date().toISOString().split('T')[0],
      fecha_vencimiento: '',
      detalles: [this.nuevoDetalleVacio()],
    };
  }

  nuevoDetalleVacio(): RutinaDetalle {
    return {
      id_ejercicio: this.ejercicios[0]?.id ?? 0,
      series: 4,
      repeticiones: 12,
      peso_sugerido: '',
    };
  }

  cargarCatalogos(): void {
    this.sociosService.obtenerSocios().subscribe({
      next: (res) => {
        this.socios = res.socios || [];
        this.cdr.detectChanges();
      },
    });
    this.entrenadoresService.obtenerEntrenadores().subscribe({
      next: (res) => {
        this.entrenadores = res.entrenadores || [];
        this.cdr.detectChanges();
      },
    });
    this.catalogosService.obtenerEjercicios().subscribe({
      next: (res) => {
        this.ejercicios = res.ejercicios || [];
        this.cdr.detectChanges();
      },
    });
  }

  cargarRutinas(): void {
    this.rutinasService.obtenerRutinas().subscribe({
      next: (res) => {
        destruirDataTable(this.tableSelector);
        this.rutinas = res.rutinas || [];
        this.cdr.detectChanges();
        setTimeout(() => inicializarDataTable(this.tableSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        notificarError('Error al cargar rutinas', extraerMensajeError(err));
      },
    });
  }

  abrirNueva(): void {
    this.editandoId = null;
    this.formRutina = this.nuevaRutinaVacia();
    this.mostrarForm = true;
  }

  editar(r: Rutina): void {
    this.editandoId = r.id ?? null;
    this.formRutina = {
      id_cliente: r.id_cliente,
      id_entrenador: r.id_entrenador,
      nombre_rutina: r.nombre_rutina,
      fecha_asignacion: r.fecha_asignacion,
      fecha_vencimiento: r.fecha_vencimiento || '',
      detalles: r.detalles?.length
        ? r.detalles.map((d) => ({
            id_ejercicio: d.id_ejercicio,
            series: d.series,
            repeticiones: d.repeticiones,
            peso_sugerido: d.peso_sugerido || '',
          }))
        : [this.nuevoDetalleVacio()],
    };
    this.mostrarForm = true;
  }

  agregarDetalle(): void {
    this.formRutina.detalles.push(this.nuevoDetalleVacio());
  }

  quitarDetalle(index: number): void {
    if (this.formRutina.detalles.length <= 1) {
      notificarAdvertencia('Mínimo requerido', 'La rutina debe tener al menos un ejercicio.');
      return;
    }
    this.formRutina.detalles.splice(index, 1);
  }

  guardar(): void {
    const payload: Rutina = {
      id_cliente: Number(this.formRutina.id_cliente),
      id_entrenador: Number(this.formRutina.id_entrenador),
      nombre_rutina: this.formRutina.nombre_rutina,
      fecha_asignacion: this.formRutina.fecha_asignacion,
      fecha_vencimiento: this.formRutina.fecha_vencimiento || null,
      detalles: this.formRutina.detalles.map((d) => ({
        id_ejercicio: Number(d.id_ejercicio),
        series: Number(d.series),
        repeticiones: Number(d.repeticiones),
        peso_sugerido: d.peso_sugerido || null,
      })),
    };

    const eraEdicion = Boolean(this.editandoId);
    const peticion = this.editandoId
      ? this.rutinasService.actualizarRutina(this.editandoId, payload)
      : this.rutinasService.crearRutina(payload);

    peticion.subscribe({
      next: (res) => {
        this.mostrarForm = false;
        this.editandoId = null;
        this.cargarRutinas();
        notificarExito(eraEdicion ? 'Rutina actualizada' : 'Rutina registrada', res.message);
      },
      error: (err) => {
        notificarError('No se pudo guardar la rutina', extraerMensajeError(err));
      },
    });
  }

  async eliminar(r: Rutina): Promise<void> {
    if (!r.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar rutina?',
      `Se eliminará la rutina "${r.nombre_rutina}".`
    );
    if (!ok) return;

    this.rutinasService.eliminarRutina(r.id).subscribe({
      next: (res) => {
        if (this.rutinaSeleccionada?.id === r.id) {
          this.rutinaSeleccionada = null;
        }
        this.cargarRutinas();
        notificarExito('Rutina eliminada', res.message);
      },
      error: (err) => {
        notificarError('No se pudo eliminar', extraerMensajeError(err));
      },
    });
  }

  verDetalle(r: Rutina): void {
    this.rutinaSeleccionada = this.rutinaSeleccionada?.id === r.id ? null : r;
  }

  exportarExcel(): void {
    const encabezados = ['ID', 'Rutina', 'Socio', 'Entrenador', 'Asignación', 'Vencimiento', 'Ejercicios'];
    const filas = this.rutinas.map((r) => [
      r.id,
      r.nombre_rutina,
      `${r.socio_nombre} ${r.socio_apellido}`,
      `${r.entrenador_nombre} ${r.entrenador_apellido}`,
      r.fecha_asignacion,
      r.fecha_vencimiento || '—',
      r.detalles?.length ?? 0,
    ]);
    exportarExcel('rutinas_quinta_fitness', 'Rutinas', encabezados, filas);
  }

  exportarPdf(): void {
    const encabezados = ['ID', 'Rutina', 'Socio', 'Entrenador', 'Asignación', 'Ejercicios'];
    const filas = this.rutinas.map((r) => [
      r.id,
      r.nombre_rutina,
      `${r.socio_nombre} ${r.socio_apellido}`,
      `${r.entrenador_nombre} ${r.entrenador_apellido}`,
      r.fecha_asignacion,
      (r.detalles || []).map((d) => `${d.nombre_ejercicio} (${d.series}x${d.repeticiones})`).join(', '),
    ]);
    exportarPdf('rutinas_quinta_fitness', 'Rutinas de Entrenamiento', encabezados, filas);
  }
}
