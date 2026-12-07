<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Rol extends Model
{
    protected $table = 'tbl_roles';
    public $timestamps = false;

    protected $fillable = [
        'nombre_rol',
        'descripcion',
    ];
}