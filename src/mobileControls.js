export function initControls(scene) {
  if (scene.controlsInitialized) return;
  scene.controlsInitialized = true;

  scene.controls = {
    left: false,
    right: false,
    jump: false,
    attack: false
  };

  const cam = scene.cameras.main;
  const uiCam = scene.uiCamera;
  

  const makeBtn = (x, y, key) => {
    const b = scene.add.circle(x, y, 28, 0x000000, 0.5)
      .setScrollFactor(0)
      .setDepth(10000)
      .setInteractive({ useHandCursor: true });

    // ❗ UI ONLY
    cam.ignore(b);

    b.on("pointerdown", () => scene.controls[key] = true);
    b.on("pointerup", () => scene.controls[key] = false);
    b.on("pointerout", () => scene.controls[key] = false);

    return b;
  };

  const placeButtons = () => {
    const { width, height } = scene.scale;

    scene.btnLeft?.destroy();
    scene.btnRight?.destroy();
    scene.btnJump?.destroy();
    scene.btnAttack?.destroy();

    scene.btnLeft   = makeBtn(80, height - 80, "left");
    scene.btnRight  = makeBtn(140, height - 80, "right");
    scene.btnJump   = makeBtn(width - 120, height - 80, "jump");
    scene.btnAttack = makeBtn(width - 60, height - 140, "attack");
  };

  placeButtons();

  // 🔥 RESIZE-SAFE
  scene.scale.on("resize", placeButtons);
}
