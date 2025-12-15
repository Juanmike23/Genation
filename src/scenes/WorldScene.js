import Phaser from "phaser";
import { initControls } from "../mobileControls";

/* ─────────────────────────
   CONSTANTS
───────────────────────── */
const TILE_SIZE = 32;
const TOP_TILE_INDEX = 1;
const BOTTOM_TILE_INDEX = 13;

export default class WorldScene extends Phaser.Scene {
  constructor() {
    super("WorldScene");
  }

  preload() {
    this.load.image("bg", "assets/Background/Background.png");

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

    // MOBS
    this.load.spritesheet("boar-idle", "assets/mob/boar/idle/idle-sheet.png", {
      frameWidth: 48,
      frameHeight: 32
    });

    this.load.spritesheet("bee-fly", "assets/mob/small-bee/fly/fly-sheet.png", {
      frameWidth: 64,
      frameHeight: 64
    });

    this.load.spritesheet("snail-walk", "assets/mob/snail/walk-sheet.png", {
      frameWidth: 48,
      frameHeight: 32
    });
  }

  create() {
   
    /* ─── STATE ─── */
    this.activeMob = null;
    this.isTalking = false;
    this.justOpenedDialog = false;

    
    /* ─── BACKGROUND ─── */
    this.add.image(0, 0, "bg").setOrigin(0).setDisplaySize(800, 450);

    /* ─── GROUND ─── */
    this.ground = this.physics.add.staticGroup();
    const floorY = 450 - TILE_SIZE;

    for (let x = 0; x < 2000; x += TILE_SIZE) {
      this.add.image(x, floorY - 12, "tiles", TOP_TILE_INDEX).setOrigin(0);
      this.add.image(x, floorY - 12 + TILE_SIZE, "tiles", BOTTOM_TILE_INDEX).setOrigin(0);

      this.ground
        .create(x, floorY)
        .setOrigin(0)
        .setSize(TILE_SIZE, TILE_SIZE)
        .setVisible(false)
        .refreshBody();
    }

    /* ─── PLAYER ─── */
    this.player = this.physics.add.sprite(230, 300, "player-idle");
    this.player.setCollideWorldBounds(true);
    this.player.setSize(20, 28);
    this.player.setOffset(22, 32);
    this.physics.add.collider(this.player, this.ground);

    /* ─── CAMERA ─── */
    this.cameras.main.setBounds(0, 0, 2000, 470);
    this.physics.world.setBounds(0, 0, 2000, 470);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setZoom(1.5);

    /* ─── INPUT ─── */
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyE = this.input.keyboard.addKey("E");
    this.keyQ = this.input.keyboard.addKey("Q");

    /* ─── ANIMATIONS ─── */
    this.anims.create({ key: "idle", frames: this.anims.generateFrameNumbers("player-idle"), frameRate: 6, repeat: -1 });
    this.anims.create({ key: "run", frames: this.anims.generateFrameNumbers("player-run"), frameRate: 10, repeat: -1 });
    this.anims.create({ key: "jump", frames: this.anims.generateFrameNumbers("player-jump"), frameRate: 12 });

    this.anims.create({ key: "boar-idle", frames: this.anims.generateFrameNumbers("boar-idle"), frameRate: 6, repeat: -1 });
    this.anims.create({ key: "bee-fly", frames: this.anims.generateFrameNumbers("bee-fly"), frameRate: 10, repeat: -1 });
    this.anims.create({ key: "snail-walk", frames: this.anims.generateFrameNumbers("snail-walk"), frameRate: 6, repeat: -1 });

    this.player.play("idle");

    /* ─── MOBS ─── */
    this.mobs = this.physics.add.group({ collideWorldBounds: true });
    this.physics.add.collider(this.mobs, this.ground);

    this.spawnBoar(420, 300);
    this.spawnBee(520, 400);
    this.spawnSnail(620, 300);

    this.physics.add.overlap(this.player, this.mobs, (_, mob) => {
      this.activeMob = mob;
    });

    /* ─── UI ─── */
    this.dialogText = this.add.text(0, 0, "", {
      fontSize: "14px",
      fill: "#fff",
      backgroundColor: "#000",
      padding: { x: 6, y: 4 }
    }).setOrigin(0.5, 1).setVisible(false);

    this.choiceText = this.add.text(0, 0, "[E] Accept   [Q] No", {
      fontSize: "12px",
      fill: "#ffd966",
      backgroundColor: "#000",
      padding: { x: 6, y: 4 }
    }).setOrigin(0.5, 0).setVisible(false);

    this.talkHint = this.add.text(0, 0, "Press E", {
      fontSize: "12px",
      fill: "#fff",
      backgroundColor: "#000",
      padding: { x: 6, y: 4 }
    }).setOrigin(0.5, 1).setVisible(false);

  }

