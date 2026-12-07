<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Api\SocioController;
use App\Http\Controllers\Api\PlanesPagosController;
use App\Http\Controllers\Api\AsistenciaController;
use App\Http\Controllers\Api\CatalogoController;
use App\Http\Controllers\Api\ClaseController;
use App\Http\Controllers\Api\EntrenadorController;
use App\Http\Controllers\Api\RutinaController;
use App\Http\Controllers\Api\UsuarioController;

Route::post('/auth/login', [AuthController::class, 'login']);

Route::get('/roles', [CatalogoController::class, 'roles']);
Route::post('/roles', [CatalogoController::class, 'guardarRol']);
Route::put('/roles/{id}', [CatalogoController::class, 'actualizarRol']);
Route::delete('/roles/{id}', [CatalogoController::class, 'eliminarRol']);
Route::get('/resumen', [CatalogoController::class, 'resumen']);

Route::get('/usuarios', [UsuarioController::class, 'index']);
Route::post('/usuarios', [UsuarioController::class, 'store']);
Route::put('/usuarios/{id}', [UsuarioController::class, 'update']);
Route::delete('/usuarios/{id}', [UsuarioController::class, 'destroy']);

Route::get('/socios', [SocioController::class, 'index']);
Route::get('/socios/buscar', [SocioController::class, 'buscar']);
Route::post('/socios', [SocioController::class, 'store']);
Route::put('/socios/{id}', [SocioController::class, 'update']);
Route::delete('/socios/{id}', [SocioController::class, 'destroy']);

Route::get('/entrenadores', [EntrenadorController::class, 'index']);
Route::post('/entrenadores', [EntrenadorController::class, 'store']);
Route::put('/entrenadores/{id}', [EntrenadorController::class, 'update']);
Route::delete('/entrenadores/{id}', [EntrenadorController::class, 'destroy']);

Route::get('/membresias', [PlanesPagosController::class, 'indexMembresias']);
Route::post('/membresias', [PlanesPagosController::class, 'storeMembresia']);
Route::put('/membresias/{id}', [PlanesPagosController::class, 'updateMembresia']);
Route::delete('/membresias/{id}', [PlanesPagosController::class, 'destroyMembresia']);

Route::get('/inscripciones', [PlanesPagosController::class, 'indexInscripciones']);
Route::post('/inscripciones', [PlanesPagosController::class, 'storeInscripcion']);
Route::put('/inscripciones/{id}', [PlanesPagosController::class, 'updateInscripcion']);
Route::delete('/inscripciones/{id}', [PlanesPagosController::class, 'destroyInscripcion']);

Route::get('/pagos', [PlanesPagosController::class, 'indexPagos']);
Route::post('/pagos', [PlanesPagosController::class, 'storePago']);
Route::put('/pagos/{id}', [PlanesPagosController::class, 'updatePago']);
Route::delete('/pagos/{id}', [PlanesPagosController::class, 'destroyPago']);

Route::get('/asistencias', [AsistenciaController::class, 'index']);
Route::post('/asistencias', [AsistenciaController::class, 'store']);
Route::post('/asistencias/escanear', [AsistenciaController::class, 'escanear']);
Route::post('/asistencias/entrada', [AsistenciaController::class, 'entrada']);
Route::post('/asistencias/salida', [AsistenciaController::class, 'salida']);
Route::delete('/asistencias/{id}', [AsistenciaController::class, 'destroy']);

Route::get('/clases', [ClaseController::class, 'index']);
Route::post('/clases', [ClaseController::class, 'store']);
Route::put('/clases/{id}', [ClaseController::class, 'update']);
Route::delete('/clases/{id}', [ClaseController::class, 'destroy']);
Route::get('/clases/asistencias', [ClaseController::class, 'asistencias']);
Route::post('/clases/{id}/asistencias', [ClaseController::class, 'registrarAsistencia']);
Route::delete('/clases/asistencias/{id}', [ClaseController::class, 'eliminarAsistencia']);

Route::get('/rutinas', [RutinaController::class, 'index']);
Route::post('/rutinas', [RutinaController::class, 'store']);
Route::put('/rutinas/{id}', [RutinaController::class, 'update']);
Route::delete('/rutinas/{id}', [RutinaController::class, 'destroy']);
Route::get('/rutinas/{id}/detalles', [RutinaController::class, 'detalles']);
Route::post('/rutinas/{id}/detalles', [RutinaController::class, 'agregarDetalle']);
Route::put('/rutina-detalles/{id}', [RutinaController::class, 'actualizarDetalle']);
Route::delete('/rutina-detalles/{id}', [RutinaController::class, 'eliminarDetalle']);

Route::get('/disciplinas', [CatalogoController::class, 'disciplinas']);
Route::post('/disciplinas', [CatalogoController::class, 'guardarDisciplina']);
Route::put('/disciplinas/{id}', [CatalogoController::class, 'actualizarDisciplina']);
Route::delete('/disciplinas/{id}', [CatalogoController::class, 'eliminarDisciplina']);

Route::get('/horarios', [CatalogoController::class, 'horarios']);
Route::post('/horarios', [CatalogoController::class, 'guardarHorario']);
Route::put('/horarios/{id}', [CatalogoController::class, 'actualizarHorario']);
Route::delete('/horarios/{id}', [CatalogoController::class, 'eliminarHorario']);

Route::get('/ejercicios', [CatalogoController::class, 'ejercicios']);
Route::post('/ejercicios', [CatalogoController::class, 'guardarEjercicio']);
Route::put('/ejercicios/{id}', [CatalogoController::class, 'actualizarEjercicio']);
Route::delete('/ejercicios/{id}', [CatalogoController::class, 'eliminarEjercicio']);