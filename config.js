/* config.js - Eighth Ember (Act I): bilingual EN/PT-PT system, rebalanced difficulty, 115ms Clair Obscur parry tempos, relics, gear & bosses. */

const LANG_KEY = 'eighth_ember_lang_v1';
let CURRENT_LANG = 'en';
try {
  const savedLang = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
  if (savedLang === 'en' || savedLang === 'pt') CURRENT_LANG = savedLang;
} catch (e) {}

function syncDocumentLang() {
  if (typeof document === 'undefined') return;
  try {
    document.documentElement.lang = CURRENT_LANG === 'pt' ? 'pt-PT' : 'en';
    document.title = CURRENT_LANG === 'pt' ? 'Eighth Ember — Ato I' : 'Eighth Ember — Act I';
  } catch (e) {}
}
syncDocumentLang();

function getLang() {
  return CURRENT_LANG;
}

function setLang(code) {
  CURRENT_LANG = code === 'pt' ? 'pt' : 'en';
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, CURRENT_LANG);
  } catch (e) {}
  syncDocumentLang();
  return CURRENT_LANG;
}

function toggleLang() {
  return setLang(CURRENT_LANG === 'en' ? 'pt' : 'en');
}

const I18N = {
  en: {
    app_title: 'Eighth Ember — Act I',
    act_subtitle: 'ACT I · THE 64-SEAL ALTAR',
    click_advance: 'Click to continue',
    menu_new_run: 'New Run',
    menu_continue: 'Continue Run',
    menu_sanctuary: 'Sanctuary',
    menu_tutorial: 'Tutorial',
    menu_grimoire: 'Grimoire / Relics',
    menu_settings: 'Settings',
    sound_on: 'Sound: ON',
    sound_off: 'Sound: OFF',
    lang_label: 'Language',
    best_record: 'Souls {souls}  ·  Shards {shards}  ·  Best: {best} foes',
    lore_title: 'The Eighth Ember',
    lore_1: 'Seven Embers sustained the realm; all succumbed to the creeping Gloom.',
    lore_2: 'You bear the Eighth Ember into a 64-seal altar — every forged line',
    lore_3: 'unleashes its flame against corrupted wardens before the last spark dies.',
    lore_btn: 'Continue / Skip',
    chars_title: 'CHOOSE ARCHETYPE',
    chars_sub: 'Act I — 3-Stage Campaign (15 Encounters)',
    chars_enter: 'Enter Run',
    chars_locked: 'Available in Act II',
    back: 'Back',
    grimoire_title: 'GRIMOIRE & RELICS',
    settings_title: 'SETTINGS',
    tab_audio: 'Audio',
    tab_video: 'Video & FPS',
    vol_master: 'Master Volume',
    vol_music: 'Music',
    vol_sfx: 'Sound Effects (SFX)',
    sound_btn_off: 'Sound: OFF (Enable)',
    sound_btn_on: 'Sound: ON (Mute)',
    res_label: 'Internal Resolution',
    res_low: 'Low',
    res_med: 'Medium',
    res_high: 'High',
    res_native: 'Native',
    fps_label: 'FPS Cap',
    fps_free: 'Uncapped',
    fps_max_screen: 'Display max',
    fps_target: '{fps} FPS target',
    shadows_label: 'Shadows & Glows',
    shadows_fast_hint: 'Maximum fluidity',
    shadows_full_hint: 'Full effects',
    shadows_fast: 'Optimized (Recommended)',
    shadows_full: 'Full Quality',
    fps_counter_on: 'FPS Counter: ON',
    fps_counter_off: 'FPS Counter: OFF',
    close: 'Close',
    bonfire_title: 'ACT I BONFIRE',
    bonfire_done: 'Stage {stage} cleared · Ember Flask refilled (2/2)',
    bonfire_pick_relic: 'Choose 1 of 3 Passive Relics ({left} remaining)',
    bonfire_rest: 'Rest',
    bonfire_defile: 'Defile',
    bonfire_choose: 'Choose',
    armor_title: 'ARMOR & GEAR',
    tab_weapons: 'Weapons',
    tab_armor: 'Armor',
    tab_talismans: 'Talismans',
    equipped: 'Equipped',
    equip: 'Equip',
    locked: 'Locked',
    boss_drop: 'Boss Drop',
    no_bonus: 'No bonus',
    back_combat: 'Return to Combat',
    confirm_menu_title: 'RETURN TO MENU',
    confirm_menu_msg: 'Return to the main menu? Your current run will be saved.',
    save_exit: 'Save & Exit',
    cancel: 'Cancel',
    dead_title: 'THE EIGHTH EMBER EXTINGUISHED',
    dead_stats: 'Foes felled: {felled}  ·  Souls lost: {lost}',
    dead_banked: 'Banked Souls: {souls}  ·  Ember Shards +{shards}',
    main_menu: 'Main Menu',
    victory_title: 'ACT I COMPLETE',
    victory_sub: 'The Oni Warlord fell before the Eighth Ember.',
    victory_stats: 'Turns: {turns}  ·  Perfect Parries: {parries}  ·  Souls: {souls}',
    victory_relics: 'Relics forged: {count}  ·  Ember Shards +{shards}',
    back_main_menu: 'Return to Main Menu',
    hud_stage: 'Stage {id}/3',
    hud_stage_short: 'S{id}/3',
    hud_foe: 'Foe {n}/{tot}',
    hud_boss: 'BOSS',
    hud_phase2: 'PHASE II',
    hud_weak: 'Weak: {el}',
    hud_resist: 'Res: {el}',
    hud_burn: 'Burning ({s}s)',
    hud_armor: 'Armor',
    hud_menu: 'Menu',
    hud_settings: 'Settings',
    hud_lv: 'Lv {lv}',
    hud_souls: 'Souls {n}',
    hud_ward: 'Ward',
    hud_transmute: 'Transmute',
    hud_transm_cd: 'Transm. {cur}/{need}',
    hud_altar: 'Blood Altar',
    hud_altar_used: 'Altar Used',
    hud_tray_hint: 'Tap, ↻, Right-Click or R to rotate',
    ward_tip: 'Ward: Absorbs 1 failed strike before HP is lost. Gained by clearing Water lines or 100% Perfect Parries.',
    parry_prompt: 'CLICK ARENA or SPACE / F ON FLASH',
    parry_early: 'EARLY!',
    parry_recovering: 'RECOVERING...',
    parry_hit: 'PARRY {k}/{tot}',
    parry_block: 'BLOCK! -{dmg}',
    parry_miss: 'MISSED! -{dmg}',
    parry_counter: 'COUNTER-ATTACK!',
    parry_cancelled: 'COUNTER BROKEN!',
    tempo_slow: 'HEAVY',
    tempo_normal: 'NORMAL',
    tempo_fast: 'FAST',
    tempo_feint: 'FEINT',
    foe_felled: 'FOE FELLED',
    boss_felled: 'BOSS DEFEATED',
    act_victory: 'ACT I VICTORY!',
    no_room: 'NO SPACE!',
    flask_empty: 'FLASK EMPTY',
    flask_full: 'HP FULL',
    flask_blocked: 'BLOCKED IN ATTACK',
    hp_low: 'LOW HP',
    ward_blocked: 'WARD BLOCKED!',
    sac_ward: 'SACRIFICE: -1 WARD',
    sac_hp: 'SACRIFICE: -{dmg} HP',
    transmute_cast: 'TRANSMUTE: {el}',
    gloom_spawned: 'GLOOM SPREADS!',
    chain_cracked: 'CHAIN CRACKED',
    stone_chains_say: 'SOUL SHACKLES!',
    paint_say: 'INK: {el}!',
    ink_say: 'INK BLINDNESS!',
    weak_shift_say: 'WEAK SHIFT: {el}!',
    searing_say: 'SEARING CLEAVE!',
    searing_burn_say: 'SEARED! -{dmg} HP',
    ash_line_say: 'ASH LINE!',
    weakness_say: 'WEAKNESS!',
    stagger_say: 'STAGGERED',
    purity_sfx: 'PURITY',
    prism_say: 'PRISM',
    side_map_title: 'ACT I PROGRESSION',
    side_relics_title: 'OBTAINED RELICS',
    side_no_relics: 'No relics yet — defeat Stage Bosses to claim at the Bonfire.',
    side_wheel_title: 'ELEMENTAL WHEEL',
    side_rules_title: 'ACTIVE RULES',
    side_log_title: 'COMBAT LOG',
    side_common_rule: 'Common Foes (Stage 2+): Ending a turn with 0 line clears spawns 1 Gloom block.',
    side_common_s1: 'Stage 1 Warmup: Clear lines to charge Transmute (8 lines) & build Ward.',
    side_curse_rule: 'Bonfire Curse active: Enemy attacks +{pct}% damage.',
    side_wheel_note: 'Weak: 1.85× dmg · Resist: 0.5× dmg · Prism: 14 dmg & breaks Gloom',
    side_no_logs: 'Awaiting first clash of steel...',
    log_hit: '{el}: -{dmg} dmg',
    log_parry: 'Parry {k}/{tot} (+{d} riposte chip)',
    log_block: 'Partial block! -{dmg} HP',
    log_miss: 'Missed beat! -{dmg} HP',
    log_ward: 'Ward shattered! Hit absorbed',
    log_counter: '100% COUNTER! -{dmg} dmg',
    log_flask: 'Ember Flask: +{hp} HP',
    log_transmute: 'Transmuted 1 piece → {el}',
    log_gloom: 'Turn ended w/o clear → +1 Gloom',
    log_boss_chains: 'Warden bound 2 Soul Shackles',
    log_boss_ink: 'Painter splattered Chiaroscuro Ink (2t)',
    log_boss_shift: 'Painter shifted Weakness → {el}',
    log_boss_searing: 'Oni ignited altar borders!',
    log_searing_hit: 'Searing border burned: -{dmg} HP',
    log_shards: 'Ember Shards +{n}',
    lvl_btn: '+ LVL',
    lvl_title: 'ASCEND EMBER',
    lvl_sub: 'Level {lv} → {next}  ·  Cost: {cost} Souls  (Bank: {souls})',
    lvl_bonfire_btn: 'Level Up ({cost} Souls)',
    lvl_vigor: 'Vigor',
    lvl_vigor_stat: '+10 Max HP',
    lvl_vigor_desc: 'Increases maximum vitality by 10 and heals +10 HP immediately.',
    lvl_strength: 'Strength',
    lvl_strength_stat: '+12% Line Dmg',
    lvl_strength_desc: 'Empowers all forged grid lines and counter-attacks by +12%.',
    lvl_focus: 'Focus',
    lvl_focus_stat: '+1 Max Ward & -1 Transmute',
    lvl_focus_desc: 'Expands maximum Ward capacity by +1 and speeds up Transmute.',
    lvl_upgrade: 'Ascend',
    lvl_not_enough: 'Need {cost} Souls',
    log_level_up: 'Ascended to Lv {lv} ({stat})',
    tut_step_lbl: 'Tutorial · Step {n}/4',
    tut_skip: 'Skip',
    tut_next: 'Continue',
    tut_1_title: 'Place & Rotate Pieces',
    tut_1_desc: 'Drag a piece from the tray onto the 8x8 altar. Tap it, press R, or Right-Click to rotate.',
    tut_2_title: 'Clear Lines & Elements',
    tut_2_desc: 'Complete rows or columns to strike! Matching the enemy Weakness multiplies damage by 1.85×.',
    tut_3_title: 'Ward & Ember Flask',
    tut_3_desc: 'Blue Ward diamonds block 1 missed hit. Ember Flask heals 30% HP (only 2 charges per Stage).',
    tut_4_title: 'Rhythmic Parry',
    tut_4_desc: 'Watch the enemy blade flash and listen for the metallic ping, then click or press Space / F on impact!',
    tut_4_btn: 'Face the Strike',
    cutin_weakness_title: 'ELEMENTAL BURST',
    cutin_weakness_sub: '{el} strikes the weak seal!',
    cutin_multi_title: 'MULTI-LINE SURGE',
    cutin_multi_sub: '{n}× Simultaneous Forge!',
    cutin_counter_title: 'PERFECT COUNTER',
    cutin_counter_sub: 'Flawless riposte!',
    cutin_phase_title: 'PHASE SHIFT',
    cutin_phase_sub: '{name} awakens!',
    sanc_title: 'THE SANCTUARY',
    sanc_sub: 'Forge permanent Ember Echoes & Knight Skins across runs',
    sanc_shards: 'Ember Shards: {n}',
    sanc_tab_upgrades: 'Permanent Echoes',
    sanc_tab_skins: 'Knight Skins',
    sanc_rank: 'Rank {cur}/{max}',
    sanc_forge: 'Forge ({cost})',
    sanc_maxed: 'MAXED',
    sanc_active_on: 'Active: ON',
    sanc_active_off: 'Active: OFF',
    sanc_equip: 'Equip',
    sanc_equipped: 'Equipped',
    sanc_unlock: 'Unlock ({cost})',
    sanc_victory_req: 'Defeat Act I Boss',
    menu_endless: 'Endless Abyss',
    endless_locked: 'Locked — Defeat Act I Boss to Unlock',
    endless_unlocked_say: 'ENDLESS ABYSS UNLOCKED!',
    menu_hall: 'Hall of Ashes',
    hall_title: 'HALL OF ASHES',
    hall_sub: 'Top 10 Eternal Runs — Ranked by Score',
    hall_empty: 'No runs recorded yet. Forge your legend in battle!',
    hall_col_rank: '#',
    hall_col_name: 'Knight',
    hall_col_score: 'Score',
    hall_col_floor: 'Depth',
    hall_col_skin: 'Skin',
    hall_col_date: 'Date',
    hall_initials: 'Initials:',
    copy_challenge: 'Copy Challenge Link',
    copied_ok: 'Link Copied!',
    hud_score: 'Score {n}',
    hud_cycle: 'Cycle {c}',
    rotate_fit: '↻ ROTATE TO FIT',
    rival_target: 'RIVAL CHALLENGE: Beat {name} ({score} pts · {depth})',
    rival_hud: 'Rival: {score}',
    rival_beaten: 'RIVAL SURPASSED!',
    scorecard_lbl: 'SCORE CARD',
    scorecard_skin: 'Skin: {skin}',
    act_choice_title: 'THE EIGHTH EMBER CONQUERED',
    act_choice_sub: 'Act I falls before your blade. The Endless Abyss now opens below.',
    act_claim_btn: 'Claim Victory & Extract',
    act_claim_sub: '+{shards} Bonus Ember Shards · Record Run Score',
    act_descend_btn: 'Descend into the Abyss (Endless Mode)',
    act_descend_sub: 'Enter Cycle {next} · Stronger foes & {mult}× Score',
    cutin_abyss_title: 'THE ENDLESS ABYSS',
    cutin_abyss_sub: 'Cycle {c} · Foes awaken in fury!',
    dead_score: 'Final Score: {score} · Depth: {depth}',
    victory_score: 'Final Score: {score} · Cycle {c}',
    challenge_msg: 'Eighth Ember [{name}] — Score: {score} | {depth} | Skin: {skin} | Beat my run: {url}',
    log_thorns: 'Thorns of Ash: {dmg} Ward retaliation dmg!',
    thorns_say: 'THORNS -{dmg}',
    mirror_ward_say: 'MIRROR +1 WARD',
    log_mirror: 'Mirror Shard (3 parries): +1 Ward',
    exec_crit_say: '2× EXECUTION!',
    siphon_say: 'SOUL SIPHON +1 FLASK',
    log_siphon: 'Soul Siphon (3 kills): +1 Ember Flask',
    bonfire_only_lvl: 'Level Up at Bonfires only · Unspent Souls lost on death',
    act_lvl_btn: 'Bonfire Level Up ({cost} Souls)'
  },
  pt: {
    app_title: 'Eighth Ember — Ato I',
    act_subtitle: 'ATO I · O ALTAR DE 64 SELOS',
    click_advance: 'Clique para avançar',
    menu_new_run: 'Nova Run',
    menu_continue: 'Continuar Run',
    menu_sanctuary: 'Santuário',
    menu_tutorial: 'Tutorial',
    menu_grimoire: 'Grimório / Relíquias',
    menu_settings: 'Definições',
    sound_on: 'Som: ON',
    sound_off: 'Som: OFF',
    lang_label: 'Idioma',
    best_record: 'Souls {souls}  ·  Fragmentos {shards}  ·  Melhor: {best}',
    lore_title: 'A Oitava Brasa',
    lore_1: 'Sete Brasas sustentavam o reino; todas sucumbiram à névoa cinzenta (Gloom).',
    lore_2: 'Carregas a Oitava Brasa num altar de 64 selos — cada linha forjada na grelha',
    lore_3: 'liberta o seu fogo contra os guardiões corrompidos antes que a última faísca se apague.',
    lore_btn: 'Avançar / Saltar',
    chars_title: 'ESCOLHER ARQUÉTIPO',
    chars_sub: 'Ato I — Campanha de 3 Etapas (15 Combates)',
    chars_enter: 'Entrar na Run',
    chars_locked: 'Disponível no Ato II',
    back: 'Voltar',
    grimoire_title: 'GRIMÓRIO & RELÍQUIAS',
    settings_title: 'DEFINIÇÕES',
    tab_audio: 'Áudio',
    tab_video: 'Vídeo & FPS',
    vol_master: 'Volume Geral',
    vol_music: 'Música',
    vol_sfx: 'Efeitos (SFX)',
    sound_btn_off: 'Som: DESLIGADO (Ativar)',
    sound_btn_on: 'Som: LIGADO (Silenciar)',
    res_label: 'Resolução Interna',
    res_low: 'Baixa',
    res_med: 'Média',
    res_high: 'Alta',
    res_native: 'Nativa',
    fps_label: 'Limite de FPS',
    fps_free: 'Livre',
    fps_max_screen: 'Máximo do ecrã',
    fps_target: '{fps} FPS alvo',
    shadows_label: 'Sombras e Brilhos',
    shadows_fast_hint: 'Máxima fluidez',
    shadows_full_hint: 'Efeitos completos',
    shadows_fast: 'Otimizado (Recomendado)',
    shadows_full: 'Completo',
    fps_counter_on: 'Contador de FPS: Ligado',
    fps_counter_off: 'Contador de FPS: Desligado',
    close: 'Fechar',
    bonfire_title: 'FOGUEIRA DO ATO I',
    bonfire_done: 'Etapa {stage} concluída · Ember Flask recarregado (2/2)',
    bonfire_pick_relic: 'Escolhe 1 de 3 Relíquias Passivas ({left} restante)',
    bonfire_rest: 'Descansar',
    bonfire_defile: 'Profanar',
    bonfire_choose: 'Escolher',
    armor_title: 'ARMADURA & EQUIPAMENTO',
    tab_weapons: 'Armas',
    tab_armor: 'Armaduras',
    tab_talismans: 'Amuletos',
    equipped: 'Equipado',
    equip: 'Equipar',
    locked: 'Bloqueado',
    boss_drop: 'Drop de Boss',
    no_bonus: 'Sem bónus',
    back_combat: 'Voltar ao Combate',
    confirm_menu_title: 'VOLTAR AO MENU',
    confirm_menu_msg: 'Queres mesmo voltar ao menu? O teu progresso atual será guardado.',
    save_exit: 'Guardar e Sair',
    cancel: 'Cancelar',
    dead_title: 'A OITAVA BRASA APAGOU-SE',
    dead_stats: 'Inimigos derrotados: {felled}  ·  Souls perdidas: {lost}',
    dead_banked: 'Souls guardadas: {souls}  ·  Fragmentos de Brasa +{shards}',
    main_menu: 'Menu Principal',
    victory_title: 'ATO I CONCLUÍDO',
    victory_sub: 'The Oni Warlord tombou perante a Oitava Brasa.',
    victory_stats: 'Turnos: {turns}  ·  Perfect Parries: {parries}  ·  Souls: {souls}',
    victory_relics: 'Relíquias recolhidas: {count}  ·  Fragmentos de Brasa +{shards}',
    back_main_menu: 'Voltar ao Menu Principal',
    hud_stage: 'Etapa {id}/3',
    hud_stage_short: 'E{id}/3',
    hud_foe: 'Inimigo {n}/{tot}',
    hud_boss: 'BOSS',
    hud_phase2: 'FASE II',
    hud_weak: 'Fraco: {el}',
    hud_resist: 'Res: {el}',
    hud_burn: 'Em chamas ({s}s)',
    hud_armor: 'Armadura',
    hud_menu: 'Menu',
    hud_settings: 'Definições',
    hud_lv: 'Nv {lv}',
    hud_souls: 'Souls {n}',
    hud_ward: 'Ward',
    hud_transmute: 'Transmutar',
    hud_transm_cd: 'Transm. {cur}/{need}',
    hud_altar: 'Altar de Sangue',
    hud_altar_used: 'Altar Usado',
    hud_tray_hint: 'Toque, ↻, Clique Direito ou R para rodar',
    ward_tip: 'Ward: Absorve 1 golpe falhado antes de perderes HP. Ganho ao limpar Água ou com Parry 100%.',
    parry_prompt: 'CLICA NA ARENA ou ESPAÇO / F NO FLASH',
    parry_early: 'CEDO!',
    parry_recovering: 'RECUPERAÇÃO...',
    parry_hit: 'PARRY {k}/{tot}',
    parry_block: 'BLOQUEIO! -{dmg}',
    parry_miss: 'FALHOU! -{dmg}',
    parry_counter: 'CONTRA-ATAQUE!',
    parry_cancelled: 'CONTRA-ATAQUE QUEBRADO!',
    tempo_slow: 'LENTO',
    tempo_normal: 'NORMAL',
    tempo_fast: 'RÁPIDO',
    tempo_feint: 'FINTA',
    foe_felled: 'INIMIGO CAÍDO',
    boss_felled: 'BOSS DERROTADO',
    act_victory: 'VITÓRIA DO ATO I!',
    no_room: 'SEM ESPAÇO!',
    flask_empty: 'FLASK VAZIO',
    flask_full: 'HP CHEIO',
    flask_blocked: 'BLOQUEADO NO ATAQUE',
    hp_low: 'HP INSUFICIENTE',
    ward_blocked: 'WARD BLOQUEOU!',
    sac_ward: 'SACRIFÍCIO: -1 WARD',
    sac_hp: 'SACRIFÍCIO: -{dmg} HP',
    transmute_cast: 'TRANSMUTAR: {el}',
    gloom_spawned: 'GLOOM AVANÇA!',
    chain_cracked: 'CORRENTE RACHADA',
    stone_chains_say: 'GRILHÕES DE ALMA!',
    paint_say: 'TINTA: {el}!',
    ink_say: 'CEGUEIRA DE TINTA!',
    weak_shift_say: 'FRAQUEZA: {el}!',
    searing_say: 'CORTE ABRASADOR!',
    searing_burn_say: 'QUEIMADO! -{dmg} HP',
    ash_line_say: 'LINHA DE CINZA!',
    weakness_say: 'FRAQUEZA!',
    stagger_say: 'ATORDOADO',
    purity_sfx: 'PUREZA',
    prism_say: 'PRISMA',
    side_map_title: 'MAPA DO ATO I',
    side_relics_title: 'RELÍQUIAS OBTIDAS',
    side_no_relics: 'Sem relíquias — derrota os Bosses para escolher na Fogueira.',
    side_wheel_title: 'RODA ELEMENTAL',
    side_rules_title: 'REGRAS ATIVAS',
    side_log_title: 'REGISTO DE COMBATE',
    side_common_rule: 'Inimigos (Etapa 2+): Terminar turno sem limpar linhas gera 1 Gloom.',
    side_common_s1: 'Etapa 1: Limpa linhas para carregar Transmutar (8 linhas) e ganhar Ward.',
    side_curse_rule: 'Maldição da Fogueira: Ataques inimigos +{pct}% dano.',
    side_wheel_note: 'Fraco: 1.85× dano · Res: 0.5× dano · Prisma: 14 dano e quebra Gloom',
    side_no_logs: 'A aguardar o primeiro choque de aço...',
    log_hit: '{el}: -{dmg} dano',
    log_parry: 'Parry {k}/{tot} (+{d} dano)',
    log_block: 'Bloqueio parcial! -{dmg} HP',
    log_miss: 'Falhou golpe! -{dmg} HP',
    log_ward: 'Ward quebrou! Golpe absorvido',
    log_counter: 'CONTRA-ATAQUE 100%! -{dmg}',
    log_flask: 'Ember Flask: +{hp} HP',
    log_transmute: 'Transmutou 1 peça → {el}',
    log_gloom: 'Turno sem limpeza → +1 Gloom',
    log_boss_chains: 'Warden prendeu 2 Grilhões de Alma',
    log_boss_ink: 'Painter lançou Tinta Chiaroscuro (2t)',
    log_boss_shift: 'Painter mudou Fraqueza → {el}',
    log_boss_searing: 'Oni incendiou as bordas do altar!',
    log_searing_hit: 'Borda em chamas queimou: -{dmg} HP',
    log_shards: 'Fragmentos de Brasa +{n}',
    lvl_btn: '+ LVL',
    lvl_title: 'SUBIR DE NÍVEL',
    lvl_sub: 'Nível {lv} → {next}  ·  Custo: {cost} Souls  (Banco: {souls})',
    lvl_bonfire_btn: 'Subir Nível ({cost} Souls)',
    lvl_vigor: 'Vigor',
    lvl_vigor_stat: '+10 HP Máx',
    lvl_vigor_desc: 'Aumenta a vitalidade máxima em +10 e recupera +10 HP na hora.',
    lvl_strength: 'Força',
    lvl_strength_stat: '+12% Dano Linhas',
    lvl_strength_desc: 'Aumenta em +12% o dano de todas as linhas e contra-ataques.',
    lvl_focus: 'Foco',
    lvl_focus_stat: '+1 Ward Máx & -1 Transm.',
    lvl_focus_desc: 'Aumenta o Ward máximo em +1 e reduz o custo de Transmutar.',
    lvl_upgrade: 'Evoluir',
    lvl_not_enough: 'Faltam {cost} Souls',
    log_level_up: 'Subiu para Nv {lv} ({stat})',
    tut_step_lbl: 'Tutorial · Passo {n}/4',
    tut_skip: 'Saltar',
    tut_next: 'Continuar',
    tut_1_title: 'Colocar e Rodar Peças',
    tut_1_desc: 'Arrasta uma peça para o altar 8x8. Toca, prime R ou usa Clique Direito para rodar.',
    tut_2_title: 'Limpar Linhas e Elementos',
    tut_2_desc: 'Completa linhas ou colunas para atacar! Usar a Fraqueza do inimigo multiplica o dano por 1.85×.',
    tut_3_title: 'Ward e Ember Flask',
    tut_3_desc: 'Os diamantes de Ward absorvem 1 golpe falhado. O Ember Flask cura 30% HP (só 2 cargas por Etapa).',
    tut_4_title: 'Parry Rítmico',
    tut_4_desc: 'Observa o brilho na arma inimiga e ouve o sinal metálico, depois clica ou prime Espaço / F no impacto!',
    tut_4_btn: 'Enfrentar Golpe',
    cutin_weakness_title: 'RUPTURA ELEMENTAL',
    cutin_weakness_sub: '{el} atinge a fraqueza!',
    cutin_multi_title: 'IMPULSO DE LINHAS',
    cutin_multi_sub: 'Ressonância de {n}× Linhas!',
    cutin_counter_title: 'CONTRA-ATAQUE PERFEITO',
    cutin_counter_sub: 'Resposta letal de aço!',
    cutin_phase_title: 'MUDANÇA DE FASE',
    cutin_phase_sub: '{name} desperta!',
    sanc_title: 'O SANTUÁRIO',
    sanc_sub: 'Forja Ecos Permanentes e Skins do Cavaleiro para todas as runs',
    sanc_shards: 'Fragmentos de Brasa: {n}',
    sanc_tab_upgrades: 'Ecos Permanentes',
    sanc_tab_skins: 'Skins do Cavaleiro',
    sanc_rank: 'Nível {cur}/{max}',
    sanc_forge: 'Forjar ({cost})',
    sanc_maxed: 'MÁXIMO',
    sanc_active_on: 'Ativo: ON',
    sanc_active_off: 'Ativo: OFF',
    sanc_equip: 'Equipar',
    sanc_equipped: 'Equipado',
    sanc_unlock: 'Desbloquear ({cost})',
    sanc_victory_req: 'Derrotar Boss do Ato I',
    menu_endless: 'Abismo Infinito',
    endless_locked: 'Bloqueado — Derrota o Boss do Ato I para Desbloquear',
    endless_unlocked_say: 'ABISMO INFINITO DESBLOQUEADO!',
    menu_hall: 'Salão das Cinzas',
    hall_title: 'SALÃO DAS CINZAS',
    hall_sub: 'Top 10 Runs Eternas — Classificação por Pontuação',
    hall_empty: 'Ainda não há registos. Forja a tua lenda em combate!',
    hall_col_rank: '#',
    hall_col_name: 'Cavaleiro',
    hall_col_score: 'Pontos',
    hall_col_floor: 'Andar',
    hall_col_skin: 'Skin',
    hall_col_date: 'Data',
    hall_initials: 'Iniciais:',
    copy_challenge: 'Copiar Link de Desafio',
    copied_ok: 'Link Copiado!',
    hud_score: 'Pontos {n}',
    hud_cycle: 'Ciclo {c}',
    rotate_fit: '↻ RODAR P/ ENCAIXAR',
    rival_target: 'DESAFIO RIVAL: Supera {name} ({score} pts · {depth})',
    rival_hud: 'Rival: {score}',
    rival_beaten: 'RIVAL SUPERADO!',
    scorecard_lbl: 'CARTÃO DE RUN',
    scorecard_skin: 'Skin: {skin}',
    act_choice_title: 'A OITAVA BRASA CONQUISTADA',
    act_choice_sub: 'O Ato I cai perante a tua lâmina. O Abismo Infinito abre-se abaixo.',
    act_claim_btn: 'Reivindicar Vitória e Extrair',
    act_claim_sub: '+{shards} Fragmentos de Brasa Bónus · Registar Pontuação',
    act_descend_btn: 'Descer ao Abismo (Modo Infinito)',
    act_descend_sub: 'Entrar no Ciclo {next} · Inimigos mais fortes e {mult}× Pontos',
    cutin_abyss_title: 'O ABISMO INFINITO',
    cutin_abyss_sub: 'Ciclo {c} · Os inimigos despertam em fúria!',
    dead_score: 'Pontuação Final: {score} · Andar: {depth}',
    victory_score: 'Pontuação Final: {score} · Ciclo {c}',
    challenge_msg: 'Eighth Ember [{name}] — Pontos: {score} | {depth} | Skin: {skin} | Bate a minha run: {url}',
    log_thorns: 'Espinhos de Cinza: {dmg} dano de retaliação!',
    thorns_say: 'ESPINHOS -{dmg}',
    mirror_ward_say: 'ESPELHO +1 WARD',
    log_mirror: 'Estilhaço de Espelho (3 parries): +1 Ward',
    exec_crit_say: 'EXECUÇÃO 2×!',
    siphon_say: 'SIFÃO +1 FLASK',
    log_siphon: 'Sifão de Almas (3 abates): +1 Ember Flask',
    bonfire_only_lvl: 'Subida de nível exclusiva na Fogueira · Souls perdem-se ao morrer',
    act_lvl_btn: 'Subir Nível na Fogueira ({cost} Souls)'
  }
};

