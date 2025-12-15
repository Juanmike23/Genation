export default class NPC {
  constructor(scene, x, y) {
    this.sprite = scene.add.rectangle(x, y, 32, 48, 0x0000ff);
    scene.physics.add.existing(this.sprite, true);

    this.zone = scene.add.zone(x, y, 60, 60);
    scene.physics.add.existing(this.zone);
    this.zone.body.setAllowGravity(false);
    this.zone.body.setImmovable(true);
  }
}
