import DataTable from 'datatables.net-bs5';

type OrdenDataTable = [number, 'asc' | 'desc'][];

const instanciasDataTable = new Map<string, InstanceType<typeof DataTable>>();

function obtenerConfiguracion(order: OrdenDataTable) {
  return {
    paging: true,
    pagingType: 'full_numbers',
    pageLength: 8,
    lengthMenu: [5, 8, 15, 25, 50],
    order,
    layout: {
      topStart: 'pageLength',
      topEnd: 'search',
      bottomStart: 'info',
      bottomEnd: 'paging',
    },
    language: {
      search: 'Buscar:',
      lengthMenu: 'Mostrar _MENU_ registros',
      info: 'Mostrando _START_ a _END_ de _TOTAL_ registros',
      infoEmpty: 'Sin registros disponibles',
      infoFiltered: '(filtrado de _MAX_ registros totales)',
      zeroRecords: 'No se encontraron coincidencias',
      emptyTable: 'No hay registros disponibles en la tabla',
      paginate: {
        first: 'Primero',
        last: 'Último',
        next: 'Siguiente',
        previous: 'Anterior',
      },
    },
  };
}

export function destruirDataTable(selector: string): void {
  const instanciaGuardada = instanciasDataTable.get(selector);
  if (instanciaGuardada) {
    try {
      instanciaGuardada.destroy(false);
    } catch {
      // Ignorar si ya fue destruida o separada del DOM
    }
    instanciasDataTable.delete(selector);
  }

  const tabla = document.querySelector(selector) as HTMLTableElement | null;
  if (!tabla) return;

  try {
    if (DataTable.isDataTable(tabla)) {
      new DataTable(tabla, { retrieve: true }).destroy(false);
    }
  } catch {
    // Ignorar si el DOM ya cambió
  }
}

export function inicializarDataTable(
  selector: string,
  order: OrdenDataTable = [[0, 'desc']]
): void {
  const tabla = document.querySelector(selector) as HTMLTableElement | null;
  if (!tabla) return;

  destruirDataTable(selector);

  const nuevaInstancia = new DataTable(tabla, obtenerConfiguracion(order));
  instanciasDataTable.set(selector, nuevaInstancia);
}

export function actualizarDataTable(
  selector: string,
  order: OrdenDataTable = [[0, 'desc']]
): void {
  const tabla = document.querySelector(selector) as HTMLTableElement | null;
  if (!tabla) return;

  destruirDataTable(selector);

  requestAnimationFrame(() => {
    setTimeout(() => {
      inicializarDataTable(selector, order);
    }, 120);
  });
}