function t(key, vars) {
  const dict = I18N[CURRENT_LANG] || I18N.en;
  let str = dict[key] !== undefined ? dict[key] : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  if (vars) {
    for (const k in vars) str = str.replace('{' + k + '}', vars[k]);
  }
  return str;
}

const CONFIG = {
  // Player Vitality & Ward (Rebalanced: 65 base HP, no healing between commons)
  baseHP: 65,
  hpPerVit: 14,
  startWard: 0,
  maxWard: 3,
  healBetweenCommons: false,

  // Grid & Line Combat (Moderate single lines; high reward for 2+ combos & elemental weakness)
  dmg: [0, 16, 10, 9],           // [-, Physical, Fire, Water]
  dmgPrism: 14,                  // Balanced line = Prism
  weak: 1.85,
  resist: 0.5,
  comboLineBonus: 0.85,          // +85% per additional simultaneous line cleared (2 lines = 1.85x each)
  burnDps: 5,
  burnTime: 4,
  majority: 4,                   // >= 4 blocks of one element (3 for Fire with Pyromancer Seal)
  pureBonus: 0.4,                // 8 equal blocks = Elemental Purity (+40% dmg)
  adjBonus: 0.1,
  adjMax: 6,

  // Ember Flask (2 charges per Stage, recharged ONLY at Bonfires, 30% Max HP heal, blocked during attacks)
  flaskBase: 2,
  flaskMax: 2,
  flaskHealPct: 0.30,
  flaskHealRange: [0.30, 0.30],
  flaskPerfect: 0,
  flaskRechargeAtBonfireOnly: true,

  // Clair Obscur-Inspired Balanced Precision Parry (150ms Commons, 95ms Bosses)
  parryWindowSec: 0.150,         // 150ms total precision Parry window (±75ms around exact impact)
  bossParryWindowSec: 0.095,     // 95ms demanding Boss Parry window (±47.5ms around exact impact)
  blockWindowSec: 0.270,         // ±135ms outer Partial Block band (70% dmg mitigation)
  blockDmgMult: 0.30,            // 30% damage passes through on Partial Block
  parryPingLead: 0.22,           // 0.22s metallic ping + runic blade flash before impact
  parryWindowBase: 14,
  parryWindowMin: 9,
  parryCooldown: 0.08,           // brief 80ms anti-bounce guard so early clicks never lock out parries
  beatDmg: 7,                    // chip damage per parried ring
  riposte: 16,                   // devastating full counter-attack per ring when 100% rings are parried
  hitstopParry: 0.045,           // 45ms micro-freeze per individual parry
  hitstopCrit: 0.045,            // 45ms impact freeze on elemental weakness / purity / surge crits
  hitstopCounter: 0.060,         // 60ms dramatic hitstop on 100% Full Counter-Attack
  maxRings: 10,                  // Supports up to 10-hit sequences in deep Endless Cycles
  ringT: [0.60, 0.86],
  ringTFast: [0.38, 0.66],

  // Act I Finite Progression (3 Stages, 15 Fights: 12 commons + 3 Bosses)
  act: 1,
  totalStages: 3,
  totalFights: 15,
  stageCommons: [3, 4, 5],
  hpScale: 0.20,
  commonSouls: 22,
  commonSoulsStep: 12,
  bossSouls: 75,
  bossSoulsStep: 40,
  soulsPerDamage: 0.45,
  soulParry: 6,
  hitBase: 31,
  hitStep: 11,
  lvBase: 150,
  lvStep: 100,
  noRoomRows: 3,
  bonfireRelicChoices: 3,
  altarHpCostPct: 0.18
};

