<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('test:verify-al', function (\App\Services\AdaptiveLearningService $service) {
    $tests = [
        [
            'id' => 'AL-01',
            'phase' => 'Module Quiz',
            'username' => 'test_al01',
            'inputs' => 'Age: 9, Grade: 3, Pre: 4/15',
            'expected' => 'Easy',
            'fn' => function ($u) use ($service) {
                return $service->getModuleDifficulty($u?->age ?? 9, 3, $u?->preTestScore ?? 4);
            }
        ],
        [
            'id' => 'AL-02',
            'phase' => 'Module Quiz',
            'username' => 'test_al02',
            'inputs' => 'Age: 14, Grade: 8, Pre: 8/15',
            'expected' => 'Medium',
            'fn' => function ($u) use ($service) {
                return $service->getModuleDifficulty($u?->age ?? 14, 8, $u?->preTestScore ?? 8);
            }
        ],
        [
            'id' => 'AL-03',
            'phase' => 'Module Quiz',
            'username' => 'test_al03',
            'inputs' => 'Age: 18, Grade: 12, Pre: 13/15',
            'expected' => 'Hard',
            'fn' => function ($u) use ($service) {
                return $service->getModuleDifficulty($u?->age ?? 18, 12, $u?->preTestScore ?? 13);
            }
        ],
        [
            'id' => 'AL-04',
            'phase' => 'Final Exam',
            'username' => 'test_al06',
            'inputs' => 'Pre: 14/15, Mod Avg: 5/5',
            'expected' => 'Hard',
            'fn' => function ($u) use ($service) {
                return $service->getFinalExamDifficulty($u?->age ?? 14, 8, $u?->preTestScore ?? 14, 5, 5, 5, 5);
            }
        ],
        [
            'id' => 'AL-05',
            'phase' => 'Final Exam',
            'username' => 'test_al07',
            'inputs' => 'Pre: 4/15, Mod Avg: 5/5',
            'expected' => 'Medium',
            'fn' => function ($u) use ($service) {
                return $service->getFinalExamDifficulty($u?->age ?? 10, 5, $u?->preTestScore ?? 4, 5, 5, 5, 5);
            }
        ],
        [
            'id' => 'AL-06',
            'phase' => 'Final Exam',
            'username' => 'test_al08',
            'inputs' => 'Pre: 14/15, Mod Avg: 1/5',
            'expected' => 'Easy',
            'fn' => function ($u) use ($service) {
                return $service->getFinalExamDifficulty($u?->age ?? 10, 5, $u?->preTestScore ?? 14, 1, 1, 1, 1);
            }
        ],
    ];

    $headers = ['Test ID', 'Phase', 'Account', 'Inputs', 'Expected', 'Observed', 'Match'];
    $rows = [];

    foreach ($tests as $t) {
        $user = null;
        try {
            $user = \App\Models\User::where('username', $t['username'])->first();
        } catch (\Throwable $e) {
            // Local DB not connected
        }
        $observed = $t['fn']($user);
        $match = ($observed === $t['expected']) ? 'YES' : 'NO';
        $rows[] = [
            $t['id'],
            $t['phase'],
            $t['username'] . ($user ? ' (Active)' : ''),
            $t['inputs'],
            $t['expected'],
            $observed,
            $match
        ];
    }

    $this->table($headers, $rows);
})->purpose('Verify Adaptive Learning difficulty classification test accounts');

