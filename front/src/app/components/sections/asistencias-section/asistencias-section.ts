import { ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../services/auth';
import { AsistenciaItem, AsistenciasService } from '../../../services/asistencias';
import { Socio, SociosService } from '../../../services/socios';
import { destruirDataTable, inicializarDataTable } from '../../../utils/datatable.util';
import { exportarExcel, exportarPdf } from '../../../utils/export.util';
import {
  BarcodeBar,
  construirSvgCodigoBarras,
  formatearCodigoSocio,
  generarBarrasCode39,
} from '../../../utils/barcode.util';
import {
  confirmarEliminacion,
  extraerMensajeError,
  notificarAdvertencia,
  notificarError,
  notificarExito,
} from '../../../utils/alert.util';

@Component({
  selector: 'app-asistencias-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asistencias-section.html',
})
export class AsistenciasSection implements OnInit, OnDestroy {
  private readonly tableSelector = '#tablaAsistencias';

  @ViewChild('codigoInputRef') codigoInputRef?: ElementRef<HTMLInputElement>;

  asistencias: AsistenciaItem[] = [];
  socios: Socio[] = [];
  sociosCoincidentes: Socio[] = [];
  cargando = false;

  codigoInput = '';
  terminoBusqueda = '';
  socioTarjetaId: number | null = null;
  mostrarTarjeta = false;
  tarjetaActual: {
    id: number;
    nombre: string;
    codigo: string;
    vigente: boolean;
    membresia: string;
    vencimiento: string;
    bars: BarcodeBar[];
    svgWidth: number;
  } | null = null;

  ultimoResultado: {
    tipo: 'permitido' | 'denegado' | 'salida' | 'info';
    titulo: string;
    detalle: string;
    socio?: string;
    codigo?: string;
    membresia?: string | null;
    vencimiento?: string | null;
  } | null = null;

  constructor(
    public auth: Auth,
    private asistenciasService: AsistenciasService,
    private sociosService: SociosService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.cargarSocios();
    this.cargarAsistencias();
  }

  ngOnDestroy(): void {
    destruirDataTable(this.tableSelector);
  }

  private refrescarVista(): void {
    this.zone.run(() => {
      this.cdr.detectChanges();
    });
  }

  get dentroAhora(): number {
    return this.asistencias.filter((a) => a.acceso_permitido === 1 && !a.fecha_hora_salida).length;
  }

  cargarSocios(): void {
    this.sociosService.obtenerSocios().subscribe({
      next: (res) => {
        this.socios = [...(res.socios || [])];
        this.refrescarVista();
      },
    });
  }

  cargarAsistencias(): void {
    this.cargando = true;
    this.asistenciasService.obtenerAsistencias().subscribe({
      next: (res) => {
        destruirDataTable(this.tableSelector);
        this.cargando = false;
        this.asistencias = [...(res.accesos || [])];
        this.refrescarVista();
        setTimeout(() => inicializarDataTable(this.tableSelector, [[0, 'desc']]), 0);
      },
      error: (err) => {
        this.cargando = false;
        this.refrescarVista();
        notificarError('Error al cargar asistencias', extraerMensajeError(err));
      },
    });
  }

  buscarSocioRapido(): void {
    const q = this.terminoBusqueda.trim();
    if (!q) {
      this.sociosCoincidentes = [];
      this.refrescarVista();
      return;
    }
    this.sociosService.buscarSocios(q).subscribe({
      next: (res) => {
        this.sociosCoincidentes = [...(res.socios || [])];
        this.refrescarVista();
      },
    });
  }

  seleccionarSocio(s: Socio): void {
    const id = Number(s.id ?? 0);
    this.codigoInput = id ? formatearCodigoSocio(id) : '';
    this.sociosCoincidentes = [];
    this.terminoBusqueda = `${s.nombre} ${s.apellido} (${this.codigoInput})`;
    if (id) {
      this.socioTarjetaId = id;
      this.generarTarjeta(id);
    }
    this.refrescarVista();
  }

  generarTarjeta(idSocio?: number | null): void {
    const id = Number(idSocio ?? this.socioTarjetaId ?? 0);
    if (!id) {
      notificarAdvertencia('Socio requerido', 'Selecciona un socio para generar su código de barras.');
      return;
    }
    const socio = this.socios.find((s) => Number(s.id) === id);
    const codigo = formatearCodigoSocio(id);
    const { bars, width } = generarBarrasCode39(codigo);

    this.socioTarjetaId = id;
    this.tarjetaActual = {
      id,
      nombre: socio ? `${socio.nombre} ${socio.apellido}` : `Socio #${id}`,
      codigo,
      vigente: Boolean(socio?.vigente),
      membresia: socio?.nombre_membresia || 'Sin plan activo',
      vencimiento: socio?.fecha_fin || '—',
      bars,
      svgWidth: width,
    };
    this.mostrarTarjeta = true;
    this.refrescarVista();
  }

  usarCodigoTarjeta(escanearAhora = false): void {
    if (!this.tarjetaActual) return;
    this.codigoInput = this.tarjetaActual.codigo;
    if (escanearAhora) {
      this.escanearCodigo(this.tarjetaActual.codigo);
    } else {
      this.codigoInputRef?.nativeElement.focus();
      this.refrescarVista();
    }
  }

  imprimirTarjeta(): void {
    if (!this.tarjetaActual) return;
    const t = this.tarjetaActual;
    const svg = construirSvgCodigoBarras(t.codigo, 70);
    const ventana = window.open('', '_blank', 'width=420,height=340');
    if (!ventana) return;

    ventana.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Credencial ${t.codigo}</title>
          <style>
            body { font-family: Arial, sans-serif; display:flex; justify-content:center; align-items:center; min-height:100vh; margin:0; background:#f1f5f9; }
            .card { width:340px; border:2px solid #0f172a; border-radius:12px; padding:18px; background:#fff; text-align:center; }
            .brand { font-size:18px; font-weight:bold; color:#0284c7; margin-bottom:4px; }
            .name { font-size:16px; font-weight:bold; color:#0f172a; margin-bottom:4px; }
            .meta { font-size:12px; color:#475569; margin-bottom:12px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="brand">QUINTA FITNESS</div>
            <div class="name">${t.nombre}</div>
            <div class="meta">${t.membresia} | Vence: ${t.vencimiento}</div>
            ${svg}
          </div>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    ventana.document.close();
  }

  escanearCodigo(codigoParam?: string): void {
    const codigo = (codigoParam ?? this.codigoInput).trim();
    if (!codigo) {
      notificarAdvertencia('Código requerido', 'Ingresa o escanea el código de barras o ID del socio.');
      return;
    }

    this.asistenciasService.escanearCodigo({ codigo }).subscribe({
      next: (res) => {
        this.codigoInput = '';
        const esSalida = res.movimiento === 'salida';
        const tipo = esSalida ? 'salida' : res.acceso_permitido ? 'permitido' : 'denegado';

        this.ultimoResultado = {
          tipo,
          titulo: esSalida
            ? 'Salida registrada'
            : res.acceso_permitido
              ? 'Acceso permitido (RN-01)'
              : 'Acceso denegado (RN-01)',
          detalle: res.message,
          socio: res.socio,
          codigo: res.codigo_barras || codigo.toUpperCase(),
          membresia: res.nombre_membresia,
          vencimiento: res.fecha_vencimiento,
        };
        this.cargarAsistencias();
        this.refrescarVista();
        this.codigoInputRef?.nativeElement.focus();

        if (esSalida) {
          notificarExito('Salida registrada', `${res.socio}: ${res.message}`);
        } else if (res.acceso_permitido) {
          notificarExito('Entrada permitida', `${res.socio}: ${res.message}`);
        } else {
          notificarAdvertencia('Acceso denegado', `${res.socio}: ${res.message}`);
        }
      },
      error: (err) => {
        const msg = extraerMensajeError(err, 'No se pudo procesar el código');
        this.ultimoResultado = {
          tipo: 'denegado',
          titulo: 'Código no válido',
          detalle: msg,
          socio: err.error?.socio,
          codigo: codigo.toUpperCase(),
        };
        this.refrescarVista();
        this.codigoInputRef?.nativeElement.focus();
        notificarError('Error de escaneo', msg);
      },
    });
  }

  registrarEntrada(codigoParam?: string): void {
    const codigo = (codigoParam ?? this.codigoInput).trim();
    if (!codigo) {
      notificarAdvertencia('Código requerido', 'Ingresa el código/ID del socio o selecciónalo.');
      return;
    }

    this.asistenciasService.registrarEntrada({ codigo }).subscribe({
      next: (res) => {
        this.ultimoResultado = {
          tipo: res.acceso_permitido ? 'permitido' : 'denegado',
          titulo: res.acceso_permitido ? 'Acceso permitido' : 'Acceso denegado',
          detalle: res.message,
          socio: res.socio,
          membresia: res.nombre_membresia,
          vencimiento: res.fecha_vencimiento,
        };
        this.cargarAsistencias();
        this.refrescarVista();

        if (res.acceso_permitido) {
          notificarExito('Entrada registrada', `${res.socio}: ${res.message}`);
        } else {
          notificarAdvertencia('Acceso denegado', `${res.socio}: ${res.message}`);
        }
      },
      error: (err) => {
        const msg = extraerMensajeError(err, 'No se pudo registrar la entrada');
        this.ultimoResultado = {
          tipo: 'denegado',
          titulo: 'Entrada no registrada',
          detalle: msg,
          socio: err.error?.socio,
        };
        this.refrescarVista();
        if (err.status === 409) {
          notificarAdvertencia('Entrada ya abierta', msg);
        } else {
          notificarError('Error en entrada', msg);
        }
      },
    });
  }

  registrarSalida(codigoParam?: string): void {
    const codigo = (codigoParam ?? this.codigoInput).trim();
    if (!codigo) {
      notificarAdvertencia('Código requerido', 'Ingresa el código/ID del socio para registrar salida.');
      return;
    }

    this.asistenciasService.registrarSalida({ codigo }).subscribe({
      next: (res) => {
        this.ultimoResultado = {
          tipo: 'salida',
          titulo: 'Salida registrada',
          detalle: res.message,
          socio: res.socio,
        };
        this.cargarAsistencias();
        this.refrescarVista();
        notificarExito('Salida registrada', `${res.socio}: ${res.message}`);
      },
      error: (err) => {
        const msg = extraerMensajeError(err, 'No se pudo registrar la salida');
        this.ultimoResultado = {
          tipo: 'info',
          titulo: 'Sin entrada abierta',
          detalle: msg,
          socio: err.error?.socio,
        };
        this.refrescarVista();
        if (err.status === 409) {
          notificarAdvertencia('Salida no registrada', msg);
        } else {
          notificarError('Error en salida', msg);
        }
      },
    });
  }

  async eliminarAsistencia(item: AsistenciaItem): Promise<void> {
    const ok = await confirmarEliminacion(
      '¿Eliminar registro?',
      `Se eliminará el acceso #${item.id} de ${item.nombre} ${item.apellido}.`
    );
    if (!ok) return;

    this.asistenciasService.eliminarAsistencia(item.id).subscribe({
      next: (res) => {
        this.asistencias = this.asistencias.filter((a) => a.id !== item.id);
        this.cargarAsistencias();
        this.refrescarVista();
        notificarExito('Eliminado', res.message || 'Acceso eliminado');
      },
      error: (err) => {
        notificarError('Error al eliminar', extraerMensajeError(err));
      },
    });
  }

  exportarExcel(): void {
    const encabezados = [
      'ID',
      'Código Socio',
      'Socio',
      'Membresía',
      'Vigencia',
      'Vencimiento',
      'Entrada',
      'Salida',
      'Estado',
      'Motivo',
    ];
    const filas = this.asistencias.map((a) => [
      a.id,
      a.id_cliente,
      `${a.nombre} ${a.apellido}`,
      a.nombre_membresia || 'Sin plan',
      a.vigente ? 'Vigente' : 'Vencida',
      a.fecha_vencimiento || '—',
      a.fecha_hora_ingreso,
      a.fecha_hora_salida || 'Dentro',
      a.acceso_permitido ? 'Permitido' : 'Denegado',
      a.motivo_rechazo || '—',
    ]);
    exportarExcel('asistencias_quinta_fitness', 'Asistencias', encabezados, filas);
  }

  exportarPdf(): void {
    const encabezados = ['ID', 'Socio', 'Membresía', 'Entrada', 'Salida', 'Estado', 'Motivo'];
    const filas = this.asistencias.map((a) => [
      a.id,
      `${a.nombre} ${a.apellido} (#${a.id_cliente})`,
      a.nombre_membresia || 'Sin plan',
      a.fecha_hora_ingreso,
      a.fecha_hora_salida || 'Dentro',
      a.acceso_permitido ? 'Permitido' : 'Denegado',
      a.motivo_rechazo || '—',
    ]);
    exportarPdf('asistencias_quinta_fitness', 'Control de Accesos y Asistencias', encabezados, filas);
  }
}