// ---------- Lore Intro ----------
const LORE_INTRO = {
  get title() { return t('lore_title'); },
  get lines() { return [t('lore_1'), t('lore_2'), t('lore_3')]; }
};

// ---------- Act I Finite Run Structure ----------
const STAGES = [
  {
    id: 1, index: 0, key: 'outer_ruins',
    nameEn: 'Outer Ruins', namePt: 'Ruínas Exteriores',
    zoneIndex: 0, enemyTier: 0, commons: 3, bossId: 'hollow_warden', bossIndex: 0,
    bonfireAfter: true, actCompleteAfter: false
  },
  {
    id: 2, index: 1, key: 'drowned_cathedral',
    nameEn: 'Drowned Cathedral', namePt: 'Catedral Afogada',
    zoneIndex: 1, enemyTier: 1, commons: 4, bossId: 'pale_painter', bossIndex: 1,
    bonfireAfter: true, actCompleteAfter: false
  },
  {
    id: 3, index: 2, key: 'ember_forge',
    nameEn: 'Ember Forge', namePt: 'Forja de Cinzas',
    zoneIndex: 2, enemyTier: 2, commons: 5, bossId: 'oni_warlord', bossIndex: 2,
    bonfireAfter: false, actCompleteAfter: true
  }
];

function stageName(stageObj) {
  if (!stageObj) return '';
  return CURRENT_LANG === 'pt' ? (stageObj.namePt || stageObj.name) : (stageObj.nameEn || stageObj.name);
}