Artisan::command('images:optimize-uploads {--max-width=1600} {--quality=80} {--dry-run} {--prune}', function (\App\Services\ImageOptimizationService $optimizer) {
    $maxWidth = max(320, (int) $this->option('max-width'));
    $quality = max(40, min(95, (int) $this->option('quality')));
    $dryRun = (bool) $this->option('dry-run');
    $prune = (bool) $this->option('prune');

    if (!$optimizer->supportsWebp()) {
        $this->error('PHP GD with WebP support is required to optimize uploads.');
        return 1;
    }

    $uploadsRoot = \Illuminate\Support\Facades\Storage::disk('public')->path('uploads');
    if (!is_dir($uploadsRoot)) {
        $this->info("No uploads directory found at {$uploadsRoot}. Nothing to optimize.");
        return 0;
    }

    $this->info(($dryRun ? '[DRY RUN] ' : '') . "Scanning {$uploadsRoot} (maxWidth={$maxWidth}px, quality={$quality}, prune=" . ($prune ? 'yes' : 'no') . ')...');

    $iterator = new \RecursiveIteratorIterator(
        new \RecursiveDirectoryIterator($uploadsRoot, \FilesystemIterator::SKIP_DOTS)
    );

    $files = [];
    foreach ($iterator as $fileInfo) {
        if (!$fileInfo->isFile()) {
            continue;
        }
        $ext = strtolower($fileInfo->getExtension());
        if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            $files[] = $fileInfo->getPathname();
        }
    }

    if (empty($files)) {
        $this->info('No JPEG/PNG/WebP uploads found.');
        return 0;
    }

    $publicRoot = rtrim(str_replace('\\', '/', \Illuminate\Support\Facades\Storage::disk('public')->path('')), '/');
    $rows = [];
    $totalBefore = 0;
    $totalAfter = 0;
    $optimizedCount = 0;
    $dbUpdates = 0;

    foreach ($files as $absolutePath) {
        $result = $optimizer->optimizeExistingFile($absolutePath, $maxWidth, $quality, $dryRun, $prune);
        $oldRel = ltrim(str_replace($publicRoot, '', str_replace('\\', '/', $result['old_path'])), '/');
        $newRel = ltrim(str_replace($publicRoot, '', str_replace('\\', '/', $result['new_path'])), '/');

        $totalBefore += $result['old_bytes'];
        $totalAfter += $result['new_bytes'];

        if ($result['status'] !== 'optimized') {
            continue;
        }

        $optimizedCount++;
        $updatedHere = 0;

        if ($result['converted'] && $oldRel !== $newRel && !$dryRun) {
            // Update CarouselImage URLs
            \App\Models\CarouselImage::where('imageUrl', 'like', '%' . $oldRel)->get()->each(function ($item) use ($oldRel, $newRel, &$updatedHere) {
                $item->imageUrl = str_replace($oldRel, $newRel, $item->imageUrl);
                $item->save();
                $updatedHere++;
            });

            // Update BlogPost cover image URLs
            \App\Models\BlogPost::where('imageUrl', 'like', '%' . $oldRel)->get()->each(function ($post) use ($oldRel, $newRel, &$updatedHere) {
                $post->imageUrl = str_replace($oldRel, $newRel, $post->imageUrl);
                $post->save();
                $updatedHere++;
            });

            // Update BlogPost embedded HTML content URLs if any
            \App\Models\BlogPost::where('content', 'like', '%' . $oldRel . '%')->get()->each(function ($post) use ($oldRel, $newRel, &$updatedHere) {
                $post->content = str_replace($oldRel, $newRel, $post->content);
                $post->save();
                $updatedHere++;
            });

            // Update User avatar URLs if any
            \App\Models\User::where('avatar', 'like', '%' . $oldRel)->get()->each(function ($user) use ($oldRel, $newRel, &$updatedHere) {
                $user->avatar = str_replace($oldRel, $newRel, $user->avatar);
                $user->save();
                $updatedHere++;
            });
        }

        $dbUpdates += $updatedHere;
        $savedPct = $result['old_bytes'] > 0
            ? round((1 - ($result['new_bytes'] / $result['old_bytes'])) * 100, 1) . '%'
            : '0%';

        $rows[] = [
            basename($oldRel) . ($result['converted'] ? ' -> ' . basename($newRel) : ''),
            round($result['old_bytes'] / 1024, 1) . ' KB',
            round($result['new_bytes'] / 1024, 1) . ' KB',
            '-' . $savedPct,
            $updatedHere,
        ];
    }

    if (!$dryRun && $optimizedCount > 0) {
        \Illuminate\Support\Facades\Cache::forget('carousel_images_active');
    }

    if (!empty($rows)) {
        $this->table(['File', 'Before', 'After', 'Saved', 'DB Rows'], $rows);
    }

    $savedMb = round(($totalBefore - $totalAfter) / 1048576, 2);
    $this->info("Scanned " . count($files) . " image(s). Optimized {$optimizedCount}, updated {$dbUpdates} DB reference(s), saved {$savedMb} MB.");
    if (!$prune && $optimizedCount > 0 && !$dryRun) {
        $this->comment('Original JPG/PNG files were kept on disk as zero-404 fallbacks. Pass --prune if you want to remove old originals later.');
    }

    return 0;
})->purpose('Resize and WebP-compress uploaded images in storage/app/public/uploads and update DB references');

