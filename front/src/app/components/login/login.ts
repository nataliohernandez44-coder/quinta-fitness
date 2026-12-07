import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth, LoginResponse } from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  correo = '';
  password = '';
  mensaje = '';
  esError = false;
  cargando = false;

  constructor(
    private authService: Auth,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  onSubmit(): void {
    this.mensaje = '';
    this.esError = false;
    this.cargando = true;

    this.authService.login(this.correo, this.password).subscribe({
      next: (res: LoginResponse) => {
        this.cargando = false;
        if (res.success) {
          this.authService.guardarSesion(res);
          this.router.navigate(['/dashboard']);
        } else {
          this.esError = true;
          this.mensaje = res.error || 'No se pudo iniciar sesión';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        this.esError = true;
        this.mensaje =
          err.error?.error || err.error?.message || 'Credenciales incorrectas o error de conexión';
        this.cdr.detectChanges();
      },
    });
  }
}