const ACT_I = {
  id: 1,
  get title() { return t('app_title'); },
  totalStages: 3,
  totalCommons: 12,
  totalBosses: 3,
  totalFights: 15,
  finite: true,
  stages: STAGES
};

// ---------- Unique Boss Board Mechanics (2-Phase Signature Encounters) ----------
const BOSS_MECHANICS = {
  hollow_warden: {
    id: 'soul_shackles',
    bossName: 'The Hollow Warden',
    nameEn: 'Soul Shackles',
    namePt: 'Grilhões de Alma',
    trigger: 'turn_interval',
    intervalTurns: 2,
    cellsCount: 2,
    cellValue: 9,
    clearsRequired: 1,
    descEn: 'Every 2 turns binds 2 random cells with spectral chains until an adjacent line breaks. Phase II (<50% HP) adds rapid double-strikes.',
    descPt: 'A cada 2 turnos prende 2 casas com correntes espectrais até limpares uma linha adjacente. Na Fase II (<50% HP) ganha golpes duplos rápidos.'
  },
  pale_painter: {
    id: 'ink_blindness',
    bossName: 'The Pale Painter',
    nameEn: 'Chiaroscuro Ink',
    namePt: 'Tinta Chiaroscuro',
    trigger: 'turn_action',
    intervalTurns: 1,
    inkTurns: 2,
    shiftInterval: 2,
    descEn: 'Splashes black ink over a row or column for 2 turns (hiding element colors) and shifts Weakness every 2 turns. Phase II adds deceptive feints.',
    descPt: 'Lança tinta negra numa fila ou coluna por 2 turnos (ocultando os elementos) e muda de Fraqueza a cada 2 turnos. Na Fase II usa fintas enganadoras.'
  },
  oni_warlord: {
    id: 'searing_cleave',
    bossName: 'The Oni Warlord',
    nameEn: 'Searing Cleave',
    namePt: 'Corte Abrasador',
    trigger: 'turn_action',
    edgeTurns: 2,
    burnPct: 0.11,
    descEn: 'Ignites altar borders for 2 turns (placing there without clearing a line sears HP). Phase II (<50% HP) unleashes 5-hit rhythmic execution combos.',
    descPt: 'Incendeia as bordas por 2 turnos (colocar peças lá sem limpar linha queima HP). Na Fase II (<50% HP) executa combos rítmicos de 5 golpes.'
  }
};

