import Swal from 'sweetalert2';

export function notificarExito(titulo: string, texto?: string): void {
  Swal.fire({
    icon: 'success',
    title: titulo,
    text: texto,
    timer: 2000,
    showConfirmButton: false,
  });
}

export function notificarError(titulo: string, texto?: string): void {
  Swal.fire({
    icon: 'error',
    title: titulo,
    text: texto || 'Ocurrió un problema inesperado',
  });
}

export function notificarAdvertencia(titulo: string, texto?: string): void {
  Swal.fire({
    icon: 'warning',
    title: titulo,
    text: texto,
  });
}

export async function confirmarEliminacion(titulo: string, texto: string): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'warning',
    title: titulo,
    text: texto,
    showCancelButton: true,
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
    confirmButtonColor: '#ef4444',
  });
  return result.isConfirmed;
}

export function extraerMensajeError(err: any, respaldo = 'Ocurrió un error en la operación'): string {
  if (err?.error?.errors) {
    const primero = Object.values(err.error.errors).flat()[0];
    if (typeof primero === 'string') return primero;
  }
  return err?.error?.message || err?.error?.error || respaldo;
}
