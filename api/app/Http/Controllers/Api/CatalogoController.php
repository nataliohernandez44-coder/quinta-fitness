<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CatalogoController extends Controller
{
    private const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

    public function roles()
    {
        return response()->json([
            'success' => true,
            'roles' => DB::table('tbl_roles')->orderBy('id')->get(),
        ]);
    }

    public function guardarRol(Request $request)
    {
        $data = $request->validate([
            'nombre_rol' => 'required|string|max:50|unique:tbl_roles,nombre_rol',
            'descripcion' => 'nullable|string|max:255',
        ]);

        $id = DB::table('tbl_roles')->insertGetId($data);

        return response()->json(['success' => true, 'message' => 'Rol registrado', 'id' => $id], 201);
    }

    public function actualizarRol(Request $request, $id)
    {
        if (!DB::table('tbl_roles')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Rol no encontrado'], 404);
        }

        $data = $request->validate([
            'nombre_rol' => 'required|string|max:50|unique:tbl_roles,nombre_rol,' . $id,
            'descripcion' => 'nullable|string|max:255',
        ]);

        DB::table('tbl_roles')->where('id', $id)->update($data);

        return response()->json(['success' => true, 'message' => 'Rol actualizado']);
    }

    public function eliminarRol($id)
    {
        if (DB::table('tbl_usuarios')->where('id_rol', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'El rol tiene usuarios asignados',
            ], 409);
        }

        return $this->eliminar('tbl_roles', $id, 'Rol');
    }

    public function resumen()
    {
        $hoy = Carbon::today()->toDateString();
        $desde = Carbon::today()->subDays(6)->toDateString();

        $vigentes = DB::table('tbl_inscripciones')
            ->whereDate('fecha_inicio', '<=', $hoy)
            ->whereDate('fecha_fin', '>=', $hoy)
            ->distinct()
            ->count('id_cliente');

        $serie = DB::table('tbl_accesos_gym')
            ->whereDate('fecha_hora_ingreso', '>=', $desde)
            ->selectRaw('DATE(fecha_hora_ingreso) as dia')
            ->selectRaw('SUM(acceso_permitido = 1) as entradas')
            ->selectRaw('SUM(acceso_permitido = 0) as denegados')
            ->selectRaw('SUM(fecha_hora_salida IS NOT NULL) as salidas')
            ->groupBy(DB::raw('DATE(fecha_hora_ingreso)'))
            ->orderBy('dia')
            ->get();

        return response()->json([
            'success' => true,
            'resumen' => [
                'socios' => DB::table('tbl_clientes')->count(),
                'vigentes' => $vigentes,
                'pagos' => DB::table('tbl_pagos')->count(),
                'clases' => DB::table('tbl_clases_grupales')->count(),
                'dentro' => DB::table('tbl_accesos_gym')
                    ->where('acceso_permitido', 1)
                    ->whereNull('fecha_hora_salida')
                    ->count(),
                'serie' => $serie,
            ],
        ]);
    }

    public function disciplinas()
    {
        return response()->json([
            'success' => true,
            'disciplinas' => DB::table('tbl_disciplinas')->orderBy('nombre_disciplina')->get(),
        ]);
    }

    public function guardarDisciplina(Request $request)
    {
        $data = $request->validate([
            'nombre_disciplina' => 'required|string|max:100',
            'descripcion' => 'nullable|string',
        ]);

        $id = DB::table('tbl_disciplinas')->insertGetId($data);

        return response()->json(['success' => true, 'message' => 'Disciplina registrada', 'id' => $id], 201);
    }

    public function actualizarDisciplina(Request $request, $id)
    {
        $data = $request->validate([
            'nombre_disciplina' => 'required|string|max:100',
            'descripcion' => 'nullable|string',
        ]);

        $ok = DB::table('tbl_disciplinas')->where('id', $id)->update($data);
        if (!$ok && !DB::table('tbl_disciplinas')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Disciplina no encontrada'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Disciplina actualizada']);
    }

    public function eliminarDisciplina($id)
    {
        if (DB::table('tbl_clases_grupales')->where('id_disciplina', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'La disciplina tiene clases grupales asociadas',
            ], 409);
        }

        return $this->eliminar('tbl_disciplinas', $id, 'Disciplina');
    }

    public function horarios()
    {
        return response()->json([
            'success' => true,
            'horarios' => DB::table('tbl_horarios')->orderBy('dia_semana')->orderBy('hora_inicio')->get(),
        ]);
    }

    public function guardarHorario(Request $request)
    {
        $data = $this->validarHorario($request);
        $id = DB::table('tbl_horarios')->insertGetId($data);

        return response()->json(['success' => true, 'message' => 'Horario registrado', 'id' => $id], 201);
    }

    public function actualizarHorario(Request $request, $id)
    {
        $data = $this->validarHorario($request);
        $ok = DB::table('tbl_horarios')->where('id', $id)->update($data);
        if (!$ok && !DB::table('tbl_horarios')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Horario no encontrado'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Horario actualizado']);
    }

    public function eliminarHorario($id)
    {
        if (DB::table('tbl_clases_grupales')->where('id_horario', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'El horario está asignado a una clase grupal',
            ], 409);
        }

        return $this->eliminar('tbl_horarios', $id, 'Horario');
    }

    public function ejercicios()
    {
        return response()->json([
            'success' => true,
            'ejercicios' => DB::table('tbl_ejercicios')->orderBy('nombre_ejercicio')->get(),
        ]);
    }

    public function guardarEjercicio(Request $request)
    {
        $data = $this->validarEjercicio($request);
        $id = DB::table('tbl_ejercicios')->insertGetId($data);

        return response()->json(['success' => true, 'message' => 'Ejercicio registrado', 'id' => $id], 201);
    }

    public function actualizarEjercicio(Request $request, $id)
    {
        $data = $this->validarEjercicio($request);
        $ok = DB::table('tbl_ejercicios')->where('id', $id)->update($data);
        if (!$ok && !DB::table('tbl_ejercicios')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Ejercicio no encontrado'], 404);
        }

        return response()->json(['success' => true, 'message' => 'Ejercicio actualizado']);
    }

    public function eliminarEjercicio($id)
    {
        if (DB::table('tbl_rutina_detalle')->where('id_ejercicio', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'El ejercicio está usado en una rutina',
            ], 409);
        }

        return $this->eliminar('tbl_ejercicios', $id, 'Ejercicio');
    }

    private function validarHorario(Request $request): array
    {
        $data = $request->validate([
            'dia_semana' => 'required|in:' . implode(',', self::DIAS),
            'hora_inicio' => 'required|date_format:H:i',
            'hora_fin' => 'required|date_format:H:i',
        ]);

        if ($data['hora_fin'] <= $data['hora_inicio']) {
            abort(response()->json([
                'success' => false,
                'message' => 'La hora fin debe ser posterior a la hora de inicio',
            ], 422));
        }

        return $data;
    }

    private function validarEjercicio(Request $request): array
    {
        return $request->validate([
            'nombre_ejercicio' => 'required|string|max:100',
            'grupo_muscular' => 'nullable|string|max:50',
            'descripcion_tecnica' => 'nullable|string',
            'url_video' => 'nullable|string|max:255',
        ]);
    }

    private function eliminar(string $tabla, $id, string $nombre)
    {
        try {
            $borrado = DB::table($tabla)->where('id', $id)->delete();
        } catch (QueryException $e) {
            return response()->json([
                'success' => false,
                'message' => 'No se puede eliminar porque tiene registros relacionados',
            ], 409);
        }

        if (!$borrado) {
            return response()->json(['success' => false, 'message' => $nombre . ' no encontrado'], 404);
        }

        return response()->json(['success' => true, 'message' => $nombre . ' eliminado']);
    }
}
