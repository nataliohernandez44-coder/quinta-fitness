export function limpiarSoloLetras(valor: string): string {
  return (valor ?? '').replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]/g, '');
}

export function limpiarSoloNumeros(valor: string, maxLength = 10): string {
  return (valor ?? '').replace(/\D/g, '').slice(0, maxLength);
}

export function validarNombreTexto(valor: string): boolean {
  const limpio = (valor ?? '').trim();
  return limpio.length >= 2 && /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/.test(limpio);
}

export function validarTelefono(valor: string, requerido = false): boolean {
  const limpio = (valor ?? '').trim();
  if (!limpio) return !requerido;
  return /^\d{10}$/.test(limpio);
}

export function validarContrasenaFuerte(password: string): boolean {
  if (!password || password.length < 8) return false;
  const tieneMayuscula = /[A-Z]/.test(password);
  const tieneMinuscula = /[a-z]/.test(password);
  const tieneNumero = /\d/.test(password);
  const tieneEspecial = /[^A-Za-z0-9\s]/.test(password);
  return tieneMayuscula && tieneMinuscula && tieneNumero && tieneEspecial;
}