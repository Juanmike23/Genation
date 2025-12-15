import Phaser from "phaser";

export default class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: "UIScene", active: true });
  }

  create() {
    if (!this.sys.game.device.input.touch) return;

    this.controls = this.registry.get("controls") || {
      left: false,
      right: false,
      jump: false,
      attack: false
    };

    this.registry.set("controls", this.controls);

    const btn = (x, y, key) => {
      const b = this.add.circle(x, y, 28, 0x000000, 0.4)
        .setScrollFactor(0)
        .setInteractive();

      b.on("pointerdown", () => this.controls[key] = true);
      b.on("pointerup", () => this.controls[key] = false);
      b.on("pointerout", () => this.controls[key] = false);
    };

    // Movement
    btn(80, 360, "left");
    btn(140, 360, "right");

    // Actions
    btn(680, 360, "jump");
    btn(720, 280, "attack");
  }
}