function bossRuleName(rule) {
  if (!rule) return '';
  return CURRENT_LANG === 'pt' ? rule.namePt : rule.nameEn;
}
function bossRuleDesc(rule) {
  if (!rule) return '';
  return CURRENT_LANG === 'pt' ? rule.descPt : rule.descEn;
}

// ---------- Exact Act I Parry Curve ----------
const PARRY_CURVE = [
  [
    { fight: 1, boss: false, min: 1, max: 1, weights: { 1: 1.00 }, rhythm: 'steady' },
    { fight: 2, boss: false, min: 2, max: 2, weights: { 2: 1.00 }, rhythm: 'steady' },
    { fight: 3, boss: false, min: 2, max: 2, weights: { 2: 1.00 }, rhythm: 'steady' },
    { fight: 4, boss: true,  min: 2, max: 3, weights: { 2: 0.50, 3: 0.50 }, rhythm: 'boss_warden' }
  ],
  [
    { fight: 1, boss: false, min: 2, max: 3, weights: { 2: 0.50, 3: 0.50 }, rhythm: 'steady' },
    { fight: 2, boss: false, min: 2, max: 3, weights: { 2: 0.50, 3: 0.50 }, rhythm: 'steady' },
    { fight: 3, boss: false, min: 3, max: 3, weights: { 3: 1.00 }, rhythm: 'measured' },
    { fight: 4, boss: false, min: 3, max: 4, weights: { 3: 0.55, 4: 0.45 }, rhythm: 'measured' },
    { fight: 5, boss: true,  min: 4, max: 5, weights: { 4: 0.50, 5: 0.50 }, rhythm: 'boss_painter' }
  ],
  [
    { fight: 1, boss: false, min: 3, max: 5, weights: { 3: 0.25, 4: 0.45, 5: 0.30 }, rhythm: 'syncopated' },
    { fight: 2, boss: false, min: 3, max: 6, weights: { 3: 0.14, 4: 0.36, 5: 0.36, 6: 0.14 }, rhythm: 'syncopated' },
    { fight: 3, boss: false, min: 3, max: 6, weights: { 3: 0.10, 4: 0.32, 5: 0.40, 6: 0.18 }, rhythm: 'aggressive' },
    { fight: 4, boss: false, min: 3, max: 5, weights: { 3: 0.15, 4: 0.50, 5: 0.35 }, rhythm: 'aggressive' },
    { fight: 5, boss: false, min: 3, max: 5, weights: { 3: 0.10, 4: 0.45, 5: 0.45 }, rhythm: 'relentless' },
    { fight: 6, boss: true,  min: 4, max: 5, weights: { 4: 0.45, 5: 0.55 }, rhythm: 'boss_oni_varied', rhythmicVariation: true }
  ]
];

function sampleWeighted(weights, rng) {
  const rand = typeof rng === 'function' ? rng() : Math.random();
  const entries = Object.entries(weights);
  let total = 0;
  for (let i = 0; i < entries.length; i++) total += entries[i][1];
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += entries[i][1] / total;
    if (rand <= acc) return Number(entries[i][0]);
  }
  return Number(entries[entries.length - 1][0]);
}

function getParrySpec(stageIdx, fightIdx, isBoss) {
  const s = Math.max(0, Math.min(PARRY_CURVE.length - 1, stageIdx | 0));
  const row = PARRY_CURVE[s];
  if (isBoss) return row[row.length - 1];
  const idx = Math.max(0, Math.min(row.length - 2, fightIdx | 0));
  return row[idx];
}

function rollParryCount(stageIdx, fightIdx, isBoss, rng, cycle) {
  const cyc = Math.max(1, cycle || 1);
  if (cyc >= 2) {
    const rand = typeof rng === 'function' ? rng() : Math.random();
    const extra = Math.max(0, cyc - 2);
    if (isBoss) {
      const minB = Math.min(CONFIG.maxRings - 1, 7 + extra);
      const maxB = Math.min(CONFIG.maxRings, 8 + extra);
      return minB + (rand < (0.45 + Math.min(0.4, stageIdx * 0.15)) ? 1 : 0) * (maxB > minB ? 1 : 0);
    }
    const minC = Math.min(CONFIG.maxRings - 1, 5 + extra);
    const maxC = Math.min(CONFIG.maxRings, 6 + extra);
    const highChance = Math.min(0.80, 0.35 + stageIdx * 0.15 + fightIdx * 0.08);
    return minC + (rand < highChance && maxC > minC ? 1 : 0);
  }
  return sampleWeighted(getParrySpec(stageIdx, fightIdx, isBoss).weights, rng);
}

// ---------- Varied Enemy Parry Tempos (Normal, Fast, Feint & Heavy) ----------
const PARRY_TEMPOS = {
  slow:   { key: 'slow',   labelKey: 'tempo_slow',   travelMult: 1.32, minT: 0.70, maxT: 0.92, leadMult: 0.85, col: '#FFB84A', glow: 'rgba(255,184,74,0.34)' },
  normal: { key: 'normal', labelKey: 'tempo_normal', travelMult: 1.00, minT: 0.54, maxT: 0.72, leadMult: 0.62, col: '#FFE57F', glow: 'rgba(255,216,74,0.30)' },
  fast:   { key: 'fast',   labelKey: 'tempo_fast',   travelMult: 0.64, minT: 0.34, maxT: 0.46, leadMult: 0.38, col: '#FF6B4A', glow: 'rgba(255,90,42,0.38)' },
  feint:  { key: 'feint',  labelKey: 'tempo_feint',  travelMult: 0.68, minT: 0.36, maxT: 0.48, leadMult: 1.52, col: '#C78AFF', glow: 'rgba(192,128,255,0.42)' }
};

function tempoLabel(kind) {
  const spec = PARRY_TEMPOS[kind];
  if (!spec || !spec.labelKey) return '';
  return t(spec.labelKey);
}

function buildParrySequence(foeObj, count, halfBarSec, beatSec, rng) {
  const rand = typeof rng === 'function' ? rng : Math.random;
  const patterns = (foeObj && foeObj.pat && foeObj.pat.length)
    ? foeObj.pat
    : [['normal', 'fast', 'feint'], ['feint', 'fast', 'normal']];
  const chosen = patterns[(rand() * patterns.length) | 0];
  const seq = [];

  for (let j = 0; j < count; j++) {
    let kind;
    if (count === 1 && (!foeObj || !foeObj.pat)) {
      kind = rand() < 0.35 ? 'feint' : 'normal';
    } else {
      kind = chosen[j % chosen.length];
      if (j > 0 && rand() < 0.25) {
        const pool = ['normal', 'fast', 'feint', 'slow'];
        kind = pool[(rand() * pool.length) | 0];
      }
    }

    const spec = PARRY_TEMPOS[kind] || PARRY_TEMPOS.normal;
    const jitter = 0.94 + rand() * 0.12;
    const rawTravel = halfBarSec * spec.travelMult * jitter;
    const travel = Math.max(spec.minT, Math.min(spec.maxT, rawTravel));
    const baseLead = j === 0 ? Math.max(0.44, halfBarSec * 0.72) : Math.max(0.24, beatSec * 0.72);
    const lead = Math.max(0.24, Math.min(1.10, baseLead * spec.leadMult));

    seq.push({
      d: lead,
      T: travel,
      kind: spec.key,
      col: spec.col,
      glow: spec.glow,
      cueDone: false,
      pingDone: false,
      flashT: 0
    });
  }
  return seq;
}