  /* ─── MOB SPAWNERS ─── */
  spawnBoar(x, y) {
    const m = this.mobs.create(x, y, "boar-idle");
    m.play("boar-idle");
    m.setSize(40, 0).setOffset(12, -4);
    m.dialog = "Fight Boar?";
    m.onAccept = () => this.scene.start("BattleScene", { enemy: "Boar" });
  }

  spawnBee(x, y) {
    const m = this.mobs.create(x, y, "bee-fly");
    m.play("bee-fly");
    m.body.setAllowGravity(false);
    m.dialog = "Task Money 💰";
  }

  spawnSnail(x, y) {
    const m = this.mobs.create(x, y, "snail-walk");
    m.play("snail-walk");
    m.setSize(36, 0).setOffset(14, -4);
    m.dialog = "Task Time ⏳";
  }

  update() {
    const speed = 220;
    const jumpSpeed = 420;
    const onGround = this.player.body.blocked.down;

    /* ─── MOVEMENT (ALWAYS ENABLED) ─── */
    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-speed).setFlipX(true).play("run", true);
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(speed).setFlipX(false).play("run", true);
    } else {
      this.player.setVelocityX(0);
      if (onGround) this.player.play("idle", true);
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) && onGround) {
      this.player.setVelocityY(-jumpSpeed);
      this.player.play("jump");
    }

    /* ─── TALK HINT ─── */
    if (this.activeMob && !this.isTalking) {
      this.talkHint.setVisible(true).setPosition(this.activeMob.x, this.activeMob.y - 40);
    } else {
      this.talkHint.setVisible(false);
    }

    /* ─── OPEN DIALOG ─── */
    if (!this.isTalking && this.activeMob && Phaser.Input.Keyboard.JustDown(this.keyE)) {
      this.isTalking = true;
      this.justOpenedDialog = true;
      this.dialogText.setText(this.activeMob.dialog).setVisible(true);
    }

    /* ─── ACCEPT ─── */
    if (this.isTalking && Phaser.Input.Keyboard.JustDown(this.keyE) && !this.justOpenedDialog) {
      this.activeMob?.onAccept?.();
    }

    /* ─── DECLINE ─── */
    if (this.isTalking && Phaser.Input.Keyboard.JustDown(this.keyQ)) {
      this.closeDialog();
    }

    /* ─── FOLLOW MOB ─── */
    if (this.isTalking && this.activeMob) {
      this.dialogText.setPosition(this.activeMob.x, this.activeMob.y - 50);
      this.choiceText.setPosition(this.activeMob.x, this.dialogText.y + 8).setVisible(true);
      this.justOpenedDialog = false;
    }

    /* ─── AUTO-CLOSE WHEN WALKING AWAY ─── */
    if (this.isTalking && !this.activeMob) {
      this.closeDialog();
    }

    this.activeMob = null;


    
  }

  closeDialog() {
    this.isTalking = false;
    this.dialogText.setVisible(false);
    this.choiceText.setVisible(false);
  }
}
