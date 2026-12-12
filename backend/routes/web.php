<?php

use Illuminate\Support\Facades\Route;

// Keep this route cacheable for Laravel production optimization.
Route::view('/', 'welcome');
