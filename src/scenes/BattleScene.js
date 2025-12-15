import Phaser from "phaser";
import { initControls } from "../mobileControls"; // adjust path

/* ─────────────────────────
   CONSTANTS
───────────────────────── */
const TILE_SIZE = 32;
const ATTACK_RANGE = 60;

const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 450;

const GRAVITY_Y = 1000;
const MOVE_SPEED = 180;
const JUMP_SPEED = 420;

const TOP_TILE_INDEX = 1;
const BOTTOM_TILE_INDEX = 13;

export default class BattleScene extends Phaser.Scene {
  constructor() {
    super("BattleScene");
  }

  init(data) {
    this.targetKills = 10;
    this.killCount = 0;
    this.enemyType = data.enemy ?? "Boar";
  }

  preload() {
    this.load.image("battle-bg", "assets/Background/background.png");

    this.load.spritesheet("tiles", "assets/Assets/tiles.png", {
      frameWidth: TILE_SIZE,
      frameHeight: TILE_SIZE
    });

    this.load.spritesheet("player-idle", "assets/Character/Idle/Idle-Sheet.png", {
      frameWidth: 64,
      frameHeight: 64
    });

    this.load.spritesheet("player-run", "assets/Character/Run/Run-Sheet.png", {
      frameWidth: 80,
      frameHeight: 64
    });

    this.load.spritesheet("player-jump", "assets/Character/Jump-All/Jump-All-Sheet.png", {
      frameWidth: 64,
      frameHeight: 64
    });

    this.load.spritesheet("player-attack", "assets/Character/Attack-01/Attack-01-Sheet.png", {
      frameWidth: 96,
      frameHeight: 64
    });

    this.load.spritesheet("boar", "assets/mob/boar/idle/idle-sheet.png", {
      frameWidth: 48,
      frameHeight: 32
    });
  }

