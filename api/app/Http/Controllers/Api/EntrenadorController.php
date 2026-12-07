<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class EntrenadorController extends Controller
{
    public function index()
    {
        $entrenadores = DB::table('tbl_entrenadores as e')
            ->join('tbl_usuarios as u', 'u.id', '=', 'e.id_usuario')
            ->select(
                'e.id',
                'e.id_usuario',
                'e.especialidad',
                'e.horario_laboral',
                'u.nombre',
                'u.apellido',
                'u.correo',
                'u.telefono',
                'u.estatus'
            )
            ->orderBy('u.nombre')
            ->get();

        return response()->json(['success' => true, 'entrenadores' => $entrenadores]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'correo' => 'required|email|unique:tbl_usuarios,correo',
            'telefono' => 'nullable|string|max:20',
            'password' => 'nullable|string|min:6',
            'especialidad' => 'nullable|string|max:100',
            'horario_laboral' => 'nullable|string|max:100',
        ]);

        $rol = DB::table('tbl_roles')->where('nombre_rol', 'Entrenador')->value('id');
        if (!$rol) {
            return response()->json(['success' => false, 'message' => 'No existe el rol Entrenador'], 500);
        }

        $id = DB::transaction(function () use ($request, $rol) {
            $idUsuario = DB::table('tbl_usuarios')->insertGetId([
                'nombre' => $request->nombre,
                'apellido' => $request->apellido,
                'correo' => $request->correo,
                'password' => Hash::make($request->filled('password') ? $request->password : '123456'),
                'telefono' => $request->telefono,
                'id_rol' => $rol,
                'estatus' => 1,
            ]);

            return DB::table('tbl_entrenadores')->insertGetId([
                'id_usuario' => $idUsuario,
                'especialidad' => $request->especialidad,
                'horario_laboral' => $request->horario_laboral,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Entrenador registrado',
            'id' => $id,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $entrenador = DB::table('tbl_entrenadores')->where('id', $id)->first();
        if (!$entrenador) {
            return response()->json(['success' => false, 'message' => 'Entrenador no encontrado'], 404);
        }

        $request->validate([
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'correo' => 'required|email|unique:tbl_usuarios,correo,' . $entrenador->id_usuario,
            'telefono' => 'nullable|string|max:20',
            'password' => 'nullable|string|min:6',
            'especialidad' => 'nullable|string|max:100',
            'horario_laboral' => 'nullable|string|max:100',
            'estatus' => 'nullable|integer|in:0,1',
        ]);

        DB::transaction(function () use ($request, $entrenador, $id) {
            $usuario = [
                'nombre' => $request->nombre,
                'apellido' => $request->apellido,
                'correo' => $request->correo,
                'telefono' => $request->telefono,
                'estatus' => $request->estatus ?? 1,
            ];
            if ($request->filled('password')) {
                $usuario['password'] = Hash::make($request->password);
            }

            DB::table('tbl_usuarios')->where('id', $entrenador->id_usuario)->update($usuario);
            DB::table('tbl_entrenadores')->where('id', $id)->update([
                'especialidad' => $request->especialidad,
                'horario_laboral' => $request->horario_laboral,
            ]);
        });

        return response()->json(['success' => true, 'message' => 'Entrenador actualizado']);
    }

    public function destroy($id)
    {
        $entrenador = DB::table('tbl_entrenadores')->where('id', $id)->first();
        if (!$entrenador) {
            return response()->json(['success' => false, 'message' => 'Entrenador no encontrado'], 404);
        }

        if (DB::table('tbl_clases_grupales')->where('id_entrenador', $id)->exists()
            || DB::table('tbl_rutinas')->where('id_entrenador', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'El entrenador tiene clases o rutinas asignadas',
            ], 409);
        }

        try {
            DB::transaction(function () use ($entrenador, $id) {
                DB::table('tbl_entrenadores')->where('id', $id)->delete();
                DB::table('tbl_usuarios')->where('id', $entrenador->id_usuario)->delete();
            });
        } catch (QueryException $e) {
            return response()->json([
                'success' => false,
                'message' => 'No se puede eliminar porque tiene registros relacionados',
            ], 409);
        }

        return response()->json(['success' => true, 'message' => 'Entrenador eliminado']);
    }
}