// ---------- Characters (3 Archetypes) ----------
const CHARACTERS = [
  {
    id: 'ashen_knight',
    nameEn: 'The Ashen Knight', namePt: 'O Cavaleiro das Cinzas',
    titleEn: 'Bearer of the Eighth Ember', titlePt: 'Portador da Oitava Brasa',
    unlocked: true,
    descEn: 'Balanced vanguard starting with Ember Flask and a tempered runic blade.',
    descPt: 'Equilibrado, começa com Ember Flask e espada rúnica temperada.',
    stats: { hpBonus: 0, startWard: 0, atkMult: 1.0, parryWinBonus: 0, flaskCharges: 2 },
    palette: { body: '#5C5560', cloak: '#3B1F2B', plume: '#B22A3A', visor: '#FFB020' }
  },
  {
    id: 'veil_sorceress',
    nameEn: 'The Veil Sorceress', namePt: 'A Feiticeira do Véu',
    titleEn: 'Weaver of Mist', titlePt: 'Tecelã de Bruma',
    unlocked: false,
    descEn: 'Channels arcane Fire and Water lines with amplified elemental power.',
    descPt: 'Canaliza linhas arcanas de Fogo e Água com maior poder elemental.',
    stats: { hpBonus: -10, startWard: 1, atkMult: 1.05, parryWinBonus: 0.005, flaskCharges: 2 },
    palette: { body: '#2A2236', cloak: '#4E306E', plume: '#B58CFF', visor: '#7FD8FF' }
  },
  {
    id: 'iron_executioner',
    nameEn: 'The Iron Executioner', namePt: 'O Carrasco de Ferro',
    titleEn: 'Hammer of the Forge', titlePt: 'Martelo da Forja',
    unlocked: false,
    descEn: 'Devastating Physical strikes and heavy plate at the cost of tighter parries.',
    descPt: 'Golpes físicos devastadores e armadura pesada, com janela de parry mais curta.',
    stats: { hpBonus: 18, startWard: 0, atkMult: 1.15, parryWinBonus: -0.005, flaskCharges: 2 },
    palette: { body: '#3C2A2E', cloak: '#1E1618', plume: '#D9443A', visor: '#FFD84A' }
  }
];

function charName(ch) { return CURRENT_LANG === 'pt' ? ch.namePt : ch.nameEn; }
function charTitle(ch) { return CURRENT_LANG === 'pt' ? ch.titlePt : ch.titleEn; }
function charDesc(ch) { return CURRENT_LANG === 'pt' ? ch.descPt : ch.descEn; }

// ---------- Passive Relics (Bonfire 1-of-3 Draft — 7 Combinable Archetype Relics) ----------
const RELICS = [
  {
    id: 'thorns_of_ash', rarity: 'r', build: 'Bastion',
    nameEn: 'Thorns of Ash', namePt: 'Espinhos de Cinza',
    descEn: 'Bastion: Whenever an enemy hit consumes 1 Ward, retaliate for 18 damage.',
    descPt: 'Bastião: Sempre que um ataque inimigo consome 1 Ward, devolve 18 de dano.',
    effect: { wardRetaliateDmg: 18 }
  },
  {
    id: 'iron_bastion', rarity: 'e', build: 'Bastion',
    nameEn: 'Iron Bastion', namePt: 'Bastião de Ferro',
    descEn: 'Bastion: Having 2 or more active Wards increases cleared line damage by +30%.',
    descPt: 'Bastião: Ter 2 ou mais Wards ativos aumenta o dano das linhas limpas em +30%.',
    effect: { ward2PlusDmgBonus: 0.30 }
  },
  {
    id: 'executioners_edge', rarity: 'e', build: 'Crimson Duelist',
    nameEn: "Executioner's Edge", namePt: 'Gume do Carrasco',
    descEn: 'Duelist: 100% Perfect Counter-Attacks deal 2× critical damage.',
    descPt: 'Duelista: Contra-ataques após 100% de parries perfeitos causam 2× dano crítico.',
    effect: { fullCounterMult: 2.0 }
  },
  {
    id: 'mirror_shard', rarity: 'r', build: 'Crimson Duelist',
    nameEn: 'Mirror Shard', namePt: 'Estilhaço de Espelho',
    descEn: 'Duelist: Landing 3 consecutive Precision Parries grants +1 Ward instantly.',
    descPt: 'Duelista: Acertar 3 parries seguidos gera +1 Ward instantâneo.',
    effect: { parryStreakWardEvery: 3 }
  },
  {
    id: 'prism_lens', rarity: 'e', build: 'Elemental Cataclysm',
    nameEn: 'Prism Lens', namePt: 'Lente Prismática',
    descEn: 'Cataclysm: Clearing 2+ lines in one move forces 1.85× Weakness damage on any foe.',
    descPt: 'Cataclismo: Limpar 2+ linhas numa jogada ativa Fraqueza (1.85×) em qualquer inimigo.',
    effect: { multiLineWeakness: true }
  },
  {
    id: 'volatile_core', rarity: 'e', build: 'Elemental Cataclysm',
    nameEn: 'Volatile Core', namePt: 'Núcleo Volátil',
    descEn: 'Cataclysm: Elemental line blasts deal +40% damage while HP is below 50%.',
    descPt: 'Cataclismo: Explosões elementais causam +40% dano se o HP estiver abaixo de 50%.',
    effect: { lowHpElemBonus: 0.40 }
  },
  {
    id: 'soul_siphon', rarity: 'r', build: 'Soul Harvester',
    nameEn: 'Soul Siphon', namePt: 'Sifão de Almas',
    descEn: 'Harvester: Defeating an enemy restores +1 Ember Flask charge every 3 kills.',
    descPt: 'Ceifador: Derrotar um inimigo restaura +1 carga do Ember Flask a cada 3 abates.',
    effect: { flaskEveryKills: 3 }
  }
];

function relicName(r) { return CURRENT_LANG === 'pt' ? r.namePt : r.nameEn; }
function relicDesc(r) { return CURRENT_LANG === 'pt' ? r.descPt : r.descEn; }

function rollBonfireRelics(ownedRelicIds, count, rng) {
  const owned = new Set(ownedRelicIds || []);
  const pool = RELICS.filter(r => !owned.has(r.id));
  const source = (pool.length >= (count || CONFIG.bonfireRelicChoices) ? pool : RELICS).slice();
  const rand = typeof rng === 'function' ? rng : Math.random;
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = source[i];
    source[i] = source[j];
    source[j] = tmp;
  }
  return source.slice(0, count || CONFIG.bonfireRelicChoices);
}

// ---------- Rechargeable Spell (Nerfed: 8 lines, converts 1 piece) ----------
const SPELLS = [
  {
    id: 'transmute_hand',
    nameEn: 'Transmute', namePt: 'Transmutar',
    descEn: 'Converts 1 selected or available piece in hand to the enemy weakness.',
    descPt: 'Converte 1 peça selecionada ou disponível da mão para a fraqueza do inimigo.',
    cooldownLines: 8,
    startCharged: true,
    maxCharges: 1
  }
];

// ---------- Bonfire Choices ----------
const BONFIRE_OPTIONS = [
  {
    id: 'safe_rest',
    nameEn: 'Rest Safely', namePt: 'Descansar em Segurança',
    descEn: 'Restores full HP and refills both Ember Flask charges.',
    descPt: 'Cura total do HP e recarrega as 2 cargas do Ember Flask.',
    healFull: true, refillFlask: true, extraRelics: 0, soulsMult: 1.0, nextEnemiesAtkMult: 1.0, risky: false
  },
  {
    id: 'defile_flame',
    nameEn: 'Defile the Flame', namePt: 'Profanar a Chama',
    descEn: 'Full HP + Flask, +1 extra Relic and +50% Souls, but future enemies deal +40% damage.',
    descPt: 'Cura total + Flask, ganha +1 Relíquia extra e +50% Souls, mas próximos inimigos têm +40% ataque.',
    healFull: true, refillFlask: true, extraRelics: 1, soulsMult: 1.50, nextEnemiesAtkMult: 1.40, risky: true
  }
];

function bonfireOptName(o) { return CURRENT_LANG === 'pt' ? o.namePt : o.nameEn; }
function bonfireOptDesc(o) { return CURRENT_LANG === 'pt' ? o.descPt : o.descEn; }

// ---------- Gear, Rarities & Sets ----------
const RAR = {
  c: ['Common', '#B5A9A0', 'Comum'],
  r: ['Rare', '#5AB0FF', 'Raro'],
  e: ['Epic', '#C080FF', 'Épico'],
  d: ['Divine', '#FFD84A', 'Divino']
};
function rarName(r) {
  const row = RAR[r] || RAR.c;
  return CURRENT_LANG === 'pt' ? row[2] : row[0];
}
const TIER = { r: 1, e: 2, d: 3 };

