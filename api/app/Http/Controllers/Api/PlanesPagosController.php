<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlanesPagosController extends Controller
{
    // --- MEMBRESÍAS (PLANES) ---
    public function indexMembresias()
    {
        $membresias = DB::table('tbl_membresias')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'membresias' => $membresias
        ]);
    }

    public function storeMembresia(Request $request)
    {
        $request->validate([
            'nombre_membresia' => 'required|string|max:100',
            'duracion_dias'    => 'required|integer|min:1',
            'costo'            => 'required|numeric|min:0',
            'descripcion'      => 'nullable|string',
        ]);

        $id = DB::table('tbl_membresias')->insertGetId([
            'nombre_membresia' => $request->nombre_membresia,
            'duracion_dias'    => $request->duracion_dias,
            'costo'            => $request->costo,
            'descripcion'      => $request->descripcion,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Membresía creada correctamente',
            'id'      => $id
        ], 201);
    }

    public function updateMembresia(Request $request, $id)
    {
        $request->validate([
            'nombre_membresia' => 'required|string|max:100',
            'duracion_dias'    => 'required|integer|min:1',
            'costo'            => 'required|numeric|min:0',
            'descripcion'      => 'nullable|string',
        ]);

        DB::table('tbl_membresias')
            ->where('id', $id)
            ->update([
                'nombre_membresia' => $request->nombre_membresia,
                'duracion_dias'    => $request->duracion_dias,
                'costo'            => $request->costo,
                'descripcion'      => $request->descripcion,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Membresía actualizada correctamente'
        ]);
    }

    public function destroyMembresia($id)
    {
        DB::table('tbl_membresias')->where('id', $id)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Membresía eliminada correctamente'
        ]);
    }

    // --- PAGOS E INSCRIPCIONES ---
    public function indexPagos()
    {
        $pagos = DB::table('tbl_pagos as p')
            ->join('tbl_inscripciones as i', 'p.id_inscripcion', '=', 'i.id')
            ->join('tbl_clientes as c', 'i.id_cliente', '=', 'c.id')
            ->join('tbl_usuarios as u', 'c.id_usuario', '=', 'u.id')
            ->join('tbl_membresias as m', 'i.id_membresia', '=', 'm.id')
            ->select(
                'p.id',
                'p.id_inscripcion',
                'p.fecha_pago',
                'p.monto',
                'p.metodo_pago',
                'i.id_cliente',
                'i.id_membresia',
                'i.fecha_inicio',
                'i.fecha_fin',
                'u.nombre',
                'u.apellido',
                'm.nombre_membresia'
            )
            ->orderBy('p.id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'pagos' => $pagos
        ]);
    }

    public function storePago(Request $request)
    {
        $request->validate([
            'id_cliente'   => 'required|integer|exists:tbl_clientes,id',
            'id_membresia' => 'required|integer|exists:tbl_membresias,id',
            'metodo_pago'  => 'required|in:Efectivo,Tarjeta de Crédito,Tarjeta de Débito,Transferencia',
            'fecha_inicio' => 'nullable|date',
        ]);

        try {
            $idPago = DB::transaction(function () use ($request) {
                $membresia = DB::table('tbl_membresias')
                    ->where('id', $request->id_membresia)
                    ->first();

                $inicio = $request->fecha_inicio
                    ? Carbon::parse($request->fecha_inicio)->startOfDay()
                    : Carbon::today();

                $fin = (clone $inicio)->addDays((int) $membresia->duracion_dias);

                $idInscripcion = DB::table('tbl_inscripciones')->insertGetId([
                    'id_cliente'   => $request->id_cliente,
                    'id_membresia' => $request->id_membresia,
                    'fecha_inicio' => $inicio->toDateString(),
                    'fecha_fin'    => $fin->toDateString(),
                    'monto_pagado' => $membresia->costo,
                ]);

                return DB::table('tbl_pagos')->insertGetId([
                    'id_inscripcion' => $idInscripcion,
                    'monto'          => $membresia->costo,
                    'metodo_pago'    => $request->metodo_pago,
                ]);
            });

            return response()->json([
                'success' => true,
                'message' => 'Pago e inscripción registrados correctamente',
                'id'      => $idPago
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error al registrar el pago',
                'error'   => $e->getMessage()
            ], 500);
        }
    }

    public function updatePago(Request $request, $id)
    {
        if (!DB::table('tbl_pagos')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Pago no encontrado'], 404);
        }

        $data = $request->validate([
            'monto' => 'required|numeric|min:0',
            'metodo_pago' => 'required|in:Efectivo,Tarjeta de Crédito,Tarjeta de Débito,Transferencia',
        ]);

        DB::table('tbl_pagos')->where('id', $id)->update($data);

        return response()->json(['success' => true, 'message' => 'Pago actualizado correctamente']);
    }

    public function destroyPago($id)
    {
        $borrado = DB::table('tbl_pagos')->where('id', $id)->delete();
        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Pago no encontrado'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Pago eliminado correctamente']);
    }

    // --- INSCRIPCIONES ---
    public function indexInscripciones()
    {
        $hoy = Carbon::today()->toDateString();

        $inscripciones = DB::table('tbl_inscripciones as i')
            ->join('tbl_clientes as c', 'c.id', '=', 'i.id_cliente')
            ->join('tbl_usuarios as u', 'u.id', '=', 'c.id_usuario')
            ->join('tbl_membresias as m', 'm.id', '=', 'i.id_membresia')
            ->select(
                'i.id',
                'i.id_cliente',
                'i.id_membresia',
                'i.fecha_inicio',
                'i.fecha_fin',
                'i.monto_pagado',
                'u.nombre',
                'u.apellido',
                'm.nombre_membresia'
            )
            ->orderByDesc('i.id')
            ->get()
            ->map(function ($item) use ($hoy) {
                $item->vigente = $item->fecha_inicio <= $hoy && $item->fecha_fin >= $hoy;
                return $item;
            });

        return response()->json([
            'success' => true,
            'inscripciones' => $inscripciones,
        ]);
    }

    public function storeInscripcion(Request $request)
    {
        $data = $request->validate([
            'id_cliente' => 'required|integer|exists:tbl_clientes,id',
            'id_membresia' => 'required|integer|exists:tbl_membresias,id',
            'fecha_inicio' => 'required|date',
            'fecha_fin' => 'nullable|date|after_or_equal:fecha_inicio',
            'monto_pagado' => 'nullable|numeric|min:0',
        ]);

        $membresia = DB::table('tbl_membresias')->where('id', $data['id_membresia'])->first();
        $inicio = Carbon::parse($data['fecha_inicio']);
        $fin = !empty($data['fecha_fin'])
            ? Carbon::parse($data['fecha_fin'])
            : $inicio->copy()->addDays((int) $membresia->duracion_dias);

        $id = DB::table('tbl_inscripciones')->insertGetId([
            'id_cliente' => $data['id_cliente'],
            'id_membresia' => $data['id_membresia'],
            'fecha_inicio' => $inicio->toDateString(),
            'fecha_fin' => $fin->toDateString(),
            'monto_pagado' => $data['monto_pagado'] ?? $membresia->costo,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Inscripción registrada correctamente',
            'id' => $id,
        ], 201);
    }

    public function updateInscripcion(Request $request, $id)
    {
        if (!DB::table('tbl_inscripciones')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Inscripción no encontrada'], 404);
        }

        $data = $request->validate([
            'id_cliente' => 'required|integer|exists:tbl_clientes,id',
            'id_membresia' => 'required|integer|exists:tbl_membresias,id',
            'fecha_inicio' => 'required|date',
            'fecha_fin' => 'required|date|after_or_equal:fecha_inicio',
            'monto_pagado' => 'required|numeric|min:0',
        ]);

        DB::table('tbl_inscripciones')->where('id', $id)->update($data);

        return response()->json(['success' => true, 'message' => 'Inscripción actualizada correctamente']);
    }

    public function destroyInscripcion($id)
    {
        if (DB::table('tbl_pagos')->where('id_inscripcion', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'La inscripción tiene pagos asociados; elimina primero el pago',
            ], 409);
        }

        $borrado = DB::table('tbl_inscripciones')->where('id', $id)->delete();
        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Inscripción no encontrada'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Inscripción eliminada correctamente']);
    }
}