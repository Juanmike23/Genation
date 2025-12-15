export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, "player-idle");

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setSize(20, 28);
    this.setOffset(22, 32);

    this.isJumping = false;
    this.currentAnim = "idle";
  }

  update(cursors) {
    const speed = 220;
    const jumpSpeed = 420;
    const onGround = this.body.blocked.down;

    if (cursors.left.isDown) {
      this.setVelocityX(-speed);
      this.setFlipX(true);
      if (onGround) this.play("run", true);
    } else if (cursors.right.isDown) {
      this.setVelocityX(speed);
      this.setFlipX(false);
      if (onGround) this.play("run", true);
    } else {
      this.setVelocityX(0);
      if (onGround) this.play("idle", true);
    }

    if (Phaser.Input.Keyboard.JustDown(cursors.up) && onGround) {
      this.setVelocityY(-jumpSpeed);
      this.play("jump");
    }
  }
}
