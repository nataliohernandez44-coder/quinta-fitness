import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { AsistenciaClaseItem, ClaseGrupal, ClasesService } from '../../../services/clases';
import { CatalogosService, Disciplina, Horario } from '../../../services/catalogos';
import { Entrenador, EntrenadoresService } from '../../../services/entrenadores';
import { Socio, SociosService } from '../../../services/socios';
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
  selector: 'app-clases-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './clases-section.html',
})
export class ClasesSection implements OnInit, OnDestroy {
  private readonly tableClasesSelector = '#tablaClases';
  private readonly tableAsistenciasSelector = '#tablaAsistenciasClases';

  clases: ClaseGrupal[] = [];
  asistencias: AsistenciaClaseItem[] = [];
  disciplinas: Disciplina[] = [];
  entrenadores: Entrenador[] = [];
  horarios: Horario[] = [];
  socios: Socio[] = [];
  sociosCoincidentes: Socio[] = [];

  mostrarFormClase = false;
  editandoClaseId: number | null = null;
  formClase: ClaseGrupal = this.nuevaClaseVacia();

  claseAsistenciaId = 0;
  codigoSocio = '';
  socioSeleccionadoId: number | null = null;
  fechaAsistencia = new Date().toISOString().split('T')[0];

  constructor(
    public auth: Auth,
    private clasesService: ClasesService,
    private catalogosService: CatalogosService,
    private entrenadoresService: EntrenadoresService,
    private sociosService: SociosService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.cargarSocios();
    this.cargarCatalogos();
    this.cargarClases();
    this.cargarAsistencias();
  }

  ngOnDestroy(): void {
    destruirDataTable(this.tableClasesSelector);
    destruirDataTable(this.tableAsistenciasSelector);
  }

  private refrescarVista(): void {
    this.zone.run(() => {
      this.cdr.detectChanges();
    });
  }

  nuevaClaseVacia(): ClaseGrupal {
    return {
      id_disciplina: this.disciplinas[0]?.id ?? 0,
      id_entrenador: this.entrenadores[0]?.id ?? 0,
      id_horario: this.horarios[0]?.id ?? 0,
      cupo_maximo: 15,
    };
  }

  cargarSocios(): void {
    this.sociosService.obtenerSocios().subscribe({
      next: (res) => {
        this.socios = res.socios || [];
        this.refrescarVista();
      },
    });
  }

