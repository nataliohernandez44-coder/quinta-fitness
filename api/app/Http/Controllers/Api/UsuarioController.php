<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UsuarioController extends Controller
{
    public function index()
    {
        $usuarios = DB::table('tbl_usuarios as u')
            ->join('tbl_roles as r', 'r.id', '=', 'u.id_rol')
            ->select(
                'u.id',
                'u.nombre',
                'u.apellido',
                'u.correo',
                'u.telefono',
                'u.id_rol',
                'r.nombre_rol',
                'u.estatus',
                'u.fecha_registro'
            )
            ->orderByDesc('u.id')
            ->get();

        return response()->json([
            'success' => true,
            'usuarios' => $usuarios,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'correo' => 'required|email|max:150|unique:tbl_usuarios,correo',
            'password' => 'nullable|string|min:6',
            'telefono' => 'nullable|string|max:20',
            'id_rol' => 'required|integer|exists:tbl_roles,id',
            'estatus' => 'nullable|integer|in:0,1',
        ]);

        $id = DB::table('tbl_usuarios')->insertGetId([
            'nombre' => $data['nombre'],
            'apellido' => $data['apellido'],
            'correo' => $data['correo'],
            'password' => Hash::make($request->filled('password') ? $data['password'] : '123456'),
            'telefono' => $data['telefono'] ?? null,
            'id_rol' => $data['id_rol'],
            'estatus' => $data['estatus'] ?? 1,
            'fecha_registro' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Usuario registrado correctamente',
            'id' => $id,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        if (!DB::table('tbl_usuarios')->where('id', $id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Usuario no encontrado'], 404);
        }

        $data = $request->validate([
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'correo' => 'required|email|max:150|unique:tbl_usuarios,correo,' . $id,
            'password' => 'nullable|string|min:6',
            'telefono' => 'nullable|string|max:20',
            'id_rol' => 'required|integer|exists:tbl_roles,id',
            'estatus' => 'nullable|integer|in:0,1',
        ]);

        $update = [
            'nombre' => $data['nombre'],
            'apellido' => $data['apellido'],
            'correo' => $data['correo'],
            'telefono' => $data['telefono'] ?? null,
            'id_rol' => $data['id_rol'],
            'estatus' => $data['estatus'] ?? 1,
        ];

        if ($request->filled('password')) {
            $update['password'] = Hash::make($data['password']);
        }

        DB::table('tbl_usuarios')->where('id', $id)->update($update);

        return response()->json([
            'success' => true,
            'message' => 'Usuario actualizado correctamente',
        ]);
    }

    public function destroy($id)
    {
        if (DB::table('tbl_clientes')->where('id_usuario', $id)->exists()
            || DB::table('tbl_entrenadores')->where('id_usuario', $id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'El usuario está vinculado a un socio o entrenador; elimínalo desde su módulo',
            ], 409);
        }

        try {
            $borrado = DB::table('tbl_usuarios')->where('id', $id)->delete();
        } catch (QueryException $e) {
            return response()->json([
                'success' => false,
                'message' => 'No se puede eliminar el usuario porque tiene registros relacionados',
            ], 409);
        }

        if (!$borrado) {
            return response()->json(['success' => false, 'message' => 'Usuario no encontrado'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Usuario eliminado correctamente',
        ]);
    }
}
