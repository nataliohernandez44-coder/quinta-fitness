import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { Auth, LoginResponse, SeccionDashboard } from '../../services/auth';
import { CatalogosService, ResumenDashboard } from '../../services/catalogos';
import { SociosSection } from '../sections/socios-section/socios-section';
import { PlanesPagosSection } from '../sections/planes-pagos-section/planes-pagos-section';
import { AsistenciasSection } from '../sections/asistencias-section/asistencias-section';
import { ClasesSection } from '../sections/clases-section/clases-section';
import { EntrenadoresSection } from '../sections/entrenadores-section/entrenadores-section';
import { RutinasSection } from '../sections/rutinas-section/rutinas-section';
import { UsuariosSection } from '../sections/usuarios-section/usuarios-section';
import { CatalogosSection } from '../sections/catalogos-section/catalogos-section';

Chart.register(...registerables);

interface NavItem {
  id: SeccionDashboard;
  label: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    SociosSection,
    PlanesPagosSection,
    AsistenciasSection,
    ClasesSection,
    EntrenadoresSection,
    RutinasSection,
    UsuariosSection,
    CatalogosSection,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('graficaAccesosCanvas') graficaAccesosCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('graficaVigenciaCanvas') graficaVigenciaCanvas?: ElementRef<HTMLCanvasElement>;

  private graficaAccesos?: Chart;
  private graficaVigencia?: Chart;

  sesion: LoginResponse | null = null;
  vistaActual: SeccionDashboard = 'inicio';

  resumen: ResumenDashboard = {
    socios: 0,
    vigentes: 0,
    pagos: 0,
    clases: 0,
    dentro: 0,
    serie: [],
  };

  readonly navItems: NavItem[] = [
    { id: 'inicio', label: 'Panel principal' },
    { id: 'socios', label: 'Socios' },
    { id: 'planes-pagos', label: 'Planes y pagos' },
    { id: 'asistencias', label: 'Asistencias / Accesos' },
    { id: 'clases', label: 'Clases grupales' },
    { id: 'entrenadores', label: 'Entrenadores' },
    { id: 'rutinas', label: 'Rutinas' },
    { id: 'usuarios', label: 'Usuarios' },
    { id: 'catalogos', label: 'Catálogos' },
  ];

  constructor(
    public auth: Auth,
    private catalogosService: CatalogosService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.sesion = this.auth.obtenerSesion();
    if (!this.sesion || !this.sesion.success) {
      this.router.navigate(['/login']);
      return;
    }
    this.cargarResumen();
  }

  ngAfterViewInit(): void {
    this.programarRefrescoGraficas();
  }

  ngOnDestroy(): void {
    this.destruirGraficas();
  }

  get navVisibles(): NavItem[] {
    return this.navItems.filter((item) => this.auth.puedeAccederSeccion(item.id));
  }

  cambiarVista(vista: SeccionDashboard): void {
    if (!this.auth.puedeAccederSeccion(vista)) {
      return;
    }
    this.vistaActual = vista;
    if (vista === 'inicio') {
      this.cargarResumen();
      this.cdr.detectChanges();
      this.programarRefrescoGraficas();
    } else {
      this.destruirGraficas();
    }
  }

  cargarResumen(): void {
    this.catalogosService.obtenerResumen().subscribe({
      next: (res) => {
        if (res.resumen) {
          this.resumen = res.resumen;
          this.cdr.detectChanges();
          this.programarRefrescoGraficas();
        }
      },
    });
  }

  private destruirGraficas(): void {
    if (this.graficaAccesos) {
      this.graficaAccesos.destroy();
      this.graficaAccesos = undefined;
    }
    if (this.graficaVigencia) {
      this.graficaVigencia.destroy();
      this.graficaVigencia = undefined;
    }
  }

  private programarRefrescoGraficas(): void {
    setTimeout(() => {
      this.renderizarGraficaAccesos();
      this.renderizarGraficaVigencia();
    }, 0);
  }

  private renderizarGraficaAccesos(): void {
    if (this.vistaActual !== 'inicio' || !this.graficaAccesosCanvas?.nativeElement) {
      return;
    }

    if (this.graficaAccesos) {
      this.graficaAccesos.destroy();
    }

    const ctx = this.graficaAccesosCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const serie = this.resumen.serie || [];
    const labels = serie.length ? serie.map((d) => d.dia) : ['Sin datos recientes'];
    const entradas = serie.length ? serie.map((d) => Number(d.entradas)) : [0];
    const denegados = serie.length ? serie.map((d) => Number(d.denegados)) : [0];
    const salidas = serie.length ? serie.map((d) => Number(d.salidas)) : [0];

    this.graficaAccesos = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Entradas permitidas',
            data: entradas,
            backgroundColor: '#22c55e',
            borderRadius: 6,
          },
          {
            label: 'Salidas',
            data: salidas,
            backgroundColor: '#38bdf8',
            borderRadius: 6,
          },
          {
            label: 'Accesos denegados',
            data: denegados,
            backgroundColor: '#ef4444',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1' } },
        },
        scales: {
          x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(51,65,85,0.4)' } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#94a3b8' },
            grid: { color: 'rgba(51,65,85,0.4)' },
          },
        },
      },
    });
  }

  private renderizarGraficaVigencia(): void {
    if (this.vistaActual !== 'inicio' || !this.graficaVigenciaCanvas?.nativeElement) {
      return;
    }

    if (this.graficaVigencia) {
      this.graficaVigencia.destroy();
    }

    const ctx = this.graficaVigenciaCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const vigentes = this.resumen.vigentes || 0;
    const noVigentes = Math.max(0, (this.resumen.socios || 0) - vigentes);

    this.graficaVigencia = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Socios vigentes', 'Vencidos / Sin plan'],
        datasets: [
          {
            data: [vigentes, noVigentes],
            backgroundColor: ['#22c55e', '#f59e0b'],
            borderColor: '#1e293b',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#cbd5e1' },
          },
        },
      },
    });
  }

  logout(): void {
    this.auth.cerrarSesion();
    this.router.navigate(['/login']);
  }
}