const ITEMS = [
  { id: 'w0', s: 0, nEn: 'Rusted Katana',      nPt: 'Katana Enferrujada', r: 'c', m: {} },
  { id: 'w1', s: 0, nEn: 'Ashen Blade',        nPt: 'Lâmina das Cinzas',  r: 'r', set: 'Ashen',  m: { ph: 0.20 } },
  { id: 'w2', s: 0, nEn: 'Gilded Rapier',      nPt: 'Florete Dourado',    r: 'e', set: 'Gilded', m: { fi: 0.30 } },
  { id: 'w3', s: 0, nEn: 'Oni Cleaver',        nPt: 'Cutelo Oni',         r: 'd', set: 'Oni',    m: { atk: 0.50 } },
  { id: 'a0', s: 1, nEn: 'Tattered Tunic',     nPt: 'Túnica Rasgada',     r: 'c', m: {} },
  { id: 'a1', s: 1, nEn: 'Ashen Plate',        nPt: 'Armadura de Cinza',  r: 'r', set: 'Ashen',  m: { hp: 14 } },
  { id: 'a2', s: 1, nEn: 'Gilded Cuirass',     nPt: 'Couraça Dourada',    r: 'e', set: 'Gilded', m: { hp: 18, wa: 0.20 } },
  { id: 'a3', s: 1, nEn: 'Oni Lamellar',       nPt: 'Lamelar Oni',        r: 'd', set: 'Oni',    m: { hp: 28 } },
  { id: 't0', s: 2, nEn: 'Aegis Crest',    nPt: 'Brasão da Égide',  r: 'r', set: 'Ashen',  m: { ws: 1, maxWard: 1 } },
  { id: 't1', s: 2, nEn: 'Blood Chalice',  nPt: 'Cálice de Sangue', r: 'r', set: 'Gilded', m: { parryHealExact: 5 } },
  { id: 't2', s: 2, nEn: 'Cinder Ring',    nPt: 'Anel de Brasa',    r: 'e', set: 'Ashen',  m: { fi: 0.30, fireAlwaysBurn: 1 } },
  { id: 't3', s: 2, nEn: 'Ashen Crown',    nPt: 'Coroa de Cinzas',  r: 'e', set: 'Oni',    m: { cin: 0.35, dmgTakenMult: 0.15 } }
];
function itemName(it) { return CURRENT_LANG === 'pt' ? (it.nPt || it.nEn) : (it.nEn || it.nPt); }

const SETB = {
  Ashen:  [{ atk: 0.10 }, { ws: 1 }],
  Gilded: [{ winSec: 0.012 }, { rip: 1 }],
  Oni:    [{ hp: 18 }, { heal: 1 }]
};
const SETCOL = { Ashen: '#8E8794', Gilded: '#E7BF62', Oni: '#B53A46' };

// Elements: 1 Physical, 2 Fire, 3 Water
const EN_MAP = {
  en: ['', 'Physical', 'Fire', 'Water'],
  pt: ['', 'Físico', 'Fogo', 'Água']
};
function elName(id) {
  return (EN_MAP[CURRENT_LANG] || EN_MAP.en)[id] || '';
}
const ECOL = ['#FFFFFF', '#FFD84A', '#FF5A2A', '#3AC8FF'];
const EG = {
  1: ['#FFE680', '#E69A00'],
  2: ['#FF8A4A', '#C4160B'],
  3: ['#6FE6FF', '#0B52D6']
};

const LBL = {
  atk: v => CURRENT_LANG === 'pt' ? ('+' + Math.round(v * 100) + '% dano base') : ('+' + Math.round(v * 100) + '% base dmg'),
  hp: v => CURRENT_LANG === 'pt' ? ('+' + v + ' HP Máx.') : ('+' + v + ' Max HP'),
  cin: v => CURRENT_LANG === 'pt' ? ('+' + Math.round(v * 100) + '% Souls ganhas') : ('+' + Math.round(v * 100) + '% Souls gained'),
  winSec: v => CURRENT_LANG === 'pt' ? ('+' + Math.round(v * 1000) + 'ms janela parry') : ('+' + Math.round(v * 1000) + 'ms parry window'),
  parryHeal: v => CURRENT_LANG === 'pt' ? ('Contra-ataque cura +' + v + ' HP') : ('Perfect counter heals +' + v + ' HP'),
  parryHealExact: v => CURRENT_LANG === 'pt' ? ('Parry Perfeito cura +' + v + ' HP') : ('Precision Parry heals +' + v + ' HP'),
  tm: v => CURRENT_LANG === 'pt' ? ('+' + v + 's tempo anel') : ('+' + v + 's ring time'),
  ws: v => CURRENT_LANG === 'pt' ? ('+' + v + ' Ward no início de cada combate') : ('+' + v + ' Ward at start of every combat'),
  maxWard: v => CURRENT_LANG === 'pt' ? ('+' + v + ' Ward Máx.') : ('+' + v + ' Max Ward'),
  fireAlwaysBurn: () => CURRENT_LANG === 'pt' ? 'aplica Burn (5 dano/s, 4s)' : 'applies Burn (5 dmg/s, 4s)',
  dmgTakenMult: v => CURRENT_LANG === 'pt' ? ('+' + Math.round(v * 100) + '% dano recebido') : ('+' + Math.round(v * 100) + '% damage taken'),
  rip: () => CURRENT_LANG === 'pt' ? 'contra-ataque 2×' : 'counter-attack 2×',
  heal: () => CURRENT_LANG === 'pt' ? 'Prisma cura +10 HP' : 'Prism heals +10 HP',
  ph: v => '+' + Math.round(v * 100) + '% ' + elName(1),
  fi: v => '+' + Math.round(v * 100) + '% ' + elName(2),
  wa: v => '+' + Math.round(v * 100) + '% ' + elName(3)
};
const desc = m => Object.keys(m).map(k => LBL[k] ? LBL[k](m[k]) : '').filter(Boolean).join(', ') || t('no_bonus');
const IT = Object.fromEntries(ITEMS.map(i => [i.id, i]));

// ---------- Enemies & Bosses (1.6x Common HP, 2.0x Boss HP, +35% Damage) ----------
const GS = [0.30, 0.56], GM = [0.18, 0.46], GF = [0.10, 0.30], GV = [0.12, 0.54];

const COMMON = [
  // Stage 1 — Outer Ruins (1.6x HP, +35% dmg)
  { n: 'Hollow Soldier', t: 0, stage: 0, hp: 80,  atkScale: 1.00, hitDmg: 31, w: 2, r: 1, cap: 2, line: 'row', gap: GM, pat: [['normal', 'fast'], ['normal', 'feint', 'fast']], k: 'h', c: '#48414E', d: '#9C3B44', hd: '#645C6C', ey: '#FF543E', wp: 'sword', au: '#D47648' },
  { n: 'Rotting Hound',  t: 0, stage: 0, hp: 74,  atkScale: 1.00, hitDmg: 27, w: 2, r: 3, cap: 2, line: 'col', gap: GF, pat: [['fast', 'fast'], ['normal', 'fast', 'fast']], k: 'b', c: '#54453B', hd: '#725E4F', ey: '#FFB020', wp: 'claws', au: '#B58C40' },
  { n: 'Crow Cultist',   t: 0, stage: 0, hp: 77,  atkScale: 1.00, hitDmg: 31, w: 1, r: 2, cap: 2, line: 'any', gap: GS, pat: [['feint', 'fast'], ['slow', 'feint']], k: 'h', c: '#322B3B', d: '#6E528E', hd: '#1E1924', ey: '#C49BFF', wp: 'staff', hood: 1, au: '#9F7AE0' },
  { n: 'Bone Lancer',    t: 0, stage: 0, hp: 86,  atkScale: 1.00, hitDmg: 34, w: 1, r: 2, cap: 2, line: 'col', gap: GM, pat: [['normal', 'fast'], ['slow', 'fast', 'normal']], k: 'h', c: '#CFC6B8', hd: '#E3DACB', ey: '#15111A', wp: 'spear', au: '#BFB6A6' },

  // Stage 2 — Drowned Cathedral (Harder HP & Strike Damage demanding Ward & Parry)
  { n: 'Ashen Knight',   t: 1, stage: 1, hp: 148, atkScale: 1.35, hitDmg: 44, w: 3, r: 1, cap: 4, line: 'row', gap: GM, pat: [['slow', 'fast', 'normal'], ['normal', 'feint', 'fast']], k: 'a', c: '#2A475E', d: '#6AC4E8', hd: '#436884', ey: '#9AF0FF', wp: 'sword', au: '#4CC3FF' },
  { n: 'Abyssal Imp',    t: 1, stage: 1, hp: 138, atkScale: 1.35, hitDmg: 40, w: 3, r: 2, cap: 4, line: 'any', gap: GF, pat: [['fast', 'fast', 'feint'], ['fast', 'normal', 'fast', 'fast']], k: 's', c: '#1E557A', hd: '#4DA6DC', ey: '#E6FAFF', hn: 2, wp: 'none', au: '#38B6FF' },
  { n: 'Drowned Wraith', t: 1, stage: 1, hp: 152, atkScale: 1.35, hitDmg: 44, w: 2, r: 3, cap: 4, line: 'col', gap: GS, pat: [['slow', 'feint', 'fast'], ['feint', 'slow', 'fast']], k: 's', c: '#164469', hd: '#9AD8FF', ey: '#FFFFFF', wp: 'none', au: '#3AC8FF' },
  { n: 'Painted Puppet', t: 1, stage: 1, hp: 144, atkScale: 1.35, hitDmg: 41, w: 1, r: 3, cap: 4, line: 'row', gap: GF, pat: [['feint', 'fast', 'feint'], ['normal', 'feint', 'fast', 'feint']], k: 'h', c: '#DFD8EC', d: '#6E52E8', hd: '#F2ECFC', ey: '#211442', cr: 3, wp: 'staff', au: '#9A7EFF' },

  // Stage 3 — Ember Forge (Demanding endgame HP & Strike Damage)
  { n: 'Oni Brute',      t: 2, stage: 2, hp: 205, atkScale: 1.70, hitDmg: 55, w: 3, r: 2, cap: 6, line: 'any', gap: GM, pat: [['slow', 'slow', 'fast', 'fast'], ['slow', 'feint', 'fast', 'slow', 'fast']], k: 'a', c: '#6E141E', d: '#FF8A2B', hd: '#C23228', ey: '#FFE666', hn: 2, wp: 'axe', au: '#FF4528' },
  { n: 'Pale Duelist',   t: 2, stage: 2, hp: 192, atkScale: 1.70, hitDmg: 52, w: 2, r: 1, cap: 6, line: 'row', gap: GF, pat: [['fast', 'feint', 'fast', 'normal'], ['fast', 'fast', 'feint', 'fast']], k: 'h', c: '#261826', d: '#FFAA44', hd: '#EAD9C8', ey: '#FF9A2A', wp: 'sword', au: '#FFAA44' },
  { n: 'Forge Gargoyle', t: 2, stage: 2, hp: 218, atkScale: 1.70, hitDmg: 58, w: 3, r: 1, cap: 6, line: 'col', gap: GS, pat: [['slow', 'fast', 'feint', 'slow'], ['slow', 'feint', 'fast', 'fast']], k: 'a', c: '#3D2730', d: '#E86A28', hd: '#5B3A44', ey: '#FF4A2A', hn: 2, wing: 1, wp: 'claws', au: '#FF6A3A' },
  { n: 'Cinder Priest',  t: 2, stage: 2, hp: 198, atkScale: 1.70, hitDmg: 54, w: 3, r: 2, cap: 6, line: 'any', gap: GM, pat: [['feint', 'slow', 'fast', 'feint'], ['normal', 'feint', 'fast', 'feint']], k: 'h', c: '#5E160B', d: '#FFD04A', hd: '#160B0E', ey: '#FFC83A', hood: 1, cr: 5, wp: 'staff', au: '#FF9A1A' }
];

