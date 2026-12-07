<?php

namespace App\Http\Controllers;

use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'correo'   => 'required|email',
            'password' => 'required|string',
        ]);

        $usuario = Usuario::with('rol')
            ->where('correo', $request->correo)
            ->first();

        $almacenada = $usuario ? (string) $usuario->getRawOriginal('password') : '';

        if (!$usuario || (int) $usuario->estatus !== 1 || !$this->contrasenaValida($request->password, $almacenada)) {
            return response()->json([
                'success' => false,
                'error'   => 'Credenciales incorrectas o cuenta inactiva',
            ], 401);
        }

        if (!$this->esBcrypt($almacenada) || Hash::needsRehash($almacenada)) {
            $usuario->password = $request->password;
            $usuario->save();
        }

        $nombreRol = $usuario->rol ? $usuario->rol->nombre_rol : null;

        return response()->json([
            'success' => true,
            'rol'     => $nombreRol,
            'usuario' => [
                'id'       => $usuario->id,
                'nombre'   => $usuario->nombre,
                'apellido' => $usuario->apellido,
                'correo'   => $usuario->correo,
                'id_rol'   => $usuario->id_rol,
            ],
        ], 200);
    }

    private function esBcrypt(string $hash): bool
    {
        return $hash !== '' && (Hash::info($hash)['algoName'] ?? null) === 'bcrypt';
    }

    private function contrasenaValida(string $plana, string $almacenada): bool
    {
        if ($almacenada === '') {
            return false;
        }

        if ($this->esBcrypt($almacenada)) {
            return Hash::check($plana, $almacenada);
        }

        return hash_equals($almacenada, $plana);
    }
}