/**
 * Canonical asset configuration for EXAMAGEDDON.
 * Every visual and audio slot is populated with its generated asset file path.
 */
export const ASSETS = {
  images: {
    player_idle: { label: 'Player Idle Sprite', category: 'Player Animation', src: './assets/images/player/player_idle.png', frames: 1, frameWidth: 0, frameHeight: 0, fps: 8 },
    player_move_left: { label: 'Player Move Left Sprite', category: 'Player Animation', src: './assets/images/player/player_move_left.png', frames: 1, frameWidth: 0, frameHeight: 0, fps: 10 },
    player_move_right: { label: 'Player Move Right Sprite', category: 'Player Animation', src: './assets/images/player/player_move_right.png', frames: 1, frameWidth: 0, frameHeight: 0, fps: 10 },
    player_catch: { label: 'Player Catch Pose', category: 'Player Animation', src: './assets/images/player/player_catch.png', frames: 1, frameWidth: 0, frameHeight: 0, fps: 12 },
    player_hit: { label: 'Player Hit Pose', category: 'Player Animation', src: './assets/images/player/player_hit.png', frames: 1, frameWidth: 0, frameHeight: 0, fps: 12 },

    obj_golden_exam: { label: 'Golden Exam Paper (+100)', category: 'Positive Object', src: './assets/images/objects/obj_golden_exam.png' },
    obj_pencil: { label: 'Pencil (+20)', category: 'Positive Object', src: './assets/images/objects/obj_pencil.png' },
    obj_notebook: { label: 'Notebook (+30)', category: 'Positive Object', src: './assets/images/objects/obj_notebook.png' },
    obj_calculator: { label: 'Calculator (+40)', category: 'Positive Object', src: './assets/images/objects/obj_calculator.png' },
    obj_study_notes: { label: 'Study Notes (+50)', category: 'Positive Object', src: './assets/images/objects/obj_study_notes.png' },
    obj_perfect_badge: { label: 'Perfect Score Badge (+150)', category: 'Positive Object', src: './assets/images/objects/obj_perfect_badge.png' },

    obj_failed_exam: { label: 'Failed Exam Paper (-1 Life)', category: 'Negative Object', src: './assets/images/objects/obj_failed_exam.png' },
    obj_homework_stack: { label: 'Homework Stack (-1 Life)', category: 'Negative Object', src: './assets/images/objects/obj_homework_stack.png' },
    obj_broken_alarm: { label: 'Broken Alarm Clock (-1 Life)', category: 'Negative Object', src: './assets/images/objects/obj_broken_alarm.png' },
    obj_red_warning: { label: 'Red Warning Paper (-1 Life)', category: 'Negative Object', src: './assets/images/objects/obj_red_warning.png' },
    obj_unexpected_exam: { label: 'Unexpected Exam (-1 Life)', category: 'Negative Object', src: './assets/images/objects/obj_unexpected_exam.png' },

    bg_gameplay: { label: 'Gameplay Background', category: 'Background', src: './assets/images/bg_gameplay.png' },
    bg_menu: { label: 'Main Menu Background', category: 'Background', src: './assets/images/bg_menu.png' },
    ui_life_full: { label: 'Life Icon (Full)', category: 'UI Asset', src: './assets/images/ui/ui_life_full.png' },
    ui_life_empty: { label: 'Life Icon (Empty)', category: 'UI Asset', src: './assets/images/ui/ui_life_empty.png' },
    ui_button_primary: { label: 'Primary Arcade Button', category: 'UI Asset', src: './assets/images/ui/ui_button_primary.png' },
    ui_button_secondary: { label: 'Secondary Arcade Button', category: 'UI Asset', src: './assets/images/ui/ui_button_secondary.png' },
    ui_score_badge: { label: 'Score Indicator Badge', category: 'UI Asset', src: './assets/images/ui/ui_score_badge.png' },
    ui_gameover_banner: { label: 'Game Over Crest', category: 'UI Asset', src: './assets/images/ui/ui_gameover_banner.png' },

    fx_sparkle: { label: 'Catch Sparkle Effect', category: 'Visual Effect', src: './assets/images/fx/fx_sparkle.png' },
    fx_hit_burst: { label: 'Hazard Hit Burst Effect', category: 'Visual Effect', src: './assets/images/fx/fx_hit_burst.png' }
  },
  audio: {
    bgm: { label: 'Background Music', category: 'Audio', src: './assets/audio/bgm.wav', loop: true },
    catch: { label: 'Catch Sound Effect', category: 'Audio', src: './assets/audio/catch.wav', loop: false },
    negative_hit: { label: 'Negative Collision Sound Effect', category: 'Audio', src: './assets/audio/negative_hit.wav', loop: false },
    game_over: { label: 'Game Over Sound Effect', category: 'Audio', src: './assets/audio/game_over.wav', loop: false },
    ui_click: { label: 'UI Button Click Sound Effect', category: 'Audio', src: './assets/audio/ui_click.wav', loop: false }
  }
};

export const DEFAULT_ASSET_SLOTS = ASSETS;