Artisan::command('content:restore-bfp-articles', function () {
    $author = \App\Models\User::where('role', 'admin')->orderBy('id')->first()
        ?? \App\Models\User::orderBy('id')->first();

    if (!$author) {
        $this->error('No user found in the database to assign as article author.');
        return 1;
    }

    $articles = [
        [
            'title' => '𝐅𝐢𝐫𝐞 𝐒𝐚𝐟𝐞𝐭𝐲 𝐓𝐢𝐩𝐬 𝐨𝐟 𝐭𝐡𝐞 𝐃𝐚𝐲',
            'excerpt' => '𝐅𝐢𝐫𝐞 𝐒𝐚𝐟𝐞𝐭𝐲 𝐓𝐢𝐩𝐬 𝐨𝐟 𝐭𝐡𝐞 𝐃𝐚𝐲',
            'content' => "Fire safety at school means knowing how to prevent fires and what to do if one happens. Everyone should help keep classrooms, hallways, and exits free of clutter and flammable things, and make sure fire alarms and extinguishers work properly.\nStudents and staff should learn where the exits are and practice fire drills so they know how to leave the building calmly and safely when the alarm rings. It’s also important to avoid playing with matches or lighters and to follow school rules about fire hazards.\nBy paying attention, practicing drills, and staying calm, the whole school community can stay safer in case of a fire.",
            'imageUrl' => '/images/articles/bfp-fire-safety-tips-school.jpg',
            'category' => 'adult',
        ],
        [
            'title' => '𝐍𝐞𝐰 𝐘𝐞𝐚𝐫 𝐅𝐢𝐫𝐞 𝐒𝐚𝐟𝐞𝐭𝐲 𝐑𝐞𝐦𝐢𝐧𝐝𝐞𝐫',
            'excerpt' => '𝐍𝐞𝐰 𝐘𝐞𝐚𝐫 𝐅𝐢𝐫𝐞 𝐒𝐚𝐟𝐞𝐭𝐲 𝐑𝐞𝐦𝐢𝐧𝐝𝐞𝐫',
            'content' => "As we celebrate the New Year, let’s keep everyone safe:\n- Obey all laws regarding the use of fireworks\n- Never allow children to hold or play with fireworks\n- Keep a bucket of water and/or hose nearby\n- Do not attempt to re-light a firecracker that does immediately fire\n- Soak used and unused fireworks in water before throwing them away\nCelebrate smart., Celebrate safe!\nA safe New Year is a happy New Year! 🎉",
            'imageUrl' => '/images/articles/bfp-new-year-fire-safety-reminder.jpg',
            'category' => 'adult',
        ],
        [
            'title' => '𝐅𝐢𝐫𝐞 𝐒𝐚𝐟𝐞𝐭𝐲 𝐓𝐢𝐩s 𝐨𝐟 𝐭𝐡𝐞 𝐃𝐚𝐲',
            'excerpt' => '𝐅𝐢𝐫𝐞 𝐒𝐚𝐟𝐞𝐭𝐲 𝐓𝐢𝐩s 𝐨𝐟 𝐭𝐡𝐞 𝐃𝐚𝐲',
            'content' => 'To minimize risks while celebrating New Year, stay sober or designate a driver, avoid fireworks and guns by leaving them to professionals, steer clear of crowded or poorly lit areas, and keep emergency contacts handy on your phone.',
            'imageUrl' => '/images/articles/bfp-fire-safety-tips-new-year.jpg',
            'category' => 'adult',
        ],
        [
            'title' => 'PUBLIC REMINDER',
            'excerpt' => 'PUBLIC REMINDER',
            'content' => "📢 PUBLIC REMINDER – 𝐑𝐄𝐏𝐔𝐁𝐋𝐈𝐂 𝐀𝐂𝐓 𝐍𝐎. 𝟕𝟏𝟖𝟑\n(Act Regulating the Sale, Manufacture, Distribution, and Use of Firecrackers and Other Pyrotechnic Devices)\nIn line with Republic Act No. 7183, the manufacture, sale, distribution, and use of firecrackers and other pyrotechnic devices in the Philippines is regulated to promote public safety and order.\n🔥 Important Reminders for the Public:\n✅ Only licensed manufacturers are allowed to make, sell, or distribute firecrackers and pyrotechnic devices.\n❌ Unauthorized production, sale, distribution, or use of prohibited or unlicensed firecrackers is unlawful and dangerous.\n⚖️ Violations can result in penalties, which may include fines, imprisonment, and confiscation of illegal products.\n👮‍♂️ If you have information about illegal activities involving firecrackers or unsafe pyrotechnic devices, please contact your local authorities immediately.\nLet’s work together to keep our community safe and responsible, especially during holidays and celebrations. 🎇",
            'imageUrl' => '/images/articles/bfp-public-reminder-ra7183.jpg',
            'category' => 'adult',
        ],
        [
            'title' => 'Mga bawal na paputok',
            'excerpt' => 'Mga bawal na paputok',
            'content' => 'TINGNAN: Narito ang listahan ng mga ipinagbabawal na uri ng paputok, alinsunod sa Republic Act No. 7183. Paalala mula sa Bureau of Fire Protection CALABARZON na maging responsable sa pagdiriwang ng Bagong Taon at sundin ang mga alituntunin upang maiwasan ang anumang sunog at iba pang aksidente.',
            'imageUrl' => '/images/articles/bfp-mga-bawal-na-paputok.jpg',
            'category' => 'adult',
        ],
        [
            'title' => 'BFP Uniform Endorsement Ban: Upholding Public Service Integrity',
            'excerpt' => 'PAALALA: Mahigpit na ipinagbabawal ang paggamit ng uniporme o anumang pagkakakilanlan ng Bureau of Fire Protection sa pag-eendorso ng mga produkto o brand lalo na sa mga social media platform.',
            'content' => "𝗔𝗻𝗴 𝗻𝗮𝘀𝗮𝗯𝗶𝗻𝗴 𝗴𝗮𝘄𝗮𝗶𝗻 𝗮𝘆 𝗽𝗮𝗴𝗹𝗮𝗯𝗮𝗴 𝘀𝗮 𝗥𝗲𝗽𝘂𝗯𝗹𝗶𝗰 𝗔𝗰𝘁 𝗡𝗼. 𝟲𝟳𝟭𝟯 𝗼 𝗮𝗻𝗴 𝗖𝗼𝗱𝗲 𝗼𝗳 𝗖𝗼𝗻𝗱𝘂𝗰𝘁 𝗮𝗻𝗱 𝗘𝘁𝗵𝗶𝗰𝗮𝗹 𝗦𝘁𝗮𝗻𝗱𝗮𝗿𝗱𝘀 𝗳𝗼𝗿 𝗣𝘂𝗯𝗹𝗶𝗰 𝗢𝗳𝗳𝗶𝗰𝗶𝗮𝗹𝘀 𝗮𝗻𝗱 𝗘𝗺𝗽𝗹𝗼𝘆𝗲𝗲𝘀 𝗮𝘁 𝗶𝘁𝗶𝗻𝘂𝘁𝘂𝗿𝗶𝗻𝗴 𝗻𝗮 𝗖𝗼𝗻𝗱𝘂𝗰𝘁 𝗣𝗿𝗲𝗷𝘂𝗱𝗶𝗰𝗶𝗮𝗹 𝘁𝗼 𝘁𝗵𝗲 𝗕𝗲𝘀𝘁 𝗜𝗻𝘁𝗲𝗿𝗲𝘀𝘁 𝗼𝗳 𝘁𝗵𝗲 𝗦𝗲𝗿𝘃𝗶𝗰𝗲 𝗻𝗮 𝗺𝗮𝘆 𝗸𝗮𝘂𝗸𝘂𝗹𝗮𝗻𝗴 𝗮𝗱𝗺𝗶𝗻𝗶𝘀𝘁𝗿𝗮𝘁𝗶𝗯𝗼𝗻𝗴 𝗽𝗮𝗻𝗮𝗻𝗮𝗴𝘂𝘁𝗮𝗻.\nInaanyayahan ang lahat na sumunod sa umiiral na mga batas at panuntunan upang mapanatili ang integridad at propesyonalismo ng serbisyo publiko.",
            'imageUrl' => '/images/articles/bfp-uniform-endorsement-ban.jpg',
            'category' => 'adult',
        ],
    ];

    $nextOrder = ((int) \App\Models\BlogPost::max('order')) + 1;
    $rows = [];
    $restored = 0;

    foreach ($articles as $data) {
        $existing = \App\Models\BlogPost::where('title', $data['title'])->first();
        if ($existing) {
            $rows[] = [$existing->id, $existing->title, 'Already exists (skipped)'];
            continue;
        }

        $post = \App\Models\BlogPost::create([
            'title' => $data['title'],
            'excerpt' => $data['excerpt'],
            'content' => $data['content'],
            'imageUrl' => $data['imageUrl'],
            'category' => $data['category'],
            'authorId' => $author->id,
            'isPublished' => true,
            'order' => $nextOrder++,
        ]);

        $restored++;
        $rows[] = [$post->id, $post->title, 'Restored'];
    }

    \App\Models\BlogPost::clearCache();
    $this->table(['ID', 'Title', 'Status'], $rows);
    $this->info("Done! Restored {$restored} article(s). Total published articles: " . \App\Models\BlogPost::where('isPublished', true)->count());

    return 0;
})->purpose('Safely restore the 6 BFP Sta. Cruz adult articles without touching existing posts');

