<?php

use App\Http\Controllers\SitemapController;
use Illuminate\Support\Facades\Route;

// Keep routes cacheable for Laravel production optimization.
Route::view('/', 'welcome');
Route::get('/sitemap.xml', SitemapController::class);