  create() {
 
    /* ─────────────────────────
       CAMERAS
    ───────────────────────── */
    this.worldCamera = this.cameras.main;
    this.worldCamera.setBounds(0, 0, 2000, 470);
    this.worldCamera.setZoom(1.5);

    this.uiCamera = this.cameras.add(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.uiCamera.setScroll(0, 0);


    
    /* ─────────────────────────
       BACKGROUND
    ───────────────────────── */
    this.bg = this.add.image(0, 0, "battle-bg")
      .setOrigin(0)
      .setDisplaySize(2000, WORLD_HEIGHT);

    /* ─────────────────────────
       PHYSICS WORLD
    ───────────────────────── */
    this.physics.world.setBounds(0, 0, 2000, 470);

    /* ─────────────────────────
       GROUND
    ───────────────────────── */
    this.ground = this.physics.add.staticGroup();
    this.groundVisuals = [];

    const floorY = WORLD_HEIGHT - 90;

    for (let x = 0; x < 2000; x += TILE_SIZE) {
      const top = this.add.image(x, floorY - 12, "tiles", TOP_TILE_INDEX).setOrigin(0);
      const bottom = this.add.image(x, floorY + 20, "tiles", BOTTOM_TILE_INDEX).setOrigin(0);

      this.groundVisuals.push(top, bottom);

      const collider = this.ground.create(x, floorY);
      collider
        .setOrigin(0)
        .setSize(TILE_SIZE, TILE_SIZE)
        .setVisible(false)
        .refreshBody();
    }

    /* ─────────────────────────
       PLAYER
    ───────────────────────── */
    this.player = this.physics.add.sprite(150, 300, "player-idle");
    this.player.setCollideWorldBounds(true);
    this.player.setGravityY(GRAVITY_Y);
    this.player.setSize(32, 40).setOffset(16, 24);

    this.physics.add.collider(this.player, this.ground);
    this.worldCamera.startFollow(this.player, true, 0.08, 0.08);

    /* ─────────────────────────
       INPUT
    ───────────────────────── */
    this.cursors = this.input.keyboard.createCursorKeys();
    this.attackKey = this.input.keyboard.addKey("SPACE");

    /* ─────────────────────────
       STATE
    ───────────────────────── */
    this.isAttacking = false;
    this.comboStep = 0;
    this.comboTimer = null;
    this.comboWindow = 400;
    this.canSpawn = true;

    /* ─────────────────────────
       HUD
    ───────────────────────── */
    this.killText = this.add.text(16, 16, "Boars Slain: 0 / 10", {
      fontSize: "16px",
      fill: "#ffffff"
    }).setScrollFactor(0);

    this.worldCamera.ignore(this.killText);

    /* ─────────────────────────
       CAMERA ISOLATION (THE KEY)
    ───────────────────────── */
    this.uiCamera.ignore(this.bg);
    this.uiCamera.ignore(this.player);

    this.groundVisuals.forEach(obj => this.uiCamera.ignore(obj));
    this.ground.getChildren().forEach(obj => this.uiCamera.ignore(obj));

    /* ─────────────────────────
       ANIMATIONS
    ───────────────────────── */
    this.createAnimations();
    this.player.play("player-idle");

    /* ─────────────────────────
       ENEMIES
    ───────────────────────── */
    this.boars = this.physics.add.group();
    this.physics.add.collider(this.boars, this.ground);

    this.spawnBoar();

    /* ─────────────────────────
       INPUT EVENTS
    ───────────────────────── */
    this.input.keyboard.on("keydown-SPACE", () => this.attack());
    // this.input.on("pointerdown", () => this.attack());

    this.input.keyboard.once("keydown-ESC", () => {
      this.scene.start("WorldScene");
    });


       // inside create()
initControls(this);
  }

  update() {
    this.handlePlayerMovement();
    this.updateEnemies();

    
  // 🔥 MOBILE ATTACK BUTTON FIX
  if (this.controls?.attack) {
    if (!this.attackPressed && !this.isAttacking) {
      this.attack();
    }
    this.attackPressed = true;
  } else {
    this.attackPressed = false;
  }

  }

  /* ─────────────────────────
     PLAYER MOVEMENT
  ───────────────────────── */
handlePlayerMovement() {
  const onGround = this.player.body.blocked.down;

  const left  = this.cursors.left.isDown  || this.controls?.left;
  const right = this.cursors.right.isDown || this.controls?.right;
  const jump  =
    Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
    (this.controls?.jump && onGround);

  if (this.isAttacking) {
    this.player.setVelocityX(0);
    return;
  }

  if (left) {
    this.player.setVelocityX(-MOVE_SPEED);
    this.player.setFlipX(true);
    if (onGround) this.player.play("player-run", true);
  } else if (right) {
    this.player.setVelocityX(MOVE_SPEED);
    this.player.setFlipX(false);
    if (onGround) this.player.play("player-run", true);
  } else {
    this.player.setVelocityX(0);
    if (onGround) this.player.play("player-idle", true);
  }

  if (jump && onGround) {
    this.player.setVelocityY(-JUMP_SPEED);
    this.player.play("player-jump");
  }
}


  /* ─────────────────────────
     COMBAT
  ───────────────────────── */
  attack() {
    if (this.comboTimer) this.comboTimer.remove();

    this.comboStep = Math.min(this.comboStep + 1, 3);
    this.isAttacking = true;
    this.player.setVelocityX(0);

    const anim =
      this.comboStep === 1 ? "combo-light" :
      this.comboStep === 2 ? "combo-heavy" :
      "combo-finisher";

    this.player.play(anim, true);
    this.time.delayedCall(120, () => this.checkHits());

    this.comboTimer = this.time.delayedCall(this.comboWindow, () => {
      this.comboStep = 0;
      this.isAttacking = false;
      this.player.play("player-idle", true);
    });
  }

  checkHits() {
    const dir = this.player.flipX ? -1 : 1;

    this.boars.children.iterate(boar => {
      if (!boar) return;
      const dx = boar.x - this.player.x;
      if (Math.abs(dx) < ATTACK_RANGE && Math.sign(dx) === dir) {
        this.killBoar(boar);
      }
    });
  }

  updateEnemies() {
    this.boars.children.iterate(boar => {
      if (!boar) return;
      const dist = Phaser.Math.Distance.Between(
        boar.x, boar.y,
        this.player.x, this.player.y
      );
      boar.setVelocityX(dist < 200 && dist > 40
        ? Math.sign(this.player.x - boar.x) * 60
        : 0);
    });
  }

  spawnBoar() {
    if (!this.canSpawn) return;

    const boar = this.boars.create(
      Phaser.Math.Between(450, 700),
      300,
      "boar"
    );

    boar.play("boar-idle");
    boar.setSize(40, 24).setOffset(4, 8);

    // 🔥 critical
    this.uiCamera.ignore(boar);
    
  }

  killBoar(boar) {
    boar.destroy();
    this.killCount++;

    this.killText.setText(
      `Boars Slain: ${this.killCount} / ${this.targetKills}`
    );

    if (this.killCount >= this.targetKills) {
      this.victory();
      return;
    }

    this.time.delayedCall(600, () => this.spawnBoar());
  }

  createAnimations() {
    this.anims.create({
      key: "player-idle",
      frames: this.anims.generateFrameNumbers("player-idle"),
      frameRate: 6,
      repeat: -1
    });

    this.anims.create({
      key: "player-run",
      frames: this.anims.generateFrameNumbers("player-run"),
      frameRate: 10,
      repeat: -1
    });

    this.anims.create({
      key: "player-jump",
      frames: this.anims.generateFrameNumbers("player-jump"),
      frameRate: 12
    });

  

    this.anims.create({
      key: "combo-light",
      frames: [
        { key: "player-attack", frame: 4 },
        { key: "player-attack", frame: 0 },
        { key: "player-attack", frame: 6 },
        { key: "player-attack", frame: 7 }
      ],
      frameRate: 12
    });

    this.anims.create({
      key: "combo-heavy",
      frames: [
        { key: "player-attack", frame: 0 },
        { key: "player-attack", frame: 1 },
        { key: "player-attack", frame: 1 }
      ],
      frameRate: 8
    });

    this.anims.create({
      key: "combo-finisher",
      frames: [
        { key: "player-attack", frame: 2 },
        { key: "player-attack", frame: 3 },
        { key: "player-attack", frame: 4 },
        { key: "player-attack", frame: 5 }
      ],
      frameRate: 14
    });

    this.anims.create({
      key: "boar-idle",
      frames: this.anims.generateFrameNumbers("boar"),
      frameRate: 6,
      repeat: -1
    });
  }
victory() {
  this.canSpawn = false;

  const centerX = WORLD_WIDTH / 2;
  const centerY = WORLD_HEIGHT / 2;

  const overlay = this.add.rectangle(
    centerX,
    centerY,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    0x000000,
    0.6
  ).setScrollFactor(0);

  const title = this.add.text(
    centerX,
    centerY - 20,
    "QUEST COMPLETE!",
    {
      fontSize: "28px",
      fill: "#00ff99",
      align: "center"
    }
  ).setOrigin(0.5).setScrollFactor(0);

  const subtitle = this.add.text(
    centerX,
    centerY + 20,
    `Boars Slain: ${this.killCount}`,
    {
      fontSize: "16px",
      fill: "#ffffff",
      align: "center"
    }
  ).setOrigin(0.5).setScrollFactor(0);

  // world camera must ignore UI
  this.worldCamera.ignore([overlay, title, subtitle]);
}


}
