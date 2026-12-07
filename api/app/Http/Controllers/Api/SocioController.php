<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\VigenciaService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SocioController extends Controller
{
    public function index()
    {
        $socios = DB::table('tbl_clientes as c')
            ->join('tbl_usuarios as u', 'c.id_usuario', '=', 'u.id')
            ->select(
                'c.id',
                'c.id_usuario',
                'u.nombre',
                'u.apellido',
                'u.correo',
                'u.telefono',
                'u.estatus',
                'u.fecha_registro',
                'c.fecha_nacimiento',
                'c.genero',
                'c.telefono_emergencia',
                'c.contacto_emergencia'
            )
            ->orderByDesc('c.id')
            ->get()
            ->map(fn ($socio) => $this->conVigencia($socio));

        return response()->json([
            'success' => true,
            'socios' => $socios,
        ]);
    }

    public function buscar(Request $request)
    {
        $q = trim((string) $request->query('q', ''));
        if ($q === '') {
            return response()->json(['success' => true, 'socios' => []]);
        }

        $socios = DB::table('tbl_clientes as c')
            ->join('tbl_usuarios as u', 'c.id_usuario', '=', 'u.id')
            ->select(
                'c.id',
                'u.nombre',
                'u.apellido',
                'u.correo',
                'u.telefono',
                'u.estatus'
            )
            ->where(function ($consulta) use ($q) {
                $consulta->where('u.nombre', 'like', '%' . $q . '%')
                    ->orWhere('u.apellido', 'like', '%' . $q . '%')
                    ->orWhere('u.correo', 'like', '%' . $q . '%');
                if (ctype_digit($q)) {
                    $consulta->orWhere('c.id', (int) $q);
                }
            })
            ->orderBy('u.nombre')
            ->limit(15)
            ->get()
            ->map(fn ($socio) => $this->conVigencia($socio));

        return response()->json(['success' => true, 'socios' => $socios]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'correo' => 'required|email|unique:tbl_usuarios,correo',
            'telefono' => 'nullable|string|max:20',
            'fecha_nacimiento' => 'nullable|date',
            'genero' => 'nullable|string|max:20',
            'telefono_emergencia' => 'nullable|string|max:20',
            'contacto_emergencia' => 'nullable|string|max:100',
            'password' => 'nullable|string|min:6',
            'id_membresia' => 'required|integer|exists:tbl_membresias,id',
            'metodo_pago' => 'required|in:Efectivo,Tarjeta de Crédito,Tarjeta de Débito,Transferencia',
            'fecha_inicio' => 'nullable|date',
        ]);

        $rolCliente = DB::table('tbl_roles')->where('nombre_rol', 'Socio')->value('id');
        if (!$rolCliente) {
            return response()->json(['success' => false, 'message' => 'No existe el rol Socio'], 500);
        }

        $idCliente = DB::transaction(function () use ($request, $rolCliente) {
            $membresia = DB::table('tbl_membresias')->where('id', $request->id_membresia)->first();
            $inicio = $request->fecha_inicio ? Carbon::parse($request->fecha_inicio) : Carbon::today();
            $fin = $inicio->copy()->addDays((int) $membresia->duracion_dias);

            $idUsuario = DB::table('tbl_usuarios')->insertGetId([
                'nombre' => $request->nombre,
                'apellido' => $request->apellido,
                'correo' => $request->correo,
                'password' => Hash::make($request->filled('password') ? $request->password : '123456'),
                'telefono' => $request->telefono,
                'id_rol' => $rolCliente,
                'estatus' => 1,
                'fecha_registro' => now(),
            ]);

            $idCliente = DB::table('tbl_clientes')->insertGetId([
                'id_usuario' => $idUsuario,
                'fecha_nacimiento' => $request->fecha_nacimiento,
                'genero' => $request->genero,
                'telefono_emergencia' => $request->telefono_emergencia,
                'contacto_emergencia' => $request->contacto_emergencia,
            ]);

            $idInscripcion = DB::table('tbl_inscripciones')->insertGetId([
                'id_cliente' => $idCliente,
                'id_membresia' => $membresia->id,
                'fecha_inicio' => $inicio->toDateString(),
                'fecha_fin' => $fin->toDateString(),
                'monto_pagado' => $membresia->costo,
            ]);

            DB::table('tbl_pagos')->insert([
                'id_inscripcion' => $idInscripcion,
                'monto' => $membresia->costo,
                'metodo_pago' => $request->metodo_pago,
            ]);

            return $idCliente;
        });

        return response()->json([
            'success' => true,
            'message' => 'Socio, inscripción y pago registrados',
            'id' => $idCliente,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $cliente = DB::table('tbl_clientes')->where('id', $id)->first();
        if (!$cliente) {
            return response()->json(['success' => false, 'error' => 'Socio no encontrado'], 404);
        }

        $request->validate([
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'correo' => 'required|email|unique:tbl_usuarios,correo,' . $cliente->id_usuario,
            'password' => 'nullable|string|min:6',
        ]);

        DB::transaction(function () use ($request, $cliente, $id) {
            $datosUsuario = [
                'nombre' => $request->nombre,
                'apellido' => $request->apellido,
                'correo' => $request->correo,
                'telefono' => $request->telefono,
                'estatus' => $request->estatus ?? 1,
            ];

            if ($request->filled('password')) {
                $datosUsuario['password'] = Hash::make($request->password);
            }

            DB::table('tbl_usuarios')
                ->where('id', $cliente->id_usuario)
                ->update($datosUsuario);

            DB::table('tbl_clientes')
                ->where('id', $id)
                ->update([
                    'fecha_nacimiento' => $request->fecha_nacimiento,
                    'genero' => $request->genero,
                    'telefono_emergencia' => $request->telefono_emergencia,
                    'contacto_emergencia' => $request->contacto_emergencia,
                ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Socio actualizado correctamente',
        ]);
    }

    public function destroy($id)
    {
        $cliente = DB::table('tbl_clientes')->where('id', $id)->first();
        if (!$cliente) {
            return response()->json(['success' => false, 'error' => 'Socio no encontrado'], 404);
        }

        DB::transaction(function () use ($cliente, $id) {
            DB::table('tbl_clientes')->where('id', $id)->delete();
            DB::table('tbl_usuarios')->where('id', $cliente->id_usuario)->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Socio eliminado correctamente',
        ]);
    }

    private function conVigencia(object $socio): object
    {
        foreach (VigenciaService::resumen($socio->id) as $campo => $valor) {
            $socio->{$campo} = $valor;
        }

        return $socio;
    }
}