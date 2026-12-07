import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { CatalogosService, Disciplina, Ejercicio, Horario, RolItem } from '../../../services/catalogos';
import { destruirDataTable, inicializarDataTable } from '../../../utils/datatable.util';
import {
  confirmarEliminacion,
  extraerMensajeError,
  notificarError,
  notificarExito,
} from '../../../utils/alert.util';

@Component({
  selector: 'app-catalogos-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './catalogos-section.html',
})
export class CatalogosSection implements OnInit, OnDestroy {
  tab: 'disciplinas' | 'horarios' | 'ejercicios' | 'roles' = 'disciplinas';

  disciplinas: Disciplina[] = [];
  horarios: Horario[] = [];
  ejercicios: Ejercicio[] = [];
  roles: RolItem[] = [];

  readonly diasSemana: Horario['dia_semana'][] = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo',
  ];

  editandoDisciplinaId: number | null = null;
  formDisciplina: Disciplina = { nombre_disciplina: '', descripcion: '' };

  editandoHorarioId: number | null = null;
  formHorario: Horario = { dia_semana: 'Lunes', hora_inicio: '07:00', hora_fin: '08:00' };

  editandoEjercicioId: number | null = null;
  formEjercicio: Ejercicio = {
    nombre_ejercicio: '',
    grupo_muscular: '',
    descripcion_tecnica: '',
    url_video: '',
  };

  editandoRolId: number | null = null;
  formRol: RolItem = { nombre_rol: '', descripcion: '' };

  constructor(
    public auth: Auth,
    private catalogosService: CatalogosService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarDisciplinas();
  }

  ngOnDestroy(): void {
    this.destruirTodas();
  }

  private destruirTodas(): void {
    destruirDataTable('#tablaDisciplinas');
    destruirDataTable('#tablaHorarios');
    destruirDataTable('#tablaEjercicios');
    destruirDataTable('#tablaRoles');
  }

  cambiarTab(tab: 'disciplinas' | 'horarios' | 'ejercicios' | 'roles'): void {
    this.destruirTodas();
    this.tab = tab;
    if (tab === 'disciplinas') this.cargarDisciplinas();
    if (tab === 'horarios') this.cargarHorarios();
    if (tab === 'ejercicios') this.cargarEjercicios();
    if (tab === 'roles') this.cargarRoles();
  }

  // --- Roles ---
  cargarRoles(): void {
    this.catalogosService.obtenerRoles().subscribe({
      next: (res) => {
        destruirDataTable('#tablaRoles');
        this.roles = res.roles || [];
        this.cdr.detectChanges();
        setTimeout(() => inicializarDataTable('#tablaRoles', [[0, 'asc']]), 0);
      },
    });
  }

  editarRol(r: RolItem): void {
    this.editandoRolId = r.id ?? null;
    this.formRol = { ...r };
  }

  cancelarRol(): void {
    this.editandoRolId = null;
    this.formRol = { nombre_rol: '', descripcion: '' };
  }

  guardarRol(): void {
    const req = this.editandoRolId
      ? this.catalogosService.actualizarRol(this.editandoRolId, this.formRol)
      : this.catalogosService.crearRol(this.formRol);

    req.subscribe({
      next: (res) => {
        this.cancelarRol();
        this.cargarRoles();
        notificarExito('Guardado', res.message || 'Rol guardado');
      },
      error: (err) => notificarError('Error', extraerMensajeError(err)),
    });
  }

  async eliminarRol(r: RolItem): Promise<void> {
    if (!r.id) return;
    const ok = await confirmarEliminacion('¿Eliminar rol?', `Se eliminará "${r.nombre_rol}".`);
    if (!ok) return;
    this.catalogosService.eliminarRol(r.id).subscribe({
      next: (res) => {
        this.cargarRoles();
        notificarExito('Eliminado', res.message);
      },
      error: (err) => notificarError('Error', extraerMensajeError(err)),
    });
  }

  // --- Disciplinas ---
  cargarDisciplinas(): void {
    this.catalogosService.obtenerDisciplinas().subscribe({
      next: (res) => {
        destruirDataTable('#tablaDisciplinas');
        this.disciplinas = res.disciplinas || [];
        this.cdr.detectChanges();
        setTimeout(() => inicializarDataTable('#tablaDisciplinas', [[0, 'asc']]), 0);
      },
    });
  }

  editarDisciplina(d: Disciplina): void {
    this.editandoDisciplinaId = d.id ?? null;
    this.formDisciplina = { ...d };
  }

  cancelarDisciplina(): void {
    this.editandoDisciplinaId = null;
    this.formDisciplina = { nombre_disciplina: '', descripcion: '' };
  }

  guardarDisciplina(): void {
    const peticion = this.editandoDisciplinaId
      ? this.catalogosService.actualizarDisciplina(this.editandoDisciplinaId, this.formDisciplina)
      : this.catalogosService.crearDisciplina(this.formDisciplina);

    peticion.subscribe({
      next: (res) => {
        this.cancelarDisciplina();
        this.cargarDisciplinas();
        notificarExito('Disciplina guardada', res.message);
      },
      error: (err) => notificarError('Error en disciplina', extraerMensajeError(err)),
    });
  }

  async eliminarDisciplina(d: Disciplina): Promise<void> {
    if (!d.id) return;
    const ok = await confirmarEliminacion('¿Eliminar disciplina?', d.nombre_disciplina);
    if (!ok) return;

    this.catalogosService.eliminarDisciplina(d.id).subscribe({
      next: (res) => {
        this.cargarDisciplinas();
        notificarExito('Eliminada', res.message);
      },
      error: (err) => notificarError('No se pudo eliminar', extraerMensajeError(err)),
    });
  }

  // --- Horarios ---
  cargarHorarios(): void {
    this.catalogosService.obtenerHorarios().subscribe({
      next: (res) => {
        destruirDataTable('#tablaHorarios');
        this.horarios = res.horarios || [];
        this.cdr.detectChanges();
        setTimeout(() => inicializarDataTable('#tablaHorarios', [[0, 'asc']]), 0);
      },
    });
  }

  editarHorario(h: Horario): void {
    this.editandoHorarioId = h.id ?? null;
    this.formHorario = {
      dia_semana: h.dia_semana,
      hora_inicio: (h.hora_inicio || '').slice(0, 5),
      hora_fin: (h.hora_fin || '').slice(0, 5),
    };
  }

  cancelarHorario(): void {
    this.editandoHorarioId = null;
    this.formHorario = { dia_semana: 'Lunes', hora_inicio: '07:00', hora_fin: '08:00' };
  }

  guardarHorario(): void {
    const payload: Horario = {
      dia_semana: this.formHorario.dia_semana,
      hora_inicio: this.formHorario.hora_inicio.slice(0, 5),
      hora_fin: this.formHorario.hora_fin.slice(0, 5),
    };

    const peticion = this.editandoHorarioId
      ? this.catalogosService.actualizarHorario(this.editandoHorarioId, payload)
      : this.catalogosService.crearHorario(payload);

    peticion.subscribe({
      next: (res) => {
        this.cancelarHorario();
        this.cargarHorarios();
        notificarExito('Horario guardado', res.message);
      },
      error: (err) => notificarError('Error en horario', extraerMensajeError(err)),
    });
  }

  async eliminarHorario(h: Horario): Promise<void> {
    if (!h.id) return;
    const ok = await confirmarEliminacion(
      '¿Eliminar horario?',
      `${h.dia_semana} ${h.hora_inicio} - ${h.hora_fin}`
    );
    if (!ok) return;

    this.catalogosService.eliminarHorario(h.id).subscribe({
      next: (res) => {
        this.cargarHorarios();
        notificarExito('Eliminado', res.message);
      },
      error: (err) => notificarError('No se pudo eliminar', extraerMensajeError(err)),
    });
  }

  // --- Ejercicios ---
  cargarEjercicios(): void {
    this.catalogosService.obtenerEjercicios().subscribe({
      next: (res) => {
        destruirDataTable('#tablaEjercicios');
        this.ejercicios = res.ejercicios || [];
        this.cdr.detectChanges();
        setTimeout(() => inicializarDataTable('#tablaEjercicios', [[0, 'asc']]), 0);
      },
    });
  }

  editarEjercicio(e: Ejercicio): void {
    this.editandoEjercicioId = e.id ?? null;
    this.formEjercicio = { ...e };
  }

  cancelarEjercicio(): void {
    this.editandoEjercicioId = null;
    this.formEjercicio = {
      nombre_ejercicio: '',
      grupo_muscular: '',
      descripcion_tecnica: '',
      url_video: '',
    };
  }

  guardarEjercicio(): void {
    const peticion = this.editandoEjercicioId
      ? this.catalogosService.actualizarEjercicio(this.editandoEjercicioId, this.formEjercicio)
      : this.catalogosService.crearEjercicio(this.formEjercicio);

    peticion.subscribe({
      next: (res) => {
        this.cancelarEjercicio();
        this.cargarEjercicios();
        notificarExito('Ejercicio guardado', res.message);
      },
      error: (err) => notificarError('Error en ejercicio', extraerMensajeError(err)),
    });
  }

  async eliminarEjercicio(e: Ejercicio): Promise<void> {
    if (!e.id) return;
    const ok = await confirmarEliminacion('¿Eliminar ejercicio?', e.nombre_ejercicio);
    if (!ok) return;

    this.catalogosService.eliminarEjercicio(e.id).subscribe({
      next: (res) => {
        this.cargarEjercicios();
        notificarExito('Eliminado', res.message);
      },
      error: (err) => notificarError('No se pudo eliminar', extraerMensajeError(err)),
    });
  }
}