// ---------- Act I Bosses (2-Phase Signature Mechanics, 95ms Parry Window) ----------
const BOSSES = [
  {
    id: 'hollow_warden',
    n: 'The Hollow Warden',
    stage: 0, hp: 290, atkScale: 1.50, hitDmg: 53, w: 2, r: 1, cap: 3, line: 'row', gap: GM,
    pat: [['slow', 'fast', 'feint'], ['normal', 'feint', 'fast']],
    phase2Pat: [['fast', 'fast', 'normal'], ['slow', 'fast', 'fast']],
    sz: 1.28, k: 'a', c: '#3A3340', d: '#B22A3A', hd: '#58505F', ey: '#FF4A3A', wp: 'sword', au: '#FF6A3A',
    boardRule: BOSS_MECHANICS.hollow_warden
  },
  {
    id: 'pale_painter',
    n: 'The Pale Painter',
    stage: 1, hp: 380, atkScale: 1.85, hitDmg: 68, w: 1, r: 3, cap: 5, line: 'col', gap: GS,
    pat: [['normal', 'feint', 'fast', 'feint'], ['slow', 'feint', 'fast', 'fast']],
    phase2Pat: [['feint', 'fast', 'feint', 'fast'], ['slow', 'feint', 'feint', 'fast', 'normal']],
    sz: 1.28, k: 'h', c: '#E8DCC8', d: '#5B3A8A', hd: '#F3EBDD', ey: '#1B1620', cr: 3, wp: 'staff', au: '#B58CFF',
    boardRule: BOSS_MECHANICS.pale_painter
  },
  {
    id: 'oni_warlord',
    n: 'The Oni Warlord',
    stage: 2, hp: 495, atkScale: 2.30, hitDmg: 82, w: 3, r: 2, cap: 7, line: 'any', gap: GV,
    pat: [['fast', 'fast', 'slow', 'feint', 'fast'], ['slow', 'fast', 'feint', 'fast', 'normal']],
    phase2Pat: [['fast', 'slow', 'fast', 'feint', 'fast'], ['normal', 'fast', 'feint', 'fast', 'fast']],
    rhythmicVariation: true,
    sz: 1.34, k: 'a', c: '#7A1C26', d: '#FFB020', hd: '#C0392B', ey: '#FFE060', hn: 2, cr: 3, wp: 'axe', au: '#FF3A3A',
    boardRule: BOSS_MECHANICS.oni_warlord
  }
];

// ---------- Permanent Sanctuary Upgrades & Knight Skins ----------
const SANCTUARY_UPGRADES = [
  {
    id: 'vitality_echo',
    nameEn: 'Vitality Echo', namePt: 'Eco de Vitalidade',
    descEn: '+5 Starting Max HP per rank.',
    descPt: '+5 HP Máximo inicial por nível.',
    statEn: '+5 Max HP', statPt: '+5 HP Máx',
    maxRank: 5, costs: [25, 45, 70, 100, 140], col: '#FF6B6B', perRank: 5
  },
  {
    id: 'kindled_flask',
    nameEn: 'Kindled Flask', namePt: 'Frasco Aviva-Chama',
    descEn: '+10% Ember Flask healing efficiency per rank.',
    descPt: '+10% eficiência de cura do Ember Flask por nível.',
    statEn: '+10% Flask Heal', statPt: '+10% Cura Flask',
    maxRank: 4, costs: [30, 55, 85, 120], col: '#FF9A3A', perRank: 0.10
  },
  {
    id: 'soul_magnet',
    nameEn: 'Soul Magnet', namePt: 'Íman de Almas',
    descEn: '+15% Souls earned from combat per rank.',
    descPt: '+15% Souls ganhas em combate por nível.',
    statEn: '+15% Souls', statPt: '+15% Souls',
    maxRank: 4, costs: [25, 50, 80, 115], col: '#3AC8FF', perRank: 0.15
  },
  {
    id: 'reforged_edge',
    nameEn: 'Reforged Edge', namePt: 'Lâmina Reforjada',
    descEn: '+5% Base Damage on lines & counters per rank.',
    descPt: '+5% Dano Base em linhas e contra-ataques por nível.',
    statEn: '+5% Base Dmg', statPt: '+5% Dano Base',
    maxRank: 5, costs: [35, 60, 90, 130, 175], col: '#FFD84A', perRank: 0.05
  }
];

const KNIGHT_SKINS = [
  {
    id: 'ashen_knight',
    nameEn: 'Ashen Knight', namePt: 'Cavaleiro das Cinzas',
    descEn: 'Weathered iron plate, tattered crimson cloak & ember visor.',
    descPt: 'Armadura desgastada de cinzas, capa carmesim e elmo em brasa.',
    cost: 0, unlockedByDefault: true, unlockOnVictory: false,
    col: '#C8A054'
  },
  {
    id: 'phantom_duelist',
    nameEn: 'Phantom Duelist', namePt: 'Duelista Fantasma',
    descEn: 'Black tailcoat, crimson gloves, sharp phantom mask & curved sabre.',
    descPt: 'Sobretúdo negro, luvas carmesim, máscara fantasma e sabre curvo.',
    cost: 60, unlockedByDefault: false, unlockOnVictory: false,
    col: '#FF3D55'
  },
  {
    id: 'expedition_lumiere',
    nameEn: 'Expedition Lumière', namePt: 'Expedição Lumière',
    descEn: 'Midnight navy coat, antique gold trim & gilded lantern-rapier.',
    descPt: 'Casaco azul-marinho, ouro antigo e florete-lanterna dourado.',
    cost: 95, unlockedByDefault: false, unlockOnVictory: false,
    col: '#7FE8FF'
  },
  {
    id: 'lord_of_cinder',
    nameEn: 'Lord of Cinder', namePt: 'Senhor das Cinzas',
    descEn: 'Unlocked upon conquering Act I — charred armor wreathed in black flames.',
    descPt: 'Desbloqueada ao vencer o Ato I — armadura em chamas negras.',
    cost: 0, unlockedByDefault: false, unlockOnVictory: true,
    col: '#FF7A28'
  }
];

// Block shapes ('#' = cell, '/' = new row)
const SH = [
  '#', '##', '#/#', '###', '#/#/#', '####', '#/#/#/#', '##/##', '###/###',
  '##/##/##', '###/###/###', '##/#.', '##/.#', '#./##', '.#/##', '###/#..',
  '###/..#', '#../###', '..#/###', '#../#../###', '###/#../#..', '..#/..#/###',
  '###/..#/..#', '###/.#.', '.#./###', '#./##/#.', '.#/##/.#', '##./.##', '.##/##.'
].map(s => {
  const r = s.split('/'), c = [];
  r.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') c.push([x, y]); }));
  return { c, w: r[0].length, h: r.length };
});
