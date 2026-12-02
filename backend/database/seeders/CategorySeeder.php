<?php
namespace Database\Seeders;
use App\Models\Category;use Illuminate\Database\Seeder;
class CategorySeeder extends Seeder {public function run():void{foreach(['Konser Musik','Seminar','Workshop','Festival','Pameran','Kompetisi','Kegiatan Komunitas','Lainnya'] as $name)Category::firstOrCreate(['slug'=>\Illuminate\Support\Str::slug($name)],['name'=>$name,'is_active'=>true]);}}
