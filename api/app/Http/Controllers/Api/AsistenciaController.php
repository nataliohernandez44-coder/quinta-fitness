<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\VigenciaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AsistenciaController extends Controller
{
    public function index()
    {
        $accesos = DB::table('tbl_accesos_gym as a')
            ->join('tbl_clientes as c', 'a.id_cliente', '=', 'c.id')
            ->join('tbl_usuarios as u', 'c.id_usuario', '=', 'u.id')
            ->select(
                'a.id',
                'a.id_cliente',
                'a.fecha_hora_ingreso',
                'a.fecha_hora_salida',
                'a.acceso_permitido',
                'a.motivo_rechazo',
                'u.nombre',
                'u.apellido',
                'u.correo'
            )
            ->orderByDesc('a.id')
            ->get()
            ->map(function ($acceso) {
                $vigencia = VigenciaService::resumen($acceso->id_cliente);
                $acceso->vigente = $vigencia['vigente'];
                $acceso->fecha_vencimiento = $vigencia['fecha_fin'];
                $acceso->nombre_membresia = $vigencia['nombre_membresia'];
                return $acceso;
            });

        return response()->json([
            'success' => true,
            'accesos' => $accesos,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'tipo' => 'nullable|in:auto,entrada,salida',
        ]);

        if ($request->input('tipo') === 'salida') {
            return $this->salida($request);
        }

        if ($request->input('tipo') === 'entrada') {
            return $this->entrada($request);
        }

        return $this->escanear($request);
    }

    public function escanear(Request $request)
    {
        $resolved = $this->resolverCliente($request);
        if (!is_object($resolved) || $resolved instanceof \Illuminate\Http\JsonResponse) {
            return $resolved;
        }
        $cliente = $resolved;

        $abierta = $this->entradaAbierta($cliente->id);
        $vigencia = VigenciaService::resumen($cliente->id);
        $codigoBarras = sprintf('QF-%06d', $cliente->id);

        if ($abierta) {
            DB::table('tbl_accesos_gym')
                ->where('id', $abierta->id)
                ->update(['fecha_hora_salida' => now()]);

            return response()->json([
                'success' => true,
                'movimiento' => 'salida',
                'acceso_permitido' => true,
                'motivo_rechazo' => null,
                'message' => 'Salida registrada correctamente',
                'socio' => $cliente->nombre . ' ' . $cliente->apellido,
                'id_cliente' => $cliente->id,
                'codigo_barras' => $codigoBarras,
                'nombre_membresia' => $vigencia['nombre_membresia'],
                'fecha_vencimiento' => $vigencia['fecha_fin'],
                'vigente' => $vigencia['vigente'],
                'id' => $abierta->id,
            ]);
        }

        $activo = (int) $cliente->estatus === 1;
        $permitido = $activo && $vigencia['vigente'];
        $motivo = null;

        if (!$activo) {
            $motivo = 'Usuario inactivo';
        } elseif (!$vigencia['vigente']) {
            $motivo = $vigencia['fecha_fin']
                ? 'Membresía vencida el ' . $vigencia['fecha_fin']
                : 'Sin membresía registrada';
        }

        $id = DB::table('tbl_accesos_gym')->insertGetId([
            'id_cliente' => $cliente->id,
            'acceso_permitido' => $permitido ? 1 : 0,
            'motivo_rechazo' => $motivo,
        ]);

        return response()->json([
            'success' => true,
            'movimiento' => 'entrada',
            'acceso_permitido' => $permitido,
            'motivo_rechazo' => $motivo,
            'message' => $permitido
                ? 'Entrada registrada. Vigente hasta el ' . $vigencia['fecha_fin']
                : 'Acceso denegado (RN-01): ' . $motivo,
            'socio' => $cliente->nombre . ' ' . $cliente->apellido,
            'id_cliente' => $cliente->id,
            'codigo_barras' => $codigoBarras,
            'nombre_membresia' => $vigencia['nombre_membresia'],
            'fecha_vencimiento' => $vigencia['fecha_fin'],
            'vigente' => $vigencia['vigente'],
            'id' => $id,
        ], $permitido ? 201 : 200);
    }

    public function entrada(Request $request)
    {
        $resolved = $this->resolverCliente($request);
        if (!is_object($resolved) || $resolved instanceof \Illuminate\Http\JsonResponse) {
            return $resolved;
        }
        $cliente = $resolved;

        $abierta = $this->entradaAbierta($cliente->id);
        if ($abierta) {
            return response()->json([
                'success' => false,
                'message' => 'Ya tiene una entrada abierta desde ' . $abierta->fecha_hora_ingreso,
                'socio' => $cliente->nombre . ' ' . $cliente->apellido,
                'id_cliente' => $cliente->id,
            ], 409);
        }

        $vigencia = VigenciaService::resumen($cliente->id);
        $activo = (int) $cliente->estatus === 1;
        $permitido = $activo && $vigencia['vigente'];
        $motivo = null;

        if (!$activo) {
            $motivo = 'Usuario inactivo';
        } elseif (!$vigencia['vigente']) {
            $motivo = $vigencia['fecha_fin']
                ? 'Membresía vencida el ' . $vigencia['fecha_fin']
                : 'Sin membresía registrada';
        }

        $id = DB::table('tbl_accesos_gym')->insertGetId([
            'id_cliente' => $cliente->id,
            'acceso_permitido' => $permitido ? 1 : 0,
            'motivo_rechazo' => $motivo,
        ]);

        return response()->json([
            'success' => true,
            'acceso_permitido' => $permitido,
            'motivo_rechazo' => $motivo,
            'message' => $permitido
                ? 'Entrada registrada. Vigente hasta el ' . $vigencia['fecha_fin']
                : 'Entrada denegada: ' . $motivo,
            'socio' => $cliente->nombre . ' ' . $cliente->apellido,
            'id_cliente' => $cliente->id,
            'nombre_membresia' => $vigencia['nombre_membresia'],
            'fecha_vencimiento' => $vigencia['fecha_fin'],
            'id' => $id,
        ], $permitido ? 201 : 200);
    }

    public function salida(Request $request)
    {
        $resolved = $this->resolverCliente($request);
        if (!is_object($resolved) || $resolved instanceof \Illuminate\Http\JsonResponse) {
            return $resolved;
        }
        $cliente = $resolved;

        $abierta = $this->entradaAbierta($cliente->id);
        if (!$abierta) {
            return response()->json([
                'success' => false,
                'message' => 'No hay una entrada abierta para registrar la salida',
                'socio' => $cliente->nombre . ' ' . $cliente->apellido,
                'id_cliente' => $cliente->id,
            ], 409);
        }

        DB::table('tbl_accesos_gym')
            ->where('id', $abierta->id)
            ->update(['fecha_hora_salida' => now()]);

        return response()->json([
            'success' => true,
            'message' => 'Salida registrada',
            'socio' => $cliente->nombre . ' ' . $cliente->apellido,
            'id_cliente' => $cliente->id,
            'id' => $abierta->id,
        ]);
    }

    public function destroy($id)
    {
        $borrado = DB::table('tbl_accesos_gym')->where('id', $id)->delete();
        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Acceso no encontrado'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Acceso eliminado']);
    }

    private function resolverCliente(Request $request)
    {
        $request->validate([
            'codigo' => 'required_without:id_cliente|nullable|string|max:20',
            'id_cliente' => 'required_without:codigo|nullable|integer|min:1',
        ], [
            'codigo.required_without' => 'Debes proporcionar el código o id_cliente del socio.',
            'id_cliente.required_without' => 'Debes proporcionar el id_cliente o código del socio.',
        ]);

        $codigo = trim((string) ($request->filled('codigo') ? $request->input('codigo') : $request->input('id_cliente')));
        $cliente = VigenciaService::clientePorCodigo($codigo);

        if (!$cliente) {
            return response()->json([
                'success' => false,
                'message' => 'No existe un socio con ese código',
            ], 404);
        }

        return $cliente;
    }

    private function entradaAbierta(int $idCliente): ?object
    {
        return DB::table('tbl_accesos_gym')
            ->where('id_cliente', $idCliente)
            ->where('acceso_permitido', 1)
            ->whereNull('fecha_hora_salida')
            ->orderByDesc('id')
            ->first();
    }
}
