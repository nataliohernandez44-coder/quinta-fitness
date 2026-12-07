<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\VigenciaService;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClaseController extends Controller
{
    public function index()
    {
        $hoy = Carbon::today()->toDateString();

        $clases = DB::table('tbl_clases_grupales as c')
            ->join('tbl_disciplinas as d', 'd.id', '=', 'c.id_disciplina')
            ->join('tbl_entrenadores as e', 'e.id', '=', 'c.id_entrenador')
            ->join('tbl_usuarios as u', 'u.id', '=', 'e.id_usuario')
            ->join('tbl_horarios as h', 'h.id', '=', 'c.id_horario')
            ->select(
                'c.id',
                'c.id_disciplina',
                'c.id_entrenador',
                'c.id_horario',
                'c.cupo_maximo',
                'd.nombre_disciplina',
                'u.nombre as entrenador_nombre',
                'u.apellido as entrenador_apellido',
                'h.dia_semana',
                'h.hora_inicio',
                'h.hora_fin'
            )
            ->selectSub(function ($query) use ($hoy) {
                $query->from('tbl_asistencias_clases as a')
                    ->whereColumn('a.id_clase', 'c.id')
                    ->whereDate('a.fecha_asistencia', $hoy)
                    ->selectRaw('count(*)');
            }, 'ocupados_hoy')
            ->orderByDesc('c.id')
            ->get();

        return response()->json(['success' => true, 'clases' => $clases]);
    }

    public function store(Request $request)
    {
        $data = $this->validar($request);
        $id = DB::table('tbl_clases_grupales')->insertGetId($data);

        return response()->json([
            'success' => true,
            'message' => 'Clase grupal registrada',
            'id' => $id,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        if (!DB::table('tbl_clases_grupales')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Clase no encontrada'], 404);
        }

        DB::table('tbl_clases_grupales')->where('id', $id)->update($this->validar($request));

        return response()->json(['success' => true, 'message' => 'Clase actualizada']);
    }

    public function destroy($id)
    {
        try {
            $borrado = DB::table('tbl_clases_grupales')->where('id', $id)->delete();
        } catch (QueryException $e) {
            return response()->json([
                'success' => false,
                'message' => 'No se puede eliminar la clase porque tiene registros relacionados',
            ], 409);
        }

        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Clase no encontrada'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Clase eliminada']);
    }

    public function asistencias()
    {
        $asistencias = DB::table('tbl_asistencias_clases as a')
            ->join('tbl_clases_grupales as c', 'c.id', '=', 'a.id_clase')
            ->join('tbl_disciplinas as d', 'd.id', '=', 'c.id_disciplina')
            ->join('tbl_horarios as h', 'h.id', '=', 'c.id_horario')
            ->join('tbl_clientes as cl', 'cl.id', '=', 'a.id_cliente')
            ->join('tbl_usuarios as u', 'u.id', '=', 'cl.id_usuario')
            ->select(
                'a.id',
                'a.id_clase',
                'a.id_cliente',
                'a.fecha_asistencia',
                'd.nombre_disciplina',
                'h.dia_semana',
                'h.hora_inicio',
                'h.hora_fin',
                'c.cupo_maximo',
                'u.nombre',
                'u.apellido'
            )
            ->orderByDesc('a.fecha_asistencia')
            ->orderByDesc('a.id')
            ->get();

        return response()->json(['success' => true, 'asistencias' => $asistencias]);
    }

    public function registrarAsistencia(Request $request, $id)
    {
        $request->validate([
            'codigo' => 'required|string|max:20',
            'fecha_asistencia' => 'nullable|date',
        ]);

        $clase = DB::table('tbl_clases_grupales')->where('id', $id)->first();
        if (!$clase) {
            return response()->json(['success' => false, 'message' => 'Clase no encontrada'], 404);
        }

        $cliente = VigenciaService::clientePorCodigo($request->codigo);
        if (!$cliente) {
            return response()->json(['success' => false, 'message' => 'No existe un socio con ese código'], 404);
        }

        $vigencia = VigenciaService::resumen($cliente->id);
        if ((int) $cliente->estatus !== 1 || !$vigencia['vigente']) {
            return response()->json([
                'success' => false,
                'message' => 'El socio no tiene membresía vigente',
            ], 422);
        }

        $fecha = $request->fecha_asistencia
            ? Carbon::parse($request->fecha_asistencia)->toDateString()
            : Carbon::today()->toDateString();

        $yaRegistrado = DB::table('tbl_asistencias_clases')
            ->where('id_clase', $id)
            ->where('id_cliente', $cliente->id)
            ->whereDate('fecha_asistencia', $fecha)
            ->exists();

        if ($yaRegistrado) {
            return response()->json([
                'success' => false,
                'message' => 'Ese socio ya tiene asistencia en esta clase para la fecha indicada',
            ], 409);
        }

        $ocupados = DB::table('tbl_asistencias_clases')
            ->where('id_clase', $id)
            ->whereDate('fecha_asistencia', $fecha)
            ->count();

        if ($ocupados >= (int) $clase->cupo_maximo) {
            return response()->json([
                'success' => false,
                'message' => 'Cupo lleno (' . $ocupados . '/' . $clase->cupo_maximo . ')',
            ], 409);
        }

        $idAsistencia = DB::table('tbl_asistencias_clases')->insertGetId([
            'id_clase' => $id,
            'id_cliente' => $cliente->id,
            'fecha_asistencia' => $fecha,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Asistencia registrada (' . ($ocupados + 1) . '/' . $clase->cupo_maximo . ')',
            'id' => $idAsistencia,
            'socio' => $cliente->nombre . ' ' . $cliente->apellido,
        ], 201);
    }

    public function eliminarAsistencia($id)
    {
        $borrado = DB::table('tbl_asistencias_clases')->where('id', $id)->delete();
        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Asistencia no encontrada'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Asistencia eliminada']);
    }

    private function validar(Request $request): array
    {
        return $request->validate([
            'id_disciplina' => 'required|integer|exists:tbl_disciplinas,id',
            'id_entrenador' => 'required|integer|exists:tbl_entrenadores,id',
            'id_horario' => 'required|integer|exists:tbl_horarios,id',
            'cupo_maximo' => 'required|integer|min:1|max:200',
        ]);
    }
}
