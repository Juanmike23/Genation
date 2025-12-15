import Phaser from "phaser";
import WorldScene from "./scenes/WorldScene";
import BattleScene from "./scenes/BattleScene";

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,

  scale: {
    mode: Phaser.Scale.FIT,        // keep aspect ratio
    autoCenter: Phaser.Scale.CENTER_BOTH
  },

  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 1000 },
      debug: false
    }
  },

  scene: [WorldScene, BattleScene]
};

new Phaser.Game(config);
