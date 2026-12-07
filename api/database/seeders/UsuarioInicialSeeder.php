<?php

namespace Database\Seeders;

use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UsuarioInicialSeeder extends Seeder
{
    public function run(): void
    {
        $rol = Rol::firstOrCreate(
            ['nombre_rol' => 'Administrador'],
            ['descripcion' => 'Acceso total al sistema']
        );

        Usuario::updateOrCreate(
            ['correo' => 'admin@quintafitness.com'],
            [
                'nombre'         => 'Natalio',
                'apellido'       => 'Hernandez',
                'password'       => Hash::make('123456'),
                'telefono'       => '4890000000',
                'id_rol'         => $rol->id,
                'estatus'        => 1,
                'fecha_registro' => date('Y-m-d'),
            ]
        );
    }
}