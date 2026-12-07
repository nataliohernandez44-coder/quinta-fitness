<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class VigenciaService
{
    public static function resumen(int $idCliente): array
    {
        $hoy = Carbon::today()->toDateString();

        $activa = DB::table('tbl_inscripciones as i')
            ->join('tbl_membresias as m', 'm.id', '=', 'i.id_membresia')
            ->where('i.id_cliente', $idCliente)
            ->whereDate('i.fecha_inicio', '<=', $hoy)
            ->whereDate('i.fecha_fin', '>=', $hoy)
            ->orderByDesc('i.fecha_fin')
            ->select('i.id', 'i.fecha_inicio', 'i.fecha_fin', 'm.nombre_membresia')
            ->first();

        if ($activa) {
            return [
                'vigente' => true,
                'fecha_inicio' => $activa->fecha_inicio,
                'fecha_fin' => $activa->fecha_fin,
                'nombre_membresia' => $activa->nombre_membresia,
                'id_inscripcion' => $activa->id,
            ];
        }

        $ultima = DB::table('tbl_inscripciones as i')
            ->join('tbl_membresias as m', 'm.id', '=', 'i.id_membresia')
            ->where('i.id_cliente', $idCliente)
            ->orderByDesc('i.fecha_fin')
            ->select('i.fecha_inicio', 'i.fecha_fin', 'm.nombre_membresia')
            ->first();

        return [
            'vigente' => false,
            'fecha_inicio' => $ultima->fecha_inicio ?? null,
            'fecha_fin' => $ultima->fecha_fin ?? null,
            'nombre_membresia' => $ultima->nombre_membresia ?? null,
            'id_inscripcion' => null,
        ];
    }

    public static function clientePorCodigo(string $codigo): ?object
    {
        $codigo = trim($codigo);
        if ($codigo === '') {
            return null;
        }

        if (!preg_match('/^(?:QF-)?0*(\d+)$/i', $codigo, $matches)) {
            return null;
        }

        $id = (int) $matches[1];
        if ($id <= 0) {
            return null;
        }

        return DB::table('tbl_clientes as c')
            ->join('tbl_usuarios as u', 'u.id', '=', 'c.id_usuario')
            ->where('c.id', $id)
            ->select('c.id', 'u.nombre', 'u.apellido', 'u.correo', 'u.estatus')
            ->first();
    }
}