  buscarSocioClase(): void {
    this.socioSeleccionadoId = null;
    const raw = this.codigoSocio.trim();
    const q = raw.toLowerCase();

    if (!q) {
      this.sociosCoincidentes = [];
      return;
    }

    const qLimpio = q.replace(/^qf-0*/i, '').replace(/^#/, '');

    this.sociosCoincidentes = this.socios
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

    this.refrescarVista();
  }

  seleccionarSocioClase(socio: Socio): void {
    const id = Number(socio.id ?? 0);
    this.socioSeleccionadoId = id || null;
    this.codigoSocio = `${socio.nombre} ${socio.apellido} (${id ? formatearCodigoSocio(id) : ''})`.trim();
    this.sociosCoincidentes = [];
    this.refrescarVista();
  }

  private resolverCodigoEnvioSocio(): string {
    if (this.socioSeleccionadoId) {
      return String(this.socioSeleccionadoId);
    }

    const texto = this.codigoSocio.trim();
    const matchParentesis = texto.match(/\((QF-\d+)\)$/i);
    if (matchParentesis) {
      return matchParentesis[1].toUpperCase();
    }

    const q = texto.toLowerCase();
    const qLimpio = q.replace(/^qf-0*/i, '').replace(/^#/, '');
    const coincidenciaExacta = this.socios.find((s) => {
      const nombreCompleto = `${s.nombre ?? ''} ${s.apellido ?? ''}`.trim().toLowerCase();
      const correo = (s.correo ?? '').trim().toLowerCase();
      const idStr = String(s.id ?? '');
      const codigoFormateado = s.id ? formatearCodigoSocio(Number(s.id)).toLowerCase() : '';
      return nombreCompleto === q || correo === q || idStr === qLimpio || codigoFormateado === q;
    });

    if (coincidenciaExacta?.id) {
      return String(coincidenciaExacta.id);
    }

    if (this.sociosCoincidentes.length === 1 && this.sociosCoincidentes[0].id) {
      return String(this.sociosCoincidentes[0].id);
    }

    return texto;
  }

  cargarCatalogos(): void {
    this.catalogosService.obtenerDisciplinas().subscribe({
      next: (res) => {
        this.disciplinas = res.disciplinas || [];
        this.refrescarVista();
      },
    });
    this.entrenadoresService.obtenerEntrenadores().subscribe({
      next: (res) => {
        this.entrenadores = res.entrenadores || [];
        this.refrescarVista();
      },
    });
    this.catalogosService.obtenerHorarios().subscribe({
      next: (res) => {
        this.horarios = res.horarios || [];
        this.refrescarVista();
      },
    });
  }

  cargarClases(): void {
    this.clasesService.obtenerClases().subscribe({
      next: (res) => {
        destruirDataTable(this.tableClasesSelector);
        this.clases = [...(res.clases || [])];
        if (!this.claseAsistenciaId && this.clases[0]?.id) {
          this.claseAsistenciaId = this.clases[0].id;
        }
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableClasesSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        notificarError('Error al cargar clases', extraerMensajeError(err));
      },
    });
  }

  cargarAsistencias(): void {
    this.clasesService.obtenerAsistenciasClases().subscribe({
      next: (res) => {
        destruirDataTable(this.tableAsistenciasSelector);
        this.asistencias = [...(res.asistencias || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableAsistenciasSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        notificarError('Error al cargar asistencias de clases', extraerMensajeError(err));
      },
    });
  }

  porcentajeCupo(c: ClaseGrupal): number {
    if (!c.cupo_maximo) return 0;
    return Math.min(100, Math.round(((c.ocupados_hoy ?? 0) / c.cupo_maximo) * 100));
  }

  abrirNuevaClase(): void {
    this.editandoClaseId = null;
    this.formClase = this.nuevaClaseVacia();
    this.mostrarFormClase = true;
    this.refrescarVista();
  }

  editarClase(clase: ClaseGrupal): void {
    this.editandoClaseId = clase.id ?? null;
    this.formClase = {
      id_disciplina: clase.id_disciplina,
      id_entrenador: clase.id_entrenador,
      id_horario: clase.id_horario,
      cupo_maximo: clase.cupo_maximo,
    };
    this.mostrarFormClase = true;
    this.refrescarVista();
  }

  guardarClase(): void {
    const payload: ClaseGrupal = {
      id_disciplina: Number(this.formClase.id_disciplina),
      id_entrenador: Number(this.formClase.id_entrenador),
      id_horario: Number(this.formClase.id_horario),
      cupo_maximo: Number(this.formClase.cupo_maximo),
    };

    const eraEdicion = Boolean(this.editandoClaseId);
    const peticion = this.editandoClaseId
      ? this.clasesService.actualizarClase(this.editandoClaseId, payload)
      : this.clasesService.crearClase(payload);

    peticion.subscribe({
      next: (res) => {
        this.mostrarFormClase = false;
        this.editandoClaseId = null;
        this.cargarClases();
        this.refrescarVista();
        notificarExito(eraEdicion ? 'Clase actualizada' : 'Clase registrada', res.message);
      },
      error: (err) => {
        notificarError('No se pudo guardar la clase', extraerMensajeError(err));
      },
    });
  }

  async eliminarClase(clase: ClaseGrupal): Promise<void> {
    if (!clase.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar clase?',
      `Se eliminará la clase de ${clase.nombre_disciplina}.`
    );
    if (!ok) return;

    this.clasesService.eliminarClase(clase.id).subscribe({
      next: (res) => {
        this.cargarClases();
        notificarExito('Clase eliminada', res.message);
      },
      error: (err) => {
        notificarError('No se pudo eliminar', extraerMensajeError(err));
      },
    });
  }

  registrarAsistencia(): void {
    const codigoEnviar = this.resolverCodigoEnvioSocio();
    if (!this.claseAsistenciaId || !codigoEnviar) {
      notificarAdvertencia(
        'Datos requeridos',
        'Selecciona una clase e ingresa el nombre, correo o código/ID del socio.'
      );
      return;
    }

    this.clasesService
      .registrarAsistenciaClase(Number(this.claseAsistenciaId), {
        codigo: codigoEnviar,
        fecha_asistencia: this.fechaAsistencia,
      })
      .subscribe({
        next: (res) => {
          this.codigoSocio = '';
          this.socioSeleccionadoId = null;
          this.sociosCoincidentes = [];
          this.cargarClases();
          this.cargarAsistencias();
          this.refrescarVista();
          notificarExito('Asistencia registrada', `${res.socio}: ${res.message}`);
        },
        error: (err) => {
          const msg = extraerMensajeError(err, 'No se pudo registrar la asistencia');
          if (err.status === 409 || err.status === 422) {
            notificarAdvertencia('Registro rechazado', msg);
          } else {
            notificarError('Error en asistencia', msg);
          }
        },
      });
  }

  async eliminarAsistenciaClase(item: AsistenciaClaseItem): Promise<void> {
    const ok = await confirmarEliminacion(
      '¿Eliminar asistencia?',
      `Se quitará la asistencia de ${item.nombre} ${item.apellido} en ${item.nombre_disciplina}.`
    );
    if (!ok) return;

    this.clasesService.eliminarAsistenciaClase(item.id).subscribe({
      next: (res) => {
        this.cargarClases();
        this.cargarAsistencias();
        notificarExito('Eliminada', res.message);
      },
      error: (err) => {
        notificarError('Error al eliminar', extraerMensajeError(err));
      },
    });
  }

  exportarClasesExcel(): void {
    const encabezados = ['ID', 'Disciplina', 'Entrenador', 'Día', 'Horario', 'Ocupados Hoy', 'Cupo Máximo'];
    const filas = this.clases.map((c) => [
      c.id ?? '',
      c.nombre_disciplina ?? '',
      `${c.entrenador_nombre ?? ''} ${c.entrenador_apellido ?? ''}`.trim(),
      c.dia_semana ?? '',
      `${c.hora_inicio ?? ''} - ${c.hora_fin ?? ''}`,
      c.ocupados_hoy ?? 0,
      c.cupo_maximo,
    ]);
    exportarExcel('clases_grupales_quinta_fitness', 'Clases Grupales', encabezados, filas);
  }

  exportarClasesPdf(): void {
    const encabezados = ['ID', 'Disciplina', 'Entrenador', 'Horario', 'Cupo Hoy'];
    const filas = this.clases.map((c) => [
      c.id ?? '',
      c.nombre_disciplina ?? '',
      `${c.entrenador_nombre ?? ''} ${c.entrenador_apellido ?? ''}`.trim(),
      `${c.dia_semana ?? ''} ${c.hora_inicio ?? ''}-${c.hora_fin ?? ''}`,
      `${c.ocupados_hoy ?? 0} / ${c.cupo_maximo}`,
    ]);
    exportarPdf('clases_grupales_quinta_fitness', 'Clases Grupales y Cupos', encabezados, filas);
  }
}