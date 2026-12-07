<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RutinaController extends Controller
{
    public function index()
    {
        $rutinas = DB::table('tbl_rutinas as r')
            ->join('tbl_clientes as c', 'c.id', '=', 'r.id_cliente')
            ->join('tbl_usuarios as us', 'us.id', '=', 'c.id_usuario')
            ->join('tbl_entrenadores as e', 'e.id', '=', 'r.id_entrenador')
            ->join('tbl_usuarios as ue', 'ue.id', '=', 'e.id_usuario')
            ->select(
                'r.id',
                'r.id_cliente',
                'r.id_entrenador',
                'r.nombre_rutina',
                'r.fecha_asignacion',
                'r.fecha_vencimiento',
                'us.nombre as socio_nombre',
                'us.apellido as socio_apellido',
                'ue.nombre as entrenador_nombre',
                'ue.apellido as entrenador_apellido'
            )
            ->orderByDesc('r.id')
            ->get();

        $detalles = DB::table('tbl_rutina_detalle as d')
            ->join('tbl_ejercicios as e', 'e.id', '=', 'd.id_ejercicio')
            ->whereIn('d.id_rutina', $rutinas->pluck('id')->all() ?: [0])
            ->select(
                'd.id',
                'd.id_rutina',
                'd.id_ejercicio',
                'd.series',
                'd.repeticiones',
                'd.peso_sugerido',
                'e.nombre_ejercicio',
                'e.grupo_muscular'
            )
            ->orderBy('d.id')
            ->get()
            ->groupBy('id_rutina');

        $rutinas->transform(function ($rutina) use ($detalles) {
            $rutina->detalles = array_values(($detalles[$rutina->id] ?? collect())->all());
            return $rutina;
        });

        return response()->json(['success' => true, 'rutinas' => $rutinas]);
    }

    public function store(Request $request)
    {
        $data = $this->validar($request);

        $id = DB::transaction(function () use ($data) {
            $idRutina = DB::table('tbl_rutinas')->insertGetId([
                'id_cliente' => $data['id_cliente'],
                'id_entrenador' => $data['id_entrenador'],
                'nombre_rutina' => $data['nombre_rutina'],
                'fecha_asignacion' => $data['fecha_asignacion'],
                'fecha_vencimiento' => $data['fecha_vencimiento'] ?? null,
            ]);
            $this->guardarDetalles($idRutina, $data['detalles']);
            return $idRutina;
        });

        return response()->json(['success' => true, 'message' => 'Rutina registrada', 'id' => $id], 201);
    }

    public function update(Request $request, $id)
    {
        if (!DB::table('tbl_rutinas')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Rutina no encontrada'], 404);
        }

        $data = $this->validar($request);

        DB::transaction(function () use ($data, $id) {
            DB::table('tbl_rutinas')->where('id', $id)->update([
                'id_cliente' => $data['id_cliente'],
                'id_entrenador' => $data['id_entrenador'],
                'nombre_rutina' => $data['nombre_rutina'],
                'fecha_asignacion' => $data['fecha_asignacion'],
                'fecha_vencimiento' => $data['fecha_vencimiento'] ?? null,
            ]);
            DB::table('tbl_rutina_detalle')->where('id_rutina', $id)->delete();
            $this->guardarDetalles($id, $data['detalles']);
        });

        return response()->json(['success' => true, 'message' => 'Rutina actualizada']);
    }

    public function destroy($id)
    {
        $borrado = DB::table('tbl_rutinas')->where('id', $id)->delete();
        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Rutina no encontrada'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Rutina eliminada']);
    }

    public function detalles($id)
    {
        if (!DB::table('tbl_rutinas')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Rutina no encontrada'], 404);
        }

        $detalles = DB::table('tbl_rutina_detalle as d')
            ->join('tbl_ejercicios as e', 'e.id', '=', 'd.id_ejercicio')
            ->where('d.id_rutina', $id)
            ->select(
                'd.id',
                'd.id_rutina',
                'd.id_ejercicio',
                'd.series',
                'd.repeticiones',
                'd.peso_sugerido',
                'e.nombre_ejercicio',
                'e.grupo_muscular'
            )
            ->orderBy('d.id')
            ->get();

        return response()->json(['success' => true, 'detalles' => $detalles]);
    }

    public function agregarDetalle(Request $request, $id)
    {
        if (!DB::table('tbl_rutinas')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Rutina no encontrada'], 404);
        }

        $data = $request->validate([
            'id_ejercicio' => 'required|integer|exists:tbl_ejercicios,id',
            'series' => 'required|integer|min:1|max:20',
            'repeticiones' => 'required|integer|min:1|max:100',
            'peso_sugerido' => 'nullable|string|max:50',
        ]);

        $detalleId = DB::table('tbl_rutina_detalle')->insertGetId([
            'id_rutina' => $id,
            'id_ejercicio' => $data['id_ejercicio'],
            'series' => $data['series'],
            'repeticiones' => $data['repeticiones'],
            'peso_sugerido' => $data['peso_sugerido'] ?? null,
        ]);

        return response()->json(['success' => true, 'message' => 'Ejercicio agregado a la rutina', 'id' => $detalleId], 201);
    }

    public function actualizarDetalle(Request $request, $id)
    {
        if (!DB::table('tbl_rutina_detalle')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Detalle de rutina no encontrado'], 404);
        }

        $data = $request->validate([
            'id_ejercicio' => 'required|integer|exists:tbl_ejercicios,id',
            'series' => 'required|integer|min:1|max:20',
            'repeticiones' => 'required|integer|min:1|max:100',
            'peso_sugerido' => 'nullable|string|max:50',
        ]);

        DB::table('tbl_rutina_detalle')->where('id', $id)->update($data);

        return response()->json(['success' => true, 'message' => 'Detalle de rutina actualizado']);
    }

    public function eliminarDetalle($id)
    {
        $borrado = DB::table('tbl_rutina_detalle')->where('id', $id)->delete();
        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Detalle de rutina no encontrado'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Detalle de rutina eliminado']);
    }

    private function validar(Request $request): array
    {
        $data = $request->validate([
            'id_cliente' => 'required|integer|exists:tbl_clientes,id',
            'id_entrenador' => 'required|integer|exists:tbl_entrenadores,id',
            'nombre_rutina' => 'required|string|max:100',
            'fecha_asignacion' => 'required|date',
            'fecha_vencimiento' => 'nullable|date|after_or_equal:fecha_asignacion',
            'detalles' => 'required|array|min:1',
            'detalles.*.id_ejercicio' => 'required|integer|exists:tbl_ejercicios,id',
            'detalles.*.series' => 'required|integer|min:1|max:20',
            'detalles.*.repeticiones' => 'required|integer|min:1|max:100',
            'detalles.*.peso_sugerido' => 'nullable|string|max:50',
        ]);

        return $data;
    }

    private function guardarDetalles(int $idRutina, array $detalles): void
    {
        foreach ($detalles as $detalle) {
            DB::table('tbl_rutina_detalle')->insert([
                'id_rutina' => $idRutina,
                'id_ejercicio' => $detalle['id_ejercicio'],
                'series' => $detalle['series'],
                'repeticiones' => $detalle['repeticiones'],
                'peso_sugerido' => $detalle['peso_sugerido'] ?? null,
            ]);
        }
    }